import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api-helpers';
import {
  clearAuthCookie,
  endRecoverySession,
  ENROLLMENT_COOKIE,
  logoutCurrentSession,
  RECOVERY_COOKIE,
  SESSION_COOKIE,
  verifyAuthRequest,
} from '@/lib/manage-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  try {
    await logoutCurrentSession();
    await endRecoverySession();
    const response = NextResponse.json(
      { ok: true },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    clearAuthCookie(response, SESSION_COOKIE);
    clearAuthCookie(response, RECOVERY_COOKIE);
    clearAuthCookie(response, ENROLLMENT_COOKIE);
    return response;
  } catch {
    return apiError('Unable to end the session.', 500);
  }
}
