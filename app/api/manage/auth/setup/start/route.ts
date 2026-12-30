import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api-helpers';
import {
  authStorageErrorResponse,
  AUTH_ISSUER,
  checkAuthRateLimit,
  clearAuthCookie,
  createEnrollmentChallenge,
  ENROLLMENT_COOKIE,
  ENROLLMENT_TTL_MS,
  setAuthCookie,
  verifyAuthRequest,
} from '@/lib/manage-auth';
import { isAuthStorageConfigured, isAuthStorageError, readAuthSnapshot } from '@/lib/manage-auth-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Only available before authentication is configured; returns the one-time enrollment QR/secret. */
export async function POST(request: Request) {
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  if (!isAuthStorageConfigured()) {
    return apiError('Secure authentication storage is not configured.', 503);
  }
  let rate;
  try {
    rate = await checkAuthRateLimit(request, 'setup');
  } catch (error) {
    return authStorageErrorResponse(error);
  }
  if (!rate.ok) return rate.response;

  try {
    const snapshot = await readAuthSnapshot();
    if (snapshot.configured) {
      return apiError('Authentication is already configured. Use the login screen.', 409);
    }
    const challenge = await createEnrollmentChallenge('initial');
    if (!challenge) {
      return apiError('Authentication is already configured. Use the login screen.', 409);
    }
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
