import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api-helpers';
import {
  assertRecoverySessionActive,
  authStorageErrorResponse,
  clearAuthCookie,
  ENROLLMENT_COOKIE,
  RECOVERY_COOKIE,
  SESSION_COOKIE,
  setAuthCookie,
  verifyAndActivateEnrollment,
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
  if (!(await assertRecoverySessionActive())) {
    return apiError('A valid recovery session is required to reset the authenticator.', 401);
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
    const outcome = await verifyAndActivateEnrollment(request, code, 'reset');
    if (!outcome.ok) {
      const response = apiError(outcome.error, outcome.status);
      if (outcome.expired) clearAuthCookie(response, ENROLLMENT_COOKIE);
      return response;
    }
    const response = NextResponse.json(
      { activated: true, recoveryCode: outcome.result.recoveryCode },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    setAuthCookie(response, SESSION_COOKIE, outcome.result.sessionId, Math.round(SESSION_TTL_MS / 1000));
    clearAuthCookie(response, ENROLLMENT_COOKIE);
    clearAuthCookie(response, RECOVERY_COOKIE);
    return response;
  } catch (error) {
    if (isAuthStorageError(error)) return authStorageErrorResponse(error);
    return apiError('Unable to complete authenticator reset.', 500);
  }
}
