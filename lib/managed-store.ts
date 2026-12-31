import {
  BlobAccessError,
  BlobError,
  BlobNotFoundError,
  BlobPreconditionFailedError,
  BlobStoreNotFoundError,
  BlobStoreSuspendedError,
  del,
  get,
  list,
  put,
} from '@vercel/blob';
import { sha256 } from '@/lib/manage-auth-crypto';
import { ARTWORKS } from '@/data/artworks';
import { nextCatalogCode, parseDimensions } from '@/lib/artwork-form';
import type { CatalogueEditableFields } from '@/lib/artwork-form';
import type { ListingPayload } from '@/lib/listing-form';
import { REST_OF_WORLD_CODE } from '@/lib/shipping-rates';
import type {
  CatalogueArtwork,
  ManageState,
  ManagedData,
  ShopArtwork,
  ShopListing,
} from '@/lib/managed-types';
import type { DestinationRate, ShippingProfile } from '@/lib/shipping-types';
import { shopArtworksFromState } from '@/lib/shop-view';

/** One JSON blob holds the catalogue, shop listings and shipping profiles together. */
const STORE_KEY = 'managed/store.json';
type BlobAccess = 'public' | 'private';

const SETUP_MESSAGE =
  'Persistent storage is not connected yet. In Vercel, connect a Blob store to this project using OIDC (BLOB_STORE_ID) or set BLOB_READ_WRITE_TOKEN. Until then, the management page shows read-only starter data and changes cannot be saved.';

export function isBlobConfigured(): boolean {
  return Boolean(
    blobStoreId() || process.env.BLOB_READ_WRITE_TOKEN?.trim(),
  );
}

export function getStorageMessage(): string | null {
  return isBlobConfigured() ? null : SETUP_MESSAGE;
}

/** Never include credential values in client-facing or logged error text. */
export function describeBlobError(error: unknown): string {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return raw.replace(/vercel_blob_[a-z0-9_]+/gi, '[REDACTED_TOKEN]').slice(0, 400);
}

/** Suggested HTTP status for a Blob failure surfaced by a management API route. */
export function blobErrorStatus(error: unknown): number {
  if (
    error instanceof BlobAccessError ||
    error instanceof BlobStoreNotFoundError ||
    error instanceof BlobStoreSuspendedError
  ) {
    return 503;
  }
  if (error instanceof BlobNotFoundError) return 404;
  if (!isBlobConfigured()) return 503;
  if (error instanceof Error && /Unable to initialize Vercel Blob store/i.test(error.message)) {
    return 503;
  }
  return error instanceof BlobError ? 502 : 500;
}

type BlobAuth = { token: string } | { storeId: string };

let preferredAuth: BlobAuth | null = null;
let preferredAuthFingerprint: string | null = null;

/**
 * Vercel adds `BLOB_STORE_ID` when a store is connected with the default prefix,
 * or `<PREFIX>_STORE_ID` (here `BLOB_READ_WRITE_TOKEN_STORE_ID`) when the project
 * uses a custom variable prefix. The SDK only reads `BLOB_STORE_ID` automatically,
 * so pass the prefixed store ID explicitly on every SDK call.
 */
export function blobStoreId(): string | null {
  return (
    process.env.BLOB_STORE_ID?.trim() ||
    process.env.BLOB_READ_WRITE_TOKEN_STORE_ID?.trim() ||
    null
  );
}

function blobStoreIdSource(): string {
  return process.env.BLOB_STORE_ID?.trim()
    ? 'BLOB_STORE_ID'
    : 'BLOB_READ_WRITE_TOKEN_STORE_ID';
}

function availableBlobCredentials(): BlobAuth[] {
  const candidates: BlobAuth[] = [];
  const storeId = blobStoreId();
  // Pass only `storeId` (never an explicit `oidcToken`) so @vercel/blob reads and
  // refreshes the rotating OIDC token automatically on every request.
  if (storeId) candidates.push({ storeId });
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (token) candidates.push({ token });
  return candidates;
}

function credentialFingerprint(): string {
  return sha256(JSON.stringify(availableBlobCredentials()));
}

