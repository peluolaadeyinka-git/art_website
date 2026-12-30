import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api-helpers';
import {
  authStorageErrorResponse,
  clearAuthCookie,
  loginWithRecoveryCode,
  RECOVERY_COOKIE,
  SESSION_COOKIE,
  setAuthCookie,
  verifyAuthRequest,
} from '@/lib/manage-auth';
import { isAuthStorageConfigured, isAuthStorageError, RECOVERY_SESSION_TTL_MS } from '@/lib/manage-auth-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  if (!isAuthStorageConfigured()) {
    return apiError('Secure authentication storage is not configured.', 503);
  }

  let recoveryCode = '';
  try {
    const body = (await request.json()) as Record<string, unknown>;
    recoveryCode = typeof body.recoveryCode === 'string' ? body.recoveryCode.trim() : '';
  } catch {
    return apiError('Enter your recovery code.', 400);
  }
  if (!recoveryCode) return apiError('Enter your recovery code.', 400);

  try {
    const outcome = await loginWithRecoveryCode(request, recoveryCode);
    if (!outcome.ok) return apiError(outcome.error, outcome.status);
    // Restricted recovery session only — never a full management session.
    const response = NextResponse.json(
      { recoverySession: true },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    setAuthCookie(
      response,
      RECOVERY_COOKIE,
      outcome.sessionId,
      Math.round(RECOVERY_SESSION_TTL_MS / 1000),
    );
    clearAuthCookie(response, SESSION_COOKIE);
    return response;
  } catch (error) {
    if (isAuthStorageError(error)) return authStorageErrorResponse(error);
    return apiError('Unable to verify the recovery code at this time.', 500);
  }
}
