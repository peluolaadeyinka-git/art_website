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
  InquiryRecord,
  InvoiceRequest,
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

function normalizeShippingRate(rate: Partial<DestinationRate>): DestinationRate | null {
  const scope = rate.scope;
  const code = typeof rate.code === 'string' ? rate.code.trim().toUpperCase() : '';
  if ((scope !== 'country' && scope !== 'region' && scope !== 'rest_of_world') || !code) return null;
  const amountUsd =
    typeof rate.amountUsd === 'number' && Number.isFinite(rate.amountUsd) ? rate.amountUsd : null;
  const amountNgn =
    typeof (rate as { amountNgn?: unknown }).amountNgn === 'number' &&
    Number.isFinite((rate as { amountNgn?: number }).amountNgn)
      ? ((rate as { amountNgn?: number }).amountNgn as number)
      : null;
  return {
    id: typeof rate.id === 'string' && rate.id ? rate.id : generateId('rate'),
    scope,
    code,
    amountUsd,
    ...(amountNgn !== null ? { amountNgn } : {}),
    customQuoteRequired: Boolean(rate.customQuoteRequired) || amountUsd === null,
  };
}

function normalizeShippingProfile(profile: ShippingProfile): ShippingProfile {
  return {
    ...profile,
    rates: (Array.isArray(profile.rates) ? profile.rates : [])
      .map((rate) => normalizeShippingRate(rate as unknown as Partial<DestinationRate>))
      .filter((rate): rate is DestinationRate => Boolean(rate)),
  };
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

  return { catalogue, shopListings, profiles, invoiceRequests: [], inquiries: [] };
}

type LegacyStoredData = {
  artworks?: Array<CatalogueArtwork & { shippingProfileId?: string | null; published?: boolean }>;
  shopListings?: ShopListing[];
  catalogue?: CatalogueArtwork[];
  profiles?: ShippingProfile[];
  invoiceRequests?: InvoiceRequest[];
  inquiries?: InquiryRecord[];
};

