import { NextResponse } from 'next/server';
import { apiError, errorMessage, readArtworkRequest } from '@/lib/api-helpers';
import { validateCataloguePayload } from '@/lib/artwork-form';
import { requireManageAccess } from '@/lib/manage-auth';
import {
  deleteCatalogueRecord,
  isBlobConfigured,
  updateCatalogueRecord,
} from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving catalogue artworks.', 503);
  }
  try {
    const { id } = await params;
    const { payload, file } = await readArtworkRequest(request);
    const validated = validateCataloguePayload(payload);
    const artwork = await updateCatalogueRecord(id, validated, file);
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
    return apiError('Connect a Vercel Blob store before deleting catalogue artworks.', 503);
  }
  try {
    const { id } = await params;
    const result = await deleteCatalogueRecord(id);
    if ('blockedByListings' in result) {
      return apiError(
        `This artwork cannot be deleted from the catalogue while it has ${result.blockedByListings.length} shop listing(s). Remove the shop listing first; the catalogue artwork will remain intact.`,
        409,
        {
          blockedByListings: result.blockedByListings.map((listing) => ({
            id: listing.id,
            published: listing.published,
          })),
        },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(errorMessage(error), 400);
  }
}
