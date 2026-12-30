import { NextResponse } from 'next/server';
import { apiError, handleManageApiError, readArtworkRequest } from '@/lib/api-helpers';
import { validateCataloguePayload } from '@/lib/artwork-form';
import { requireManageAccess } from '@/lib/manage-auth';
import { createCatalogueRecord, isBlobConfigured } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving catalogue artworks.', 503);
  }
  try {
    const { payload, file } = await readArtworkRequest(request);
    const validated = validateCataloguePayload(payload);
    const artwork = await createCatalogueRecord(validated, file);
    return NextResponse.json({ artwork }, { status: 201 });
  } catch (error) {
    return handleManageApiError(error);
  }
}
