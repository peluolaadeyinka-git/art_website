import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { requireManageAccess } from '@/lib/manage-auth';
import { createProfileRecord, isBlobConfigured } from '@/lib/managed-store';
import { validateProfilePayload } from '@/lib/profile-form';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  if (!isBlobConfigured()) {
    return apiError('Connect a Vercel Blob store before saving shipping profiles.', 503);
  }
  try {
    const raw = (await request.json()) as Record<string, unknown>;
    const profile = await createProfileRecord(validateProfilePayload(raw));
    return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    return handleManageApiError(error);
  }
}