function accessCacheFingerprint(): string {
  return sha256(`${credentialFingerprint()}|${JSON.stringify(preferredAuth)}`);
}

/**
 * Prefers OIDC for the connected store (which outranks the older static token),
 * with an explicit BLOB_READ_WRITE_TOKEN fallback that does not revoke or alter
 * the old credential.
 */
export async function withBlobAuth<T>(call: (auth: BlobAuth) => Promise<T>): Promise<T> {
  const candidates = availableBlobCredentials();
  if (candidates.length === 0) {
    throw new Error('Persistent storage is not configured. Connect a Vercel Blob store first.');
  }
  const fingerprint = credentialFingerprint();
  const ordered =
    preferredAuth && preferredAuthFingerprint === fingerprint
      ? [preferredAuth, ...candidates.filter((candidate) => JSON.stringify(candidate) !== JSON.stringify(preferredAuth))]
      : candidates;
  let lastError: unknown;
  for (const auth of ordered) {
    const source = 'token' in auth ? 'BLOB_READ_WRITE_TOKEN' : `OIDC (${blobStoreIdSource()})`;
    try {
      const result = await call(auth);
      preferredAuth = auth;
      preferredAuthFingerprint = fingerprint;
      return result;
    } catch (error) {
      if (error instanceof Error) {
        // Preserve the SDK error class; annotate with the credential source
        // (never the value) so connection problems are diagnosable.
        error.message = `using ${source}: ${error.message}`;
      }
      lastError = error;
      if (
        !(
          error instanceof BlobAccessError ||
          error instanceof BlobStoreNotFoundError ||
          error instanceof BlobStoreSuspendedError
        )
      ) {
        break;
      }
    }
  }
  throw lastError;
}

let accessCache: { fingerprint: string; access: BlobAccess } | null = null;

function cacheBlobAccess(access: BlobAccess): void {
  accessCache = { fingerprint: accessCacheFingerprint(), access };
}

function cachedBlobAccess(): BlobAccess | null {
  return accessCache?.fingerprint === accessCacheFingerprint() ? accessCache.access : null;
}

function accessFromBlobUrl(url: string): BlobAccess | null {
  try {
    const hostname = new URL(url).hostname;
    if (hostname.endsWith('.public.blob.vercel-storage.com')) return 'public';
    if (hostname.endsWith('.private.blob.vercel-storage.com')) return 'private';
    // Custom domain or proxy URL; try public first, then private on explicit denial.
    return null;
  } catch {
    return null;
  }
}

/**
 * Detects the connected store's access mode from existing Blob metadata without
 * guessing. This supports both Public and Private Vercel Blob stores, which use
 * different hostnames and require matching `access` on every SDK call.
 */
async function detectBlobAccessFromStore(): Promise<BlobAccess | null> {
  for (const prefix of [STORE_KEY, 'uploads/', '']) {
    const listed = await withBlobAuth((auth) => list({ ...auth, prefix, limit: 1 }));
    for (const blob of listed.blobs ?? []) {
      const detected = accessFromBlobUrl(blob.url);
      if (detected) return detected;
    }
  }
  return null;
}

async function resolveBlobAccess(): Promise<BlobAccess> {
  const cached = cachedBlobAccess();
  if (cached) return cached;
  const detected = await detectBlobAccessFromStore();
  if (detected) {
    cacheBlobAccess(detected);
    return detected;
  }
  // Only a completely empty store may be seeded once with conditional create
  // (never overwrite). If other blobs already exist, do not re-seed a live store.
  const existing = await withBlobAuth((auth) => list({ ...auth, limit: 1 }));
  if ((existing.blobs ?? []).length > 0) {
    throw new Error(
      `Vercel Blob store is not empty but ${STORE_KEY} is missing; starter data was not written.`,
    );
  }
  const seed = seedManagedData();
  const payload = JSON.stringify(seed, null, 2);
  const writeErrors: string[] = [];
  for (const access of ['public', 'private'] as const) {
    try {
      await withBlobAuth((auth) =>
        put(STORE_KEY, payload, {
          ...auth,
          access,
          allowOverwrite: false,
          contentType: 'application/json; charset=utf-8',
          cacheControlMaxAge: 60,
        }),
      );
      cacheBlobAccess(access);
      return access;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) {
        // Another invocation created the object concurrently; re-detect from store.
        const concurrent = await detectBlobAccessFromStore();
        if (concurrent) {
          cacheBlobAccess(concurrent);
          return concurrent;
        }
      }
      writeErrors.push(`${access}: ${describeBlobError(error)}`);
    }
  }
  throw new Error(
    `Unable to initialize Vercel Blob store (managed/store.json): ${writeErrors.join(' | ')}`,
  );
}

