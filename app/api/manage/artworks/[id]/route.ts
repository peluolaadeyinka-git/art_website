import { NextResponse } from 'next/server';
import { apiError, errorMessage, readArtworkRequest } from '@/lib/api-helpers';
import { validateArtworkPayload } from '@/lib/artwork-form';
import { requireManageAccess } from '@/lib/manage-auth';
import { deleteArtworkRecord, isBlobConfigured, updateArtworkRecord } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving artwork listings.', 503);
  }
  try {
    const { id } = await params;
    const { payload, file } = await readArtworkRequest(request);
    const validated = validateArtworkPayload(payload);
    const artwork = await updateArtworkRecord(id, validated, file);
    return NextResponse.json({ artwork });
  } catch (error) {
    return apiError(errorMessage(error), 400);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before deleting artwork listings.', 503);
  }
  try {
    const { id } = await params;
    await deleteArtworkRecord(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(errorMessage(error), 400);
  }
}
