import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { requireManageAccess } from '@/lib/manage-auth';
import { getManagedState } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(await getManagedState({ strict: true }), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return handleManageApiError(error);
  }
}