export async function getBlobAccess(): Promise<BlobAccess> {
  return resolveBlobAccess();
}

async function readJsonBlob<T>(
  key: string,
  access: BlobAccess,
): Promise<{ found: false } | { found: true; data: T }> {
  // Always bypass CDN cache for managed JSON so /manage and /shop see saved changes immediately.
  const result = await withBlobAuth((auth) =>
    get(key, { ...auth, access, useCache: false }),
  );
  if (!result) return { found: false };
  if (result.statusCode !== 200 || !result.stream) {
    throw new Error(`Unexpected Vercel Blob response for ${key}: HTTP ${result.statusCode}`);
  }
  const reader = result.stream.getReader();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const bytes = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const text = new TextDecoder().decode(bytes);
  return { found: true, data: JSON.parse(text) as T };
}

export async function writeJsonBlob<T>(
  key: string,
  data: T,
  options: { allowOverwrite?: boolean } = {},
): Promise<void> {
  const access = await resolveBlobAccess();
  try {
    await withBlobAuth((auth) =>
      put(key, JSON.stringify(data, null, 2), {
        ...auth,
        access,
        allowOverwrite: options.allowOverwrite ?? true,
        contentType: 'application/json; charset=utf-8',
        cacheControlMaxAge: 60,
      }),
    );
  } catch (error) {
    // If the cached access mode became stale (store replaced), re-detect once.
    if (error instanceof BlobAccessError || error instanceof BlobPreconditionFailedError) {
      accessCache = null;
      const redetected = await detectBlobAccessFromStore();
      if (redetected && redetected !== access) {
        cacheBlobAccess(redetected);
        await withBlobAuth((auth) =>
          put(key, JSON.stringify(data, null, 2), {
            ...auth,
            access: redetected,
            allowOverwrite: options.allowOverwrite ?? true,
            contentType: 'application/json; charset=utf-8',
            cacheControlMaxAge: 60,
          }),
        );
        return;
      }
    }
    throw error;
  }
}

