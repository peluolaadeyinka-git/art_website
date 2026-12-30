import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { validateListingPayload } from '@/lib/listing-form';
import { requireManageAccess } from '@/lib/manage-auth';
import { createShopListingRecord, isBlobConfigured } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving shop listings.', 503);
  }
  try {
    const raw = (await request.json()) as Record<string, unknown>;
    const catalogueId = typeof raw.catalogueId === 'string' ? raw.catalogueId.trim() : '';
    if (!catalogueId) throw new Error('Select an existing catalogue artwork.');
    const validated = validateListingPayload(raw);
    const listing = await createShopListingRecord(catalogueId, validated);
    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    return handleManageApiError(error);
  }
}
