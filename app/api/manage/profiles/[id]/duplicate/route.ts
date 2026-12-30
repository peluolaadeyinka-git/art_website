import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { requireManageAccess } from '@/lib/manage-auth';
import { duplicateProfileRecord, isBlobConfigured } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before duplicating shipping profiles.', 503);
  }
  try {
    const { id } = await params;
    const profile = await duplicateProfileRecord(id);
    return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    return handleManageApiError(error);
  }
}
