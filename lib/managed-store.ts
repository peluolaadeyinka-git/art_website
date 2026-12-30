import { del, get, put } from '@vercel/blob';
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
const ACCESS = 'public' as const;

const SETUP_MESSAGE =
  'Persistent storage is not connected yet. In Vercel, create a Public Blob store for this project and connect it with the BLOB_READ_WRITE_TOKEN (or BLOB_STORE_ID + VERCEL_OIDC_TOKEN) environment variable. Until then, the management page shows read-only starter data and changes cannot be saved.';

export function isBlobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN),
  );
}

export function getStorageMessage(): string | null {
  return isBlobConfigured() ? null : SETUP_MESSAGE;
}

async function readJsonBlob<T>(key: string): Promise<{ found: false } | { found: true; data: T }> {
  // Always bypass CDN cache for managed JSON so /manage and /shop see saved changes immediately.
  const result = await get(key, { access: ACCESS, useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return { found: false };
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

async function writeJsonBlob<T>(key: string, data: T): Promise<void> {
  await put(key, JSON.stringify(data, null, 2), {
    access: ACCESS,
    allowOverwrite: true,
    contentType: 'application/json; charset=utf-8',
    cacheControlMaxAge: 60,
  });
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

/** Normalizes stored data and transparently migrates the earlier single-array shape. */
function normalizeData(data: LegacyStoredData | null): ManagedData {
  const seed = seedManagedData();
  const now = new Date().toISOString();
  const profiles = Array.isArray(data?.profiles) ? data.profiles : seed.profiles;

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
    return seed;
  }

  const catalogueIds = new Set(catalogue.map((work) => work.id));
  // Never keep orphan shop listings whose catalogue artwork no longer exists.
  shopListings = shopListings.filter((listing) => catalogueIds.has(listing.catalogueId));
  return { catalogue, shopListings, profiles };
}

async function initializeBlobData(): Promise<ManagedData> {
  const stored = await readJsonBlob<LegacyStoredData>(STORE_KEY);
  if (stored.found) return normalizeData(stored.data);
  const seed = seedManagedData();
  await writeJsonBlob(STORE_KEY, seed);
  return seed;
}

/** Single source of truth for /manage, the gallery catalogue and the public shop. */
export async function getManagedState(): Promise<ManageState> {
  const configured = isBlobConfigured();
  if (!configured) {
    return { ...seedManagedData(), configured: false, storageMessage: SETUP_MESSAGE };
  }
  try {
    return { ...(await initializeBlobData()), configured: true, storageMessage: null };
  } catch (error) {
    console.error('Failed to read managed store:', error);
    return {
      ...seedManagedData(),
      configured: true,
      storageMessage:
        'Persistent storage could not be read. The website is showing starter catalogue data until the Blob connection is restored.',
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
  const result = await put(pathname, file, {
    access: ACCESS,
    addRandomSuffix: false,
    contentType: file.type,
    cacheControlMaxAge: 31536000,
  });
  return { url: result.url, pathname: result.pathname };
}

export async function deleteUploadedImage(url: string | null | undefined): Promise<void> {
  if (!url || !isBlobConfigured()) return;
  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/uploads/')) {
      await del(url);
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
