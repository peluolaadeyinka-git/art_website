import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api-helpers';
import {
  authStorageErrorResponse,
  clearAuthCookie,
  loginWithTotp,
  RECOVERY_COOKIE,
  SESSION_COOKIE,
  setAuthCookie,
  verifyAuthRequest,
} from '@/lib/manage-auth';
import { isAuthStorageConfigured, isAuthStorageError, SESSION_TTL_MS } from '@/lib/manage-auth-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  if (!isAuthStorageConfigured()) {
    return apiError('Secure authentication storage is not configured.', 503);
  }

  let code = '';
  try {
    const body = (await request.json()) as Record<string, unknown>;
    code = typeof body.code === 'string' ? body.code.trim() : '';
  } catch {
    return apiError('Enter the six-digit verification code.', 400);
  }
  if (!/^\d{6}$/.test(code)) {
    return apiError('Enter the six-digit verification code.', 400);
  }

  try {
    const outcome = await loginWithTotp(request, code);
    if (!outcome.ok) return apiError(outcome.error, outcome.status);
    const response = NextResponse.json(
      { authenticated: true },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    setAuthCookie(response, SESSION_COOKIE, outcome.sessionId, Math.round(SESSION_TTL_MS / 1000));
    clearAuthCookie(response, RECOVERY_COOKIE);
    return response;
  } catch (error) {
    if (isAuthStorageError(error)) return authStorageErrorResponse(error);
    return apiError('Unable to verify the code at this time.', 500);
  }
}
