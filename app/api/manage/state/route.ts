import { NextResponse } from 'next/server';
import { apiError, errorMessage } from '@/lib/api-helpers';
import { requireManageAccess } from '@/lib/manage-auth';
import { getManagedState } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(await getManagedState(), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return apiError(errorMessage(error), 500);
  }
}
