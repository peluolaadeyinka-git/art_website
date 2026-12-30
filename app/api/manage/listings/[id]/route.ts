import { NextResponse } from 'next/server';
import { apiError, errorMessage } from '@/lib/api-helpers';
import { validateListingPayload } from '@/lib/listing-form';
import { requireManageAccess } from '@/lib/manage-auth';
import {
  deleteShopListingRecord,
  isBlobConfigured,
  updateShopListingRecord,
} from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving shop listings.', 503);
  }
  try {
    const { id } = await params;
    const raw = (await request.json()) as Record<string, unknown>;
    const validated = validateListingPayload(raw);
    const listing = await updateShopListingRecord(id, validated);
    return NextResponse.json({ listing });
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
    return apiError('Connect a Vercel Blob store before removing shop listings.', 503);
  }
  try {
    const { id } = await params;
    await deleteShopListingRecord(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(errorMessage(error), 400);
  }
}
