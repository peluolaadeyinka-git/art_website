import { NextResponse } from 'next/server';
import { apiError, errorMessage } from '@/lib/api-helpers';
import { requireManageAccess } from '@/lib/manage-auth';
import { deleteProfileRecord, isBlobConfigured, updateProfileRecord } from '@/lib/managed-store';
import { validateProfilePayload } from '@/lib/profile-form';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving shipping profiles.', 503);
  }
  try {
    const { id } = await params;
    const raw = (await request.json()) as Record<string, unknown>;
    const profile = await updateProfileRecord(id, validateProfilePayload(raw));
    return NextResponse.json({ profile });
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
    return apiError('Connect a Vercel Blob store before deleting shipping profiles.', 503);
  }
  try {
    const { id } = await params;
    const result = await deleteProfileRecord(id);
    if ('assignedArtworks' in result) {
      return apiError(
        `This shipping profile is assigned to ${result.assignedArtworks.length} artwork(s). Reassign those artworks before deleting it.`,
        409,
        {
          assignedArtworks: result.assignedArtworks.map((work) => ({
            id: work.id,
            title: work.title,
            catalogCode: work.catalogCode,
          })),
        },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(errorMessage(error), 400);
  }
}
