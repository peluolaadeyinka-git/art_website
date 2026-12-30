import { del, get, put } from '@vercel/blob';
import { ARTWORKS } from '@/data/artworks';
import { nextCatalogCode, parseDimensions } from '@/lib/artwork-form';
import { REST_OF_WORLD_CODE } from '@/lib/shipping-rates';
import type {
  DestinationRate,
  ManagedArtwork,
  ManagedData,
  ManageState,
  ShippingProfile,
} from '@/lib/shipping-types';

/** One JSON blob holds artworks and profiles together so they cannot drift out of sync. */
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

function seedManagedData(): ManagedData {
  const now = new Date().toISOString();
  const profiles = [defaultShippingProfile()];
  const defaultProfileId = profiles[0].id;

  const artworks: ManagedArtwork[] = ARTWORKS.map((work) => {
    const parsed = parseDimensions(work.dimensions || '');
    return {
      ...work,
      shippingProfileId: work.forSale ? defaultProfileId : null,
      published: true,
      height: parsed.height,
      width: parsed.width,
      dimensionUnit: parsed.unit,
      createdAt: now,
      updatedAt: now,
    };
  });

  return { artworks, profiles };
}

function normalizeData(data: Partial<ManagedData> | null): ManagedData {
  const seed = seedManagedData();
  const profiles = Array.isArray(data?.profiles) ? data.profiles : seed.profiles;
  const artworks = Array.isArray(data?.artworks)
    ? data.artworks.map((work) => ({
        ...work,
        shippingProfileId: work.shippingProfileId ?? null,
        published: work.published !== false,
        createdAt: work.createdAt ?? new Date().toISOString(),
        updatedAt: work.updatedAt ?? new Date().toISOString(),
      }))
    : seed.artworks;
  return { artworks, profiles };
}

async function initializeBlobData(): Promise<ManagedData> {
  const stored = await readJsonBlob<ManagedData>(STORE_KEY);
  if (stored.found) return normalizeData(stored.data);
  const seed = seedManagedData();
  await writeJsonBlob(STORE_KEY, seed);
  return seed;
}

/** Single source of truth for both /manage and the public shop. */
export async function getManagedState(): Promise<ManageState> {
  if (!isBlobConfigured()) {
    return { ...seedManagedData(), configured: false, storageMessage: SETUP_MESSAGE };
  }
  const data = await initializeBlobData();
  return { ...data, configured: true, storageMessage: null };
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
  artworks: ManagedArtwork[],
  catalogCode: string,
  ignoreId?: string,
): void {
  if (!catalogCode) return;
  const duplicate = artworks.find(
    (work) => work.catalogCode === catalogCode && work.id !== ignoreId,
  );
  if (duplicate) {
    throw new Error(`Catalog code "${catalogCode}" is already used by "${duplicate.title}".`);
  }
}

export async function createArtworkRecord(
  payload: Omit<ManagedArtwork, 'id' | 'image' | 'createdAt' | 'updatedAt'> & {
    id?: string;
    image?: string;
  },
  file?: File | null,
): Promise<ManagedArtwork> {
  const data = await readConfiguredData();
  if (!payload.image && !file) {
    throw new Error('An artwork image is required.');
  }
  if (payload.shippingProfileId && !data.profiles.some((p) => p.id === payload.shippingProfileId)) {
    throw new Error('Selected shipping profile no longer exists.');
  }

  const catalogCode = payload.catalogCode || nextCatalogCode(data.artworks);
  assertUniqueCatalogCode(data.artworks, catalogCode);

  const uploaded = file ? await uploadArtworkImage(file) : null;
  const now = new Date().toISOString();
  const artwork: ManagedArtwork = {
    ...payload,
    id: generateId('artwork'),
    catalogCode,
    image: uploaded?.url ?? (payload.image as string),
    createdAt: now,
    updatedAt: now,
  };
  await writeJsonBlob(STORE_KEY, { ...data, artworks: [artwork, ...data.artworks] });
  return artwork;
}

export async function updateArtworkRecord(
  id: string,
  payload: Omit<ManagedArtwork, 'id' | 'image' | 'createdAt' | 'updatedAt'> & {
    id?: string;
    image?: string;
  },
  file?: File | null,
): Promise<ManagedArtwork> {
  const data = await readConfiguredData();
  const existing = data.artworks.find((work) => work.id === id);
  if (!existing) throw new Error('Artwork not found.');
  if (payload.shippingProfileId && !data.profiles.some((p) => p.id === payload.shippingProfileId)) {
    throw new Error('Selected shipping profile no longer exists.');
  }
  assertUniqueCatalogCode(data.artworks, payload.catalogCode, id);

  const uploaded = file ? await uploadArtworkImage(file) : null;
  const artwork: ManagedArtwork = {
    ...existing,
    ...payload,
    id: existing.id,
    image: uploaded?.url ?? payload.image ?? existing.image,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  await writeJsonBlob(STORE_KEY, {
    ...data,
    artworks: data.artworks.map((work) => (work.id === id ? artwork : work)),
  });
  if (uploaded) {
    await deleteUploadedImage(existing.image);
  }
  return artwork;
}

export async function deleteArtworkRecord(id: string): Promise<void> {
  const data = await readConfiguredData();
  const existing = data.artworks.find((work) => work.id === id);
  if (!existing) throw new Error('Artwork not found.');
  await writeJsonBlob(STORE_KEY, {
    ...data,
    artworks: data.artworks.filter((work) => work.id !== id),
  });
  await deleteUploadedImage(existing.image);
}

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
  // Rates are stored once on the profile; every assigned artwork reads them live.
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
): Promise<{ assignedArtworks: ManagedArtwork[] } | { deleted: true }> {
  const data = await readConfiguredData();
  const assignedArtworks = data.artworks.filter((work) => work.shippingProfileId === id);
  if (assignedArtworks.length > 0) {
    return { assignedArtworks };
  }
  await writeJsonBlob(STORE_KEY, {
    ...data,
    profiles: data.profiles.filter((item) => item.id !== id),
  });
  return { deleted: true };
}

export function assignedArtworksForProfile(
  artworks: ManagedArtwork[],
  profileId: string,
): ManagedArtwork[] {
  return artworks.filter((work) => work.shippingProfileId === profileId);
}

export function isUploadedBlobImage(url: string): boolean {
  try {
    return new URL(url).pathname.startsWith('/uploads/');
  } catch {
    return false;
  }
}

export type { DestinationRate };