function defaultShippingProfile(): ShippingProfile {
  const now = new Date().toISOString();
  return {
    id: 'profile-standard-rolled-tube',
    name: 'Standard Rolled Tube',
    description:
      'Starter studio profile. Set destination rates or mark destinations as requiring a custom quote before assigning it to works.',
    active: true,
    rates: [
      {
        id: 'rate-row',
        scope: 'rest_of_world',
        code: REST_OF_WORLD_CODE,
        amountUsd: null,
        customQuoteRequired: true,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

function toCatalogueArtwork(work: (typeof ARTWORKS)[number], now: string): CatalogueArtwork {
  const parsed = parseDimensions(work.dimensions || '');
  return {
    ...work,
    height: parsed.height,
    width: parsed.width,
    dimensionUnit: parsed.unit,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Starter state: all 42 existing works are catalogue records, and only works
 * explicitly marked `forSale` in data/artworks.ts (Cultural Marriage) get a
 * shop listing. No other catalogue artwork becomes shop inventory.
 */
function seedManagedData(): ManagedData {
  const now = new Date().toISOString();
  const profiles = [defaultShippingProfile()];
  const defaultProfileId = profiles[0].id;

  const catalogue = ARTWORKS.map((work) => toCatalogueArtwork(work, now));
  const shopListings: ShopListing[] = ARTWORKS.filter((work) => work.forSale).map((work) => ({
    id: `listing-${work.id}`,
    catalogueId: work.id,
    published: true,
    availability: work.availability,
    priceUsd: work.priceUsd,
    priceNgn: work.priceNgn ?? null,
    priceDisplayNote: work.priceDisplayNote,
    editionInfo: work.editionInfo,
    framingNote: work.framingNote,
    shippingNote: work.shippingNote,
    shippingProfileId: defaultProfileId,
    createdAt: now,
    updatedAt: now,
  }));

  return { catalogue, shopListings, profiles };
}

type LegacyStoredData = {
  artworks?: Array<CatalogueArtwork & { shippingProfileId?: string | null; published?: boolean }>;
  shopListings?: ShopListing[];
  catalogue?: CatalogueArtwork[];
  profiles?: ShippingProfile[];
};

/** Normalizes stored data without ever substituting starter data for live records. */
function normalizeData(data: LegacyStoredData | null): ManagedData {
  if (!data || typeof data !== 'object') {
    throw new Error('Stored managed data is empty or invalid; existing Blob data was not replaced.');
  }
  const now = new Date().toISOString();
  const profiles = Array.isArray(data.profiles) ? data.profiles : [];

  let catalogue: CatalogueArtwork[];
  let shopListings: ShopListing[];

  if (Array.isArray(data?.catalogue)) {
    catalogue = data.catalogue.map((work) => ({
      ...work,
      height: work.height ?? null,
      width: work.width ?? null,
      dimensionUnit: work.dimensionUnit ?? parseDimensions(work.dimensions || '').unit,
      createdAt: work.createdAt ?? now,
      updatedAt: work.updatedAt ?? now,
    }));
    shopListings = Array.isArray(data?.shopListings)
      ? data.shopListings.map((listing) => ({
          ...listing,
          published: listing.published !== false,
          shippingProfileId: listing.shippingProfileId ?? null,
          createdAt: listing.createdAt ?? now,
          updatedAt: listing.updatedAt ?? now,
        }))
      : [];
  } else if (Array.isArray(data?.artworks)) {
    // Migrate legacy managed records: catalogue keeps presentation fields;
    // shop listings are created only for records explicitly marked for sale.
    catalogue = data.artworks.map((work) => {
      const { shippingProfileId: _profileId, published: _published, ...rest } = work;
      return {
        ...rest,
        height: rest.height ?? null,
        width: rest.width ?? null,
        dimensionUnit: rest.dimensionUnit ?? parseDimensions(rest.dimensions || '').unit,
        createdAt: rest.createdAt ?? now,
        updatedAt: rest.updatedAt ?? now,
      };
    });
    shopListings = data.artworks
      .filter((work) => work.forSale && work.published !== false && work.shippingProfileId)
      .map((work) => ({
        id: `listing-${work.id}`,
        catalogueId: work.id,
        published: true,
        availability: work.availability,
        priceUsd: work.priceUsd,
        priceNgn: work.priceNgn ?? null,
        priceDisplayNote: work.priceDisplayNote,
        editionInfo: work.editionInfo,
        framingNote: work.framingNote,
        shippingNote: work.shippingNote,
        shippingProfileId: work.shippingProfileId ?? null,
        createdAt: work.createdAt ?? now,
        updatedAt: work.updatedAt ?? now,
      }));
  } else {
    throw new Error(
      'Stored managed data has no catalogue or artworks array; existing Blob data was not replaced.',
    );
  }

  const catalogueIds = new Set(catalogue.map((work) => work.id));
  // Never keep orphan shop listings whose catalogue artwork no longer exists.
  shopListings = shopListings.filter((listing) => catalogueIds.has(listing.catalogueId));
  return { catalogue, shopListings, profiles };
}

async function initializeBlobData(): Promise<ManagedData> {
  // Detects the store's public/private access mode and seeds once (conditional
  // create only) when managed/store.json does not exist yet.
  const access = await resolveBlobAccess();
  const stored = await readJsonBlob<LegacyStoredData>(STORE_KEY, access);
  if (stored.found) return normalizeData(stored.data);
  const seed = seedManagedData();
  try {
    // Never overwrite an existing store: allowOverwrite: false makes seeding
    // conditional on the object still being absent.
    await writeJsonBlob(STORE_KEY, seed, { allowOverwrite: false });
    return seed;
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) {
      const concurrent = await readJsonBlob<LegacyStoredData>(STORE_KEY, access);
      if (concurrent.found) return normalizeData(concurrent.data);
    }
    throw error;
  }
}

/**
 * Single source of truth for /manage, the gallery catalogue and the public shop.
 * A failed Blob read never substitutes starter data or writes to storage; the
 * error is reported via `storageMessage` and surfaced visibly on public pages.
 */
export async function getManagedState(_options: { strict?: boolean } = {}): Promise<ManageState> {
  const configured = isBlobConfigured();
  if (!configured) {
    return { ...seedManagedData(), configured: false, storageMessage: SETUP_MESSAGE };
  }
  try {
    return { ...(await initializeBlobData()), configured: true, storageMessage: null };
  } catch (error) {
    const detail = describeBlobError(error);
    console.error(`Failed to read managed store (${STORE_KEY}):`, detail);
    const message = `Persistent storage could not be read (${detail}). Existing persistent data was not modified and starter data was not substituted.`;
    return {
      catalogue: [],
      shopListings: [],
      profiles: [],
      configured: true,
      storageMessage: message,
    };
  }
}

/** Shop views computed from the same Blob source, never from hardcoded artwork rates. */
export async function getShopArtworks(): Promise<ShopArtwork[]> {
  return shopArtworksFromState(await getManagedState());
}

async function readConfiguredData(): Promise<ManagedData> {
  if (!isBlobConfigured()) {
    throw new Error('Persistent storage is not configured. Connect a Vercel Blob store first.');
  }
  // Throws on any Blob read failure so a failed read can never lead to writes
  // against starter data or overwrite an existing valid store.
  return initializeBlobData();
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export async function uploadArtworkImage(file: File): Promise<{ url: string; pathname: string }> {
  if (!isBlobConfigured()) {
    throw new Error('Persistent storage is not configured. Connect a Vercel Blob store first.');
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Upload a JPG, PNG, WebP or AVIF image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image must be 10 MB or smaller.');
  }
  const ext =
    file.type === 'image/png'
      ? '.png'
      : file.type === 'image/webp'
        ? '.webp'
        : file.type === 'image/avif'
          ? '.avif'
          : '.jpg';
  const pathname = `uploads/${Date.now()}-${crypto.randomUUID()}${ext}`;
  const access = await resolveBlobAccess();
  const result = await withBlobAuth((auth) =>
    put(pathname, file, {
      ...auth,
      access,
      addRandomSuffix: false,
      contentType: file.type,
      cacheControlMaxAge: 31536000,
    }),
  );
  // Private Blob URLs require an Authorization header, so browsers cannot load
  // them directly. Serve private uploads through the read-only media proxy.
  const url =
    access === 'private' ? `/api/media/${pathname.replace(/^\/+/, '')}` : result.url;
  return { url, pathname: result.pathname };
}

export async function deleteUploadedImage(url: string | null | undefined): Promise<void> {
  if (!url || !isBlobConfigured()) return;
  try {
    const pathname = url.startsWith('/api/media/')
      ? '/' + url.slice('/api/media/'.length).split('?')[0]
      : new URL(url).pathname;
    if (pathname.startsWith('/uploads/')) {
      await withBlobAuth((auth) => del(pathname, auth));
    }
  } catch {
    // Ignore invalid or external URLs.
  }
}

function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function assertUniqueCatalogCode(
  catalogue: CatalogueArtwork[],
  catalogCode: string,
  ignoreId?: string,
): void {
  if (!catalogCode) return;
  const duplicate = catalogue.find(
    (work) => work.catalogCode === catalogCode && work.id !== ignoreId,
  );
  if (duplicate) {
    throw new Error(`Catalog code "${catalogCode}" is already used by "${duplicate.title}".`);
  }
}

function assertValidShippingProfile(
  profiles: ShippingProfile[],
  shippingProfileId: string | null,
): void {
  if (!shippingProfileId) return;
  const profile = profiles.find((item) => item.id === shippingProfileId);
  if (!profile) throw new Error('Selected shipping profile no longer exists.');
  if (!profile.active || profile.rates.length === 0) {
    throw new Error(`Shipping profile "${profile.name}" is not active.`);
  }
}

/* -------------------------------------------------------------------------- */
/* Artwork Catalogue — presentation & documentation only                       */
/* -------------------------------------------------------------------------- */

export async function createCatalogueRecord(
  payload: CatalogueEditableFields & { id?: string; image?: string },
  file?: File | null,
): Promise<CatalogueArtwork> {
  const data = await readConfiguredData();
  if (!payload.image && !file) {
    throw new Error('An artwork image is required.');
  }
  const catalogCode = payload.catalogCode || nextCatalogCode(data.catalogue);
  assertUniqueCatalogCode(data.catalogue, catalogCode);

  const uploaded = file ? await uploadArtworkImage(file) : null;
  const now = new Date().toISOString();
  const artwork: CatalogueArtwork = {
    ...payload,
    id: generateId('artwork'),
    catalogCode,
    image: uploaded?.url ?? (payload.image as string),
    // Legacy presentation fields; no shop pricing or shipping is stored on catalogue records.
    forSale: false,
    isUniqueOriginal: payload.isUniqueOriginal,
    priceUsd: null,
    priceNgn: null,
    priceDisplayNote: 'Enquire with the studio',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    createdAt: now,
    updatedAt: now,
  };
  await writeJsonBlob(STORE_KEY, { ...data, catalogue: [artwork, ...data.catalogue] });
  return artwork;
}

export async function updateCatalogueRecord(
  id: string,
  payload: CatalogueEditableFields & { id?: string; image?: string },
  file?: File | null,
): Promise<CatalogueArtwork> {
  const data = await readConfiguredData();
  const existing = data.catalogue.find((work) => work.id === id);
  if (!existing) throw new Error('Catalogue artwork not found.');
  assertUniqueCatalogCode(data.catalogue, payload.catalogCode, id);

  const uploaded = file ? await uploadArtworkImage(file) : null;
  const artwork: CatalogueArtwork = {
    ...existing,
    ...payload,
    id: existing.id,
    image: uploaded?.url ?? payload.image ?? existing.image,
    // Existing legacy presentation fields are preserved untouched.
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  await writeJsonBlob(STORE_KEY, {
    ...data,
    catalogue: data.catalogue.map((work) => (work.id === id ? artwork : work)),
  });
  if (uploaded) {
    await deleteUploadedImage(existing.image);
  }
  return artwork;
}

export async function deleteCatalogueRecord(
  id: string,
): Promise<{ blockedByListings: ShopListing[] } | { deleted: true }> {
  const data = await readConfiguredData();
  const existing = data.catalogue.find((work) => work.id === id);
  if (!existing) throw new Error('Catalogue artwork not found.');
  const blockedByListings = data.shopListings.filter((listing) => listing.catalogueId === id);
  if (blockedByListings.length > 0) {
    return { blockedByListings };
  }
  await writeJsonBlob(STORE_KEY, {
    ...data,
    catalogue: data.catalogue.filter((work) => work.id !== id),
  });
  await deleteUploadedImage(existing.image);
  return { deleted: true };
}

/* -------------------------------------------------------------------------- */
/* Shop Listings — sales information referencing catalogue artworks            */
/* -------------------------------------------------------------------------- */

export async function createShopListingRecord(
  catalogueId: string,
  payload: ListingPayload,
): Promise<ShopListing> {
  const data = await readConfiguredData();
  const work = data.catalogue.find((item) => item.id === catalogueId);
  if (!work) throw new Error('Select an existing catalogue artwork first.');
  if (data.shopListings.some((listing) => listing.catalogueId === catalogueId)) {
    throw new Error(`"${work.title}" already has a shop listing. Edit the existing listing instead.`);
  }
  assertValidShippingProfile(data.profiles, payload.shippingProfileId);

  const now = new Date().toISOString();
  const listing: ShopListing = {
    ...payload,
    id: generateId('listing'),
    catalogueId,
    createdAt: now,
    updatedAt: now,
  };
  await writeJsonBlob(STORE_KEY, { ...data, shopListings: [...data.shopListings, listing] });
  return listing;
}

export async function updateShopListingRecord(
  id: string,
  payload: ListingPayload,
): Promise<ShopListing> {
  const data = await readConfiguredData();
  const existing = data.shopListings.find((listing) => listing.id === id);
  if (!existing) throw new Error('Shop listing not found.');
  assertValidShippingProfile(data.profiles, payload.shippingProfileId);

  const listing: ShopListing = {
    ...existing,
    ...payload,
    id: existing.id,
    catalogueId: existing.catalogueId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  await writeJsonBlob(STORE_KEY, {
    ...data,
    shopListings: data.shopListings.map((item) => (item.id === id ? listing : item)),
  });
  return listing;
}

export async function deleteShopListingRecord(id: string): Promise<void> {
  const data = await readConfiguredData();
  if (!data.shopListings.some((listing) => listing.id === id)) {
    throw new Error('Shop listing not found.');
  }
  // Catalogue artwork and its image are deliberately left intact.
  await writeJsonBlob(STORE_KEY, {
    ...data,
    shopListings: data.shopListings.filter((listing) => listing.id !== id),
  });
}

/* -------------------------------------------------------------------------- */
/* Shipping Profiles — assigned exclusively to shop listings                   */
/* -------------------------------------------------------------------------- */

export async function createProfileRecord(
  profile: Omit<ShippingProfile, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<ShippingProfile> {
  const data = await readConfiguredData();
  const now = new Date().toISOString();
  const record: ShippingProfile = {
    ...profile,
    id: generateId('profile'),
    createdAt: now,
    updatedAt: now,
  };
  await writeJsonBlob(STORE_KEY, { ...data, profiles: [...data.profiles, record] });
  return record;
}

export async function updateProfileRecord(
  id: string,
  profile: Omit<ShippingProfile, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<ShippingProfile> {
  const data = await readConfiguredData();
  const existing = data.profiles.find((item) => item.id === id);
  if (!existing) throw new Error('Shipping profile not found.');
  const record: ShippingProfile = {
    ...profile,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  // Rates are stored once on the profile; every assigned shop listing reads them live.
  await writeJsonBlob(STORE_KEY, {
    ...data,
    profiles: data.profiles.map((item) => (item.id === id ? record : item)),
  });
  return record;
}

export async function duplicateProfileRecord(id: string): Promise<ShippingProfile> {
  const data = await readConfiguredData();
  const existing = data.profiles.find((item) => item.id === id);
  if (!existing) throw new Error('Shipping profile not found.');
  const now = new Date().toISOString();
  const copy: ShippingProfile = {
    ...existing,
    id: generateId('profile'),
    name: `${existing.name} (Copy)`.slice(0, 120),
    active: false,
    rates: existing.rates.map((rate) => ({ ...rate })),
    createdAt: now,
    updatedAt: now,
  };
  await writeJsonBlob(STORE_KEY, { ...data, profiles: [...data.profiles, copy] });
  return copy;
}

export async function deleteProfileRecord(
  id: string,
): Promise<{ assignedListings: Array<{ id: string; title: string; catalogCode: string }> } | { deleted: true }> {
  const data = await readConfiguredData();
  const catalogueById = new Map(data.catalogue.map((work) => [work.id, work]));
  const assignedListings = data.shopListings
    .filter((listing) => listing.shippingProfileId === id)
    .map((listing) => {
      const work = catalogueById.get(listing.catalogueId);
      return {
        id: listing.id,
        title: work?.title ?? listing.catalogueId,
        catalogCode: work?.catalogCode ?? '',
      };
    });
  if (assignedListings.length > 0) {
    return { assignedListings };
  }
  await writeJsonBlob(STORE_KEY, {
    ...data,
    profiles: data.profiles.filter((item) => item.id !== id),
  });
  return { deleted: true };
}

export function assignedShopArtworksForProfile(
  shopArtworks: ShopArtwork[],
  profileId: string,
): ShopArtwork[] {
  return shopArtworks.filter((work) => work.shippingProfileId === profileId);
}

export function isUploadedBlobImage(url: string): boolean {
  try {
    return new URL(url).pathname.startsWith('/uploads/');
  } catch {
    return false;
  }
}

export type { DestinationRate };
