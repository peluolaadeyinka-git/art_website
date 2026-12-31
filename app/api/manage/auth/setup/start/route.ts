import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api-helpers';
import {
  authStorageErrorResponse,
  AUTH_ISSUER,
  clearAuthCookie,
  createEnrollmentChallenge,
  ENROLLMENT_COOKIE,
  ENROLLMENT_TTL_MS,
  rateLimitResponse,
  setAuthCookie,
  verifyAuthRequest,
} from '@/lib/manage-auth';
import { isAuthStorageConfigured, isAuthStorageError } from '@/lib/manage-auth-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Only available before authentication is configured; returns the one-time enrollment QR/secret. */
export async function POST(request: Request) {
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  if (!isAuthStorageConfigured()) {
    return apiError('Secure authentication storage is not configured.', 503);
  }

  try {
    const outcome = await createEnrollmentChallenge(request, 'initial');
    if (outcome.kind === 'rate_limited') return rateLimitResponse(outcome.retryAfterSec);
    if (outcome.kind === 'already_configured') {
      return apiError('Authentication is already configured. Use the login screen.', 409);
    }
    const { challenge } = outcome;
    const response = NextResponse.json(
      {
        qrDataUrl: challenge.qrDataUrl,
        manualSecret: challenge.manualSecret,
        accountLabel: AUTH_ISSUER,
        expiresInSeconds: Math.round(ENROLLMENT_TTL_MS / 1000),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    setAuthCookie(
      response,
      ENROLLMENT_COOKIE,
      challenge.token,
      Math.round(ENROLLMENT_TTL_MS / 1000),
    );
    return response;
  } catch (error) {
    if (isAuthStorageError(error)) return authStorageErrorResponse(error);
    return apiError('Unable to start authenticator setup.', 500);
  }
}

export async function DELETE(request: Request) {
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  const response = NextResponse.json({ ok: true });
  clearAuthCookie(response, ENROLLMENT_COOKIE);
  return response;
}
