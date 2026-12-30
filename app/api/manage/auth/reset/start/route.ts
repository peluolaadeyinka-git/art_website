import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api-helpers';
import {
  AUTH_ISSUER,
  assertRecoverySessionActive,
  checkAuthRateLimit,
  createEnrollmentChallenge,
  ENROLLMENT_COOKIE,
  ENROLLMENT_TTL_MS,
  setAuthCookie,
  verifyAuthRequest,
} from '@/lib/manage-auth';
import { isAuthStorageConfigured } from '@/lib/manage-auth-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Requires an active restricted recovery session; returns a fresh QR/secret once. */
export async function POST(request: Request) {
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  if (!isAuthStorageConfigured()) {
    return apiError('Secure authentication storage is not configured.', 503);
  }
  if (!(await assertRecoverySessionActive())) {
    return apiError('A valid recovery session is required to reset the authenticator.', 401);
  }
  const rate = await checkAuthRateLimit(request, 'reset');
  if (!rate.ok) return rate.response;

  try {
    const challenge = await createEnrollmentChallenge('reset');
    if (!challenge) return apiError('Unable to start authenticator reset.', 500);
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
  } catch {
    return apiError('Unable to start authenticator reset.', 500);
  }
}
