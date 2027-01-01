import { list } from '@vercel/blob';
import {
  describeBlobError,
  getManagedState,
  isBlobConfigured,
  withBlobAuth,
} from '@/lib/managed-store';
import type { CatalogueArtwork, ManagedData, ShopListing, InvoiceRequest, InquiryRecord } from '@/lib/managed-types';
import type { ShippingProfile } from '@/lib/shipping-types';

/** Explicit phrase required before any backup can be restored over live data. */
export const RESTORE_CONFIRMATION = 'RESTORE LIVE DATA';
export const LIVE_BACKUP_FORMAT = 'kpeluola-live-backup-v1';
export const LIVE_STORE_KEY = 'managed/store.json';

export interface LiveBackup {
  format: typeof LIVE_BACKUP_FORMAT;
  exportedAt: string;
  storeKey: typeof LIVE_STORE_KEY;
  data: ManagedData;
  uploads: string[];
}

/**
 * Reads live Blob data strictly (never starter data) and records the current
 * uploaded image pathnames. The exported JSON doubles as the local-dev snapshot.
 */
export async function createLiveBackup(): Promise<LiveBackup> {
  if (!isBlobConfigured()) {
    throw new Error('Persistent storage is not configured. Connect a Vercel Blob store first.');
  }
  const state = await getManagedState({ strict: true });
  if (state.storageMessage || !state.configured) {
    throw new Error(
      state.storageMessage ?? 'Persistent storage is not configured; no backup was created.',
    );
  }
  const listed = await withBlobAuth((auth) =>
    list({ ...auth, prefix: 'uploads/', limit: 1000 }),
  );
  const uploads = (listed.blobs ?? [])
    .map((blob) => blob.pathname)
    .filter((pathname) => pathname.startsWith('uploads/'))
    .sort();

  return {
    format: LIVE_BACKUP_FORMAT,
    exportedAt: new Date().toISOString(),
    storeKey: LIVE_STORE_KEY,
    data: {
      catalogue: state.catalogue,
      shopListings: state.shopListings,
      profiles: state.profiles,
      invoiceRequests: state.invoiceRequests ?? [],
      inquiries: state.inquiries ?? [],
    },
    uploads,
  };
}

export function backupExportFilename(now = new Date()): string {
  const date = now.toISOString().slice(0, 10);
  return `kpeluola-live-backup-${date}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function assertUniqueIds(items: Array<{ id: unknown }>, label: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (typeof item.id !== 'string' || !item.id) {
      throw new Error(`Backup ${label} entry is missing a valid id.`);
    }
    if (seen.has(item.id)) {
      throw new Error(`Backup ${label} contains duplicate id "${item.id}".`);
    }
    seen.add(item.id);
  }
}

/**
 * Validates an exported backup before any restore. Returns the exact records
 * from the backup — never adds starter data, deduplicates or deletes records.
 */
export function validateBackupForRestore(payload: unknown): ManagedData {
  if (!isRecord(payload)) throw new Error('Invalid backup file.');
  if (payload.format !== LIVE_BACKUP_FORMAT) {
    throw new Error('Unrecognized backup format; restore was refused.');
  }
  const data = payload.data;
  if (!isRecord(data)) throw new Error('Backup is missing live store data.');
  if (
    !Array.isArray(data.catalogue) ||
    !Array.isArray(data.shopListings) ||
    !Array.isArray(data.profiles)
  ) {
    throw new Error('Backup must include catalogue, shopListings and profiles arrays.');
  }
  if (data.catalogue.length === 0) {
    throw new Error('Backup catalogue is empty; restore was refused.');
  }

  const catalogue = data.catalogue as CatalogueArtwork[];
  const shopListings = data.shopListings as ShopListing[];
  const profiles = data.profiles as ShippingProfile[];

  assertUniqueIds(catalogue, 'catalogue');
  assertUniqueIds(shopListings, 'shop listing');
  assertUniqueIds(profiles, 'shipping profile');

  const catalogueIds = new Set(catalogue.map((work) => work.id));
  const profileIds = new Set(profiles.map((profile) => profile.id));

  for (const work of catalogue) {
    if (typeof work.title !== 'string' || typeof work.image !== 'string' || !work.image) {
      throw new Error(`Backup catalogue entry "${work.id}" is missing title or image.`);
    }
  }
  for (const listing of shopListings) {
    if (!catalogueIds.has(listing.catalogueId)) {
      throw new Error(`Backup listing "${listing.id}" references a missing catalogue artwork.`);
    }
    if (listing.shippingProfileId && !profileIds.has(listing.shippingProfileId)) {
      throw new Error(`Backup listing "${listing.id}" references a missing shipping profile.`);
    }
  }
  for (const profile of profiles) {
    if (typeof profile.name !== 'string' || !Array.isArray(profile.rates)) {
      throw new Error(`Backup shipping profile "${profile.id}" is invalid.`);
    }
  }

  const invoiceRequests = Array.isArray(data.invoiceRequests)
    ? (data.invoiceRequests as InvoiceRequest[])
    : [];
  const inquiries = Array.isArray(data.inquiries)
    ? (data.inquiries as InquiryRecord[])
    : [];
  // Preserve optional request/message history when present, but never fail a restore
  // of a valid catalogue/shop/profile backup if history is absent.
  return { catalogue, shopListings, profiles, invoiceRequests, inquiries };
}

export { describeBlobError };
