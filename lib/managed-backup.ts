import { list } from '@vercel/blob';
import {
  describeBlobError,
  getManagedState,
  isBlobConfigured,
  withBlobAuth,
} from '@/lib/managed-store';
import type { ManagedData } from '@/lib/managed-types';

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
    },
    uploads,
  };
}

export function backupExportFilename(now = new Date()): string {
  const date = now.toISOString().slice(0, 10);
  return `kpeluola-live-backup-${date}.json`;
}

export { describeBlobError };
