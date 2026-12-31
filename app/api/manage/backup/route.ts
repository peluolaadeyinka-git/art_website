import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { requireManageAccess } from '@/lib/manage-auth';
import { backupExportFilename, createLiveBackup } from '@/lib/managed-backup';

export const dynamic = 'force-dynamic';

/** Authenticated, read-only export of the live Blob store and image references. */
export async function GET() {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  try {
    const backup = await createLiveBackup();
    return NextResponse.json(backup, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Disposition': `attachment; filename="${backupExportFilename()}"`,
      },
    });
  } catch (error) {
    return handleManageApiError(error);
  }
}
