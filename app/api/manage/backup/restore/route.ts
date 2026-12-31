import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { requireManageAccess, verifyAuthRequest } from '@/lib/manage-auth';
import {
  LIVE_STORE_KEY,
  RESTORE_CONFIRMATION,
  validateBackupForRestore,
} from '@/lib/managed-backup';
import { isBlobConfigured, writeJsonBlob } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

/**
 * Deliberate, authenticated restore of a validated backup over live managed data.
 * Never runs automatically, never deletes uploaded image blobs, and requires both
 * a valid CSRF/origin check and the exact typed confirmation phrase.
 */
export async function POST(request: Request) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before restoring data.', 503);
  }

  try {
    const body = await request.json();
    if (
      !body ||
      body.confirmed !== true ||
      body.confirmation !== RESTORE_CONFIRMATION
    ) {
      return apiError(
        `Type "${RESTORE_CONFIRMATION}" exactly and confirm before restoring live data.`,
        400,
      );
    }
    const data = validateBackupForRestore(body.backup);
    await writeJsonBlob(LIVE_STORE_KEY, data);
    return NextResponse.json({
      restored: true,
      restoredAt: new Date().toISOString(),
      catalogueCount: data.catalogue.length,
      shopListingCount: data.shopListings.length,
      profileCount: data.profiles.length,
    });
  } catch (error) {
    return handleManageApiError(error);
  }
}
