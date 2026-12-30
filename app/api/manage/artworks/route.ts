import { NextResponse } from 'next/server';
import { apiError, errorMessage, readArtworkRequest } from '@/lib/api-helpers';
import { validateArtworkPayload } from '@/lib/artwork-form';
import { requireManageAccess } from '@/lib/manage-auth';
import { createArtworkRecord, isBlobConfigured } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving artwork listings.', 503);
  }
  try {
    const { payload, file } = await readArtworkRequest(request);
    const validated = validateArtworkPayload(payload);
    const artwork = await createArtworkRecord(validated, file);
    return NextResponse.json({ artwork }, { status: 201 });
  } catch (error) {
    return apiError(errorMessage(error), 400);
  }
}