/** Normalizes stored data without ever substituting starter data for live records. */
function normalizeData(data: LegacyStoredData | null): ManagedData {
  if (!data || typeof data !== 'object') {
    throw new Error('Stored managed data is empty or invalid; existing Blob data was not replaced.');
  }
  const now = new Date().toISOString();
  const profiles = (Array.isArray(data?.profiles) && data.profiles.length > 0
    ? data.profiles
    : seedManagedData().profiles
  ).map(normalizeShippingProfile);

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
  const invoiceRequests = Array.isArray(data.invoiceRequests)
    ? data.invoiceRequests
        .filter((entry): entry is InvoiceRequest => Boolean(entry && typeof entry === 'object'))
        .map((entry) => normalizeInvoiceRequest(entry as Partial<InvoiceRequest>))
    : [];
  const inquiries = Array.isArray(data.inquiries)
    ? data.inquiries
        .filter((entry): entry is InquiryRecord => Boolean(entry && typeof entry === 'object'))
        .map((entry) => normalizeInquiryRecord(entry as Partial<InquiryRecord>))
    : [];
  return { catalogue, shopListings, profiles, invoiceRequests, inquiries };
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
      invoiceRequests: [],
      inquiries: [],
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
  const record: ShippingProfile = normalizeShippingProfile({
    ...profile,
    id: generateId('profile'),
    createdAt: now,
    updatedAt: now,
  });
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
  const record: ShippingProfile = normalizeShippingProfile({
    ...profile,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  });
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

function normalizeInquiryRecord(raw: Partial<InquiryRecord>): InquiryRecord {
  const type: InquiryRecord['type'] = raw.type === 'commission' ? 'commission' : raw.type === 'purchase' ? 'purchase' : 'general';
  const typeLabel = type === 'commission' ? 'Commission Enquiry' : type === 'purchase' ? 'Purchase Request' : 'General Studio Enquiry';
  const statusRaw = raw.status;
  const status: InquiryRecord['status'] =
    statusRaw === 'in_progress' || statusRaw === 'replied' || statusRaw === 'closed' ? statusRaw : 'new';
  const telegramNotificationStatus =
    raw.telegramNotificationStatus === 'sent' || raw.telegramNotificationStatus === 'failed' || raw.telegramNotificationStatus === 'skipped_duplicate'
      ? raw.telegramNotificationStatus
      : 'not_configured';
  const archivedAt = typeof raw.archivedAt === 'string' && raw.archivedAt.trim() ? raw.archivedAt : null;
  return {
    id: typeof raw.id === 'string' ? raw.id : generateId('inq'),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    type,
    typeLabel,
    status,
    fullName: typeof raw.fullName === 'string' ? raw.fullName : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    subject: typeof raw.subject === 'string' ? raw.subject : '',
    message: typeof raw.message === 'string' ? raw.message : '',
    artworkTitle: typeof raw.artworkTitle === 'string' && raw.artworkTitle.trim() ? raw.artworkTitle : null,
    catalogueReference: typeof raw.catalogueReference === 'string' && raw.catalogueReference.trim() ? raw.catalogueReference : null,
    commissionDetails: raw.commissionDetails && typeof raw.commissionDetails === 'object'
      ? {
          medium: typeof raw.commissionDetails.medium === 'string' ? raw.commissionDetails.medium : undefined,
          dimensions: typeof raw.commissionDetails.dimensions === 'string' ? raw.commissionDetails.dimensions : undefined,
          setting: typeof raw.commissionDetails.setting === 'string' ? raw.commissionDetails.setting : undefined,
          timeline: typeof raw.commissionDetails.timeline === 'string' ? raw.commissionDetails.timeline : undefined,
        }
      : null,
    purchaseDetails: raw.purchaseDetails && typeof raw.purchaseDetails === 'object'
      ? {
          destinationCountry: typeof raw.purchaseDetails.destinationCountry === 'string' ? raw.purchaseDetails.destinationCountry : undefined,
          itemCount: typeof raw.purchaseDetails.itemCount === 'number' ? raw.purchaseDetails.itemCount : undefined,
          totalUsd: typeof raw.purchaseDetails.totalUsd === 'number' ? raw.purchaseDetails.totalUsd : null,
          items: Array.isArray(raw.purchaseDetails.items)
            ? raw.purchaseDetails.items
                .filter((i): i is { title: string; catalogCode?: string | null; quantity: number } => Boolean(i && typeof i === 'object'))
                .map((i) => ({
                  title: typeof (i as { title?: unknown }).title === 'string' ? (i as { title: string }).title : '',
                  catalogCode: typeof (i as { catalogCode?: unknown }).catalogCode === 'string' ? (i as { catalogCode: string }).catalogCode : null,
                  quantity: typeof (i as { quantity?: unknown }).quantity === 'number' ? (i as { quantity: number }).quantity : 1,
                }))
            : undefined,
        }
      : null,
    telegramNotificationStatus,
    telegramNotificationDetail: typeof raw.telegramNotificationDetail === 'string' ? raw.telegramNotificationDetail : null,
    duplicateSubmissionKey: typeof raw.duplicateSubmissionKey === 'string' && raw.duplicateSubmissionKey.trim() ? raw.duplicateSubmissionKey : null,
    archivedAt,
  };
}

function normalizeInvoiceRequest(raw: Partial<InvoiceRequest>): InvoiceRequest {
  const status = (raw.status as InvoiceRequest['status']) || 'new';
  const inquiryStatusRaw = (raw as Partial<InvoiceRequest>).inquiryStatus;
  const inquiryStatus = inquiryStatusRaw === 'in_progress' || inquiryStatusRaw === 'replied' || inquiryStatusRaw === 'closed' ? inquiryStatusRaw : 'new';
  const confirmationEmailStatus = (raw.confirmationEmailStatus as InvoiceRequest['confirmationEmailStatus']) || 'not_configured';
  const telegramNotificationStatus =
    raw.telegramNotificationStatus === 'sent' || raw.telegramNotificationStatus === 'failed' || raw.telegramNotificationStatus === 'skipped_duplicate'
      ? raw.telegramNotificationStatus
      : 'not_configured';
  const archivedAt = typeof raw.archivedAt === 'string' && raw.archivedAt.trim() ? raw.archivedAt : null;
  return {
    id: typeof raw.id === 'string' ? raw.id : generateId('invreq'),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    status,
    inquiryStatus,
    provider: raw.provider === 'raenest' ? 'raenest' : 'paypal',
    currency: raw.currency === 'EUR' || raw.currency === 'GBP' ? raw.currency : 'USD',
    customer: raw.customer as InvoiceRequest['customer'],
    billingSameAsShipping: raw.billingSameAsShipping !== false,
    billingAddress: (raw.billingAddress as InvoiceRequest['billingAddress']) ?? null,
    note: typeof raw.note === 'string' ? raw.note : '',
    items: Array.isArray(raw.items) ? (raw.items as InvoiceRequest['items']) : [],
    artworkSubtotalUsd: typeof raw.artworkSubtotalUsd === 'number' ? raw.artworkSubtotalUsd : null,
    shippingTotalUsd: typeof raw.shippingTotalUsd === 'number' ? raw.shippingTotalUsd : null,
    estimatedTotalUsd: typeof raw.estimatedTotalUsd === 'number' ? raw.estimatedTotalUsd : null,
    currencyRateFromUsd: typeof raw.currencyRateFromUsd === 'number' ? raw.currencyRateFromUsd : null,
    artworkSubtotalSelectedCurrency: typeof raw.artworkSubtotalSelectedCurrency === 'number' ? raw.artworkSubtotalSelectedCurrency : null,
    shippingTotalSelectedCurrency: typeof raw.shippingTotalSelectedCurrency === 'number' ? raw.shippingTotalSelectedCurrency : null,
    estimatedTotalSelectedCurrency: typeof raw.estimatedTotalSelectedCurrency === 'number' ? raw.estimatedTotalSelectedCurrency : null,
    totalsNote: typeof raw.totalsNote === 'string' ? raw.totalsNote : '',
    confirmationEmailStatus,
    confirmationEmailDetail: typeof raw.confirmationEmailDetail === 'string' ? raw.confirmationEmailDetail : null,
    telegramNotificationStatus,
    telegramNotificationDetail: typeof raw.telegramNotificationDetail === 'string' ? raw.telegramNotificationDetail : null,
    // Manual-first default. Future API automation must be explicitly enabled elsewhere.
    invoiceMode: raw.invoiceMode === 'automatic' ? 'automatic' : 'manual',
    manualReviewRequired: raw.manualReviewRequired !== false,
    providerInvoiceReference: typeof raw.providerInvoiceReference === 'string' && raw.providerInvoiceReference.trim() ? raw.providerInvoiceReference : null,
    providerPaymentStatus: (raw.providerPaymentStatus as InvoiceRequest['providerPaymentStatus']) || 'not_invoiced',
    duplicateSubmissionKey: typeof raw.duplicateSubmissionKey === 'string' && raw.duplicateSubmissionKey.trim() ? raw.duplicateSubmissionKey : null,
    archivedAt,
  };
}

export async function createInvoiceRequestRecord(
  request: Omit<InvoiceRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'inquiryStatus' | 'telegramNotificationStatus' | 'telegramNotificationDetail'> & {
    status?: InvoiceRequest['status'];
    inquiryStatus?: InvoiceRequest['inquiryStatus'];
    telegramNotificationStatus?: InvoiceRequest['telegramNotificationStatus'];
    telegramNotificationDetail?: string | null;
  },
): Promise<{ record: InvoiceRequest; duplicate: boolean }> {
  const data = await readConfiguredData();
  const now = new Date().toISOString();
  const record: InvoiceRequest = normalizeInvoiceRequest({
    ...request,
    id: generateId('invreq'),
    status: request.status ?? 'new',
    inquiryStatus: request.inquiryStatus ?? 'new',
    telegramNotificationStatus: request.telegramNotificationStatus ?? 'not_configured',
    telegramNotificationDetail: request.telegramNotificationDetail ?? null,
    createdAt: now,
    updatedAt: now,
  } as InvoiceRequest);

  // Best-effort duplicate guard: same customer+provider+currency+items within 10 minutes.
  const duplicateWindowMs = 10 * 60 * 1000;
  const nowMs = Date.parse(now);
  const existing = (data.invoiceRequests ?? []).find((item) => {
    if (!record.duplicateSubmissionKey || item.duplicateSubmissionKey !== record.duplicateSubmissionKey) return false;
    const t = Date.parse(item.createdAt);
    return Number.isFinite(t) && nowMs - t >= 0 && nowMs - t <= duplicateWindowMs;
  });
  if (existing) return { record: existing, duplicate: true };

  await writeJsonBlob(STORE_KEY, {
    ...data,
    invoiceRequests: [record, ...(data.invoiceRequests ?? [])],
  });
  return { record, duplicate: false };
}

export async function updateInvoiceRequestStatus(
  id: string,
  status: InvoiceRequest['status'],
): Promise<InvoiceRequest> {
  const data = await readConfiguredData();
  const existing = (data.invoiceRequests ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Invoice request not found.');
  const providerPaymentStatus: InvoiceRequest['providerPaymentStatus'] =
    status === 'paid' ? 'paid' : status === 'invoice_sent' ? 'invoice_sent' : status === 'cancelled' ? 'cancelled' : existing.providerPaymentStatus ?? 'not_invoiced';
  const updated: InvoiceRequest = normalizeInvoiceRequest({
    ...existing,
    status,
    providerPaymentStatus,
    updatedAt: new Date().toISOString(),
  });
  await writeJsonBlob(STORE_KEY, {
    ...data,
    invoiceRequests: (data.invoiceRequests ?? []).map((item) => (item.id === id ? updated : item)),
  });
  return updated;
}

export async function updateInvoiceRequestInquiryStatus(
  id: string,
  inquiryStatus: InvoiceRequest['inquiryStatus'],
): Promise<InvoiceRequest> {
  const data = await readConfiguredData();
  const existing = (data.invoiceRequests ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Invoice request not found.');
  const updated: InvoiceRequest = normalizeInvoiceRequest({
    ...existing,
    inquiryStatus,
    updatedAt: new Date().toISOString(),
  });
  await writeJsonBlob(STORE_KEY, {
    ...data,
    invoiceRequests: (data.invoiceRequests ?? []).map((item) => (item.id === id ? updated : item)),
  });
  return updated;
}

export async function updateInvoiceRequestTelegramOutcome(
  id: string,
  telegramNotificationStatus: InvoiceRequest['telegramNotificationStatus'],
  telegramNotificationDetail: string | null,
): Promise<void> {
  const data = await readConfiguredData();
  const existing = (data.invoiceRequests ?? []).find((item) => item.id === id);
  if (!existing) return;
  await writeJsonBlob(STORE_KEY, {
    ...data,
    invoiceRequests: (data.invoiceRequests ?? []).map((item) =>
      item.id === id
        ? { ...item, telegramNotificationStatus, telegramNotificationDetail, updatedAt: new Date().toISOString() }
        : item,
    ),
  });
}

export async function updateInvoiceRequestEmailOutcome(
  id: string,
  confirmationEmailStatus: InvoiceRequest['confirmationEmailStatus'],
  confirmationEmailDetail: string | null,
): Promise<void> {
  const data = await readConfiguredData();
  const existing = (data.invoiceRequests ?? []).find((item) => item.id === id);
  if (!existing) return;
  await writeJsonBlob(STORE_KEY, {
    ...data,
    invoiceRequests: (data.invoiceRequests ?? []).map((item) =>
      item.id === id
        ? { ...item, confirmationEmailStatus, confirmationEmailDetail, updatedAt: new Date().toISOString() }
        : item,
    ),
  });
}

export async function archiveInvoiceRequestRecord(id: string): Promise<InvoiceRequest> {
  const data = await readConfiguredData();
  const existing = (data.invoiceRequests ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Invoice request not found.');
  const updated = normalizeInvoiceRequest({ ...existing, archivedAt: existing.archivedAt || new Date().toISOString(), updatedAt: new Date().toISOString() });
  await writeJsonBlob(STORE_KEY, { ...data, invoiceRequests: (data.invoiceRequests ?? []).map((item) => (item.id === id ? updated : item)) });
  return updated;
}

export async function restoreInvoiceRequestRecord(id: string): Promise<InvoiceRequest> {
  const data = await readConfiguredData();
  const existing = (data.invoiceRequests ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Invoice request not found.');
  const updated = normalizeInvoiceRequest({ ...existing, archivedAt: null, updatedAt: new Date().toISOString() });
  await writeJsonBlob(STORE_KEY, { ...data, invoiceRequests: (data.invoiceRequests ?? []).map((item) => (item.id === id ? updated : item)) });
  return updated;
}

export async function deleteArchivedInvoiceRequestRecord(id: string): Promise<void> {
  const data = await readConfiguredData();
  const existing = (data.invoiceRequests ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Invoice request not found.');
  if (!existing.archivedAt) throw new Error('Only archived invoice requests can be permanently deleted.');
  await writeJsonBlob(STORE_KEY, { ...data, invoiceRequests: (data.invoiceRequests ?? []).filter((item) => item.id !== id) });
}

export async function createInquiryRecord(
  request: Omit<InquiryRecord, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'telegramNotificationStatus' | 'telegramNotificationDetail'> & {
    status?: InquiryRecord['status'];
    telegramNotificationStatus?: InquiryRecord['telegramNotificationStatus'];
    telegramNotificationDetail?: string | null;
  },
): Promise<{ record: InquiryRecord; duplicate: boolean }> {
  const data = await readConfiguredData();
  const now = new Date().toISOString();
  const nowMs = Date.parse(now);
  const record = normalizeInquiryRecord({
    ...request,
    id: generateId('inq'),
    status: request.status ?? 'new',
    telegramNotificationStatus: request.telegramNotificationStatus ?? 'not_configured',
    telegramNotificationDetail: request.telegramNotificationDetail ?? null,
    createdAt: now,
    updatedAt: now,
  });

  // Best-effort duplicate guard: same submission key within 10 minutes.
  const duplicateWindowMs = 10 * 60 * 1000;
  const existing = (data.inquiries ?? []).find((item) => {
    if (!record.duplicateSubmissionKey || item.duplicateSubmissionKey !== record.duplicateSubmissionKey) return false;
    const t = Date.parse(item.createdAt);
    return Number.isFinite(t) && nowMs - t >= 0 && nowMs - t <= duplicateWindowMs;
  });
  if (existing) return { record: existing, duplicate: true };

  await writeJsonBlob(STORE_KEY, {
    ...data,
    inquiries: [record, ...(data.inquiries ?? [])],
  });
  return { record, duplicate: false };
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryRecord['status'],
): Promise<InquiryRecord> {
  const data = await readConfiguredData();
  const existing = (data.inquiries ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Inquiry not found.');
  const updated = normalizeInquiryRecord({ ...existing, status, updatedAt: new Date().toISOString() });
  await writeJsonBlob(STORE_KEY, {
    ...data,
    inquiries: (data.inquiries ?? []).map((item) => (item.id === id ? updated : item)),
  });
  return updated;
}

export async function updateInquiryTelegramOutcome(
  id: string,
  telegramNotificationStatus: InquiryRecord['telegramNotificationStatus'],
  telegramNotificationDetail: string | null,
): Promise<void> {
  const data = await readConfiguredData();
  const existing = (data.inquiries ?? []).find((item) => item.id === id);
  if (!existing) return;
  await writeJsonBlob(STORE_KEY, {
    ...data,
    inquiries: (data.inquiries ?? []).map((item) =>
      item.id === id
        ? { ...item, telegramNotificationStatus, telegramNotificationDetail, updatedAt: new Date().toISOString() }
        : item,
    ),
  });
}

export async function archiveInquiryRecord(id: string): Promise<InquiryRecord> {
  const data = await readConfiguredData();
  const existing = (data.inquiries ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Inquiry not found.');
  const updated = normalizeInquiryRecord({ ...existing, archivedAt: existing.archivedAt || new Date().toISOString(), updatedAt: new Date().toISOString() });
  await writeJsonBlob(STORE_KEY, { ...data, inquiries: (data.inquiries ?? []).map((item) => (item.id === id ? updated : item)) });
  return updated;
}

export async function restoreInquiryRecord(id: string): Promise<InquiryRecord> {
  const data = await readConfiguredData();
  const existing = (data.inquiries ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Inquiry not found.');
  const updated = normalizeInquiryRecord({ ...existing, archivedAt: null, updatedAt: new Date().toISOString() });
  await writeJsonBlob(STORE_KEY, { ...data, inquiries: (data.inquiries ?? []).map((item) => (item.id === id ? updated : item)) });
  return updated;
}

export async function deleteArchivedInquiryRecord(id: string): Promise<void> {
  const data = await readConfiguredData();
  const existing = (data.inquiries ?? []).find((item) => item.id === id);
  if (!existing) throw new Error('Inquiry not found.');
  if (!existing.archivedAt) throw new Error('Only archived inquiries can be permanently deleted.');
  await writeJsonBlob(STORE_KEY, { ...data, inquiries: (data.inquiries ?? []).filter((item) => item.id !== id) });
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
