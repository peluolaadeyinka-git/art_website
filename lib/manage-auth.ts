import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import QRCode from 'qrcode';
import type { AuthStatus } from '@/lib/manage-auth-types';
import {
  AUTH_ISSUER,
  AuthConfigError,
  decryptSecret,
  encryptSecret,
  formatManualSecret,
  generateRecoveryCode,
  generateTotpSecret,
  hashRecoveryCode,
  normalizeRecoveryCode,
  otpauthUri,
  randomSessionId,
  safeCompare,
  sha256,
  verifyRecoveryCodeHash,
  verifyTotpCode,
} from '@/lib/manage-auth-crypto';
import {
  AuthStorageBusyError,
  consumeRateLimit,
  describeAuthStorageError,
  ENROLLMENT_TTL_MS,
  isAuthStorageConfigured,
  isAuthStorageError,
  mutateAuthFile,
  readAuthSnapshot,
  RECOVERY_SESSION_TTL_MS,
  SESSION_TTL_MS,
  sessionKey,
  type AuthFile,
  type SessionScope,
} from '@/lib/manage-auth-store';

export { AUTH_ISSUER } from '@/lib/manage-auth-crypto';
export { ENROLLMENT_TTL_MS } from '@/lib/manage-auth-store';

export const SESSION_COOKIE = 'kp_manage_session';
export const RECOVERY_COOKIE = 'kp_manage_recovery';
export const ENROLLMENT_COOKIE = 'kp_manage_enroll';
export const CSRF_COOKIE = 'kp_manage_csrf';

const AUTH_FAILURE_MESSAGE = 'Authentication failed. Please check your code and try again.';
const RECOVERY_FAILURE_MESSAGE = 'Recovery code is incorrect or has already been used.';

export type ManageAuthResult =
  | { ok: true }
  | { ok: false; response: NextResponse };

export function storageUnavailableResponse(): NextResponse {
  return NextResponse.json(
    {
      error:
        'Secure authentication storage is not configured. Set MANAGE_ENCRYPTION_KEY and connect a private Blob store (MANAGE_AUTH_BLOB_TOKEN or MANAGE_AUTH_BLOB_STORE_ID + VERCEL_OIDC_TOKEN), then redeploy.',
      code: 'AUTH_STORAGE_UNAVAILABLE',
    },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function unauthorizedResponse(message = 'Authentication required.'): NextResponse {
  return NextResponse.json(
    { error: message, code: 'UNAUTHORIZED' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } },
  );
}

function forbiddenResponse(): NextResponse {
  return NextResponse.json(
    { error: 'Invalid request origin or CSRF token.', code: 'CSRF_REJECTED' },
    { status: 403, headers: { 'Cache-Control': 'no-store' } },
  );
}

/** Specific, non-sensitive JSON response for auth storage / CAS failures. */
export function authStorageErrorResponse(error: unknown): NextResponse {
  if (!isAuthStorageError(error)) {
    return NextResponse.json(
      { error: 'Authentication request failed. Please try again.', code: 'AUTH_FAILURE' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const busy = error instanceof AuthStorageBusyError;
  return NextResponse.json(
    {
      error: describeAuthStorageError(error),
      code: busy ? 'AUTH_STORAGE_BUSY' : 'AUTH_STORAGE_UNAVAILABLE',
    },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

export function setAuthCookie(
  response: NextResponse,
  name: string,
  value: string,
  maxAgeSeconds: number,
): void {
  response.cookies.set({ name, value, ...cookieOptions(maxAgeSeconds) });
}

export function clearAuthCookie(response: NextResponse, name: string): void {
  response.cookies.set({ name, value: '', ...cookieOptions(0) });
}

/**
 * Single server-side guard for /manage and every /api/manage/* route.
 * Only a valid, unexpired, full-scope session tied to the current authenticator
 * credential generation grants access; recovery sessions and enrollment cookies
 * are never accepted here.
 */
export async function requireManageAccess(): Promise<ManageAuthResult> {
  if (!isAuthStorageConfigured()) {
    return { ok: false, response: storageUnavailableResponse() };
  }
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
    if (!sessionId) return { ok: false, response: unauthorizedResponse() };

    const snapshot = await readAuthSnapshot();
    const session = snapshot.sessions[sessionKey(sessionId)];
    if (
      !snapshot.configured ||
      !session ||
      session.scope !== 'full' ||
      session.version !== snapshot.version ||
      session.expiresAt <= Date.now()
    ) {
      return { ok: false, response: unauthorizedResponse('Session expired or invalid.') };
    }
    return { ok: true };
  } catch (error) {
    console.error('Manage authentication check failed:', error instanceof AuthConfigError ? error.message : 'storage error');
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Authentication storage is unavailable.', code: 'AUTH_STORAGE_UNAVAILABLE' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      ),
    };
  }
}

/** Returns the restricted recovery session, if present and valid. */
export async function getRecoverySession(): Promise<boolean> {
  if (!isAuthStorageConfigured()) return false;
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(RECOVERY_COOKIE)?.value;
  if (!sessionId) return false;
  try {
    const snapshot = await readAuthSnapshot();
    const session = snapshot.sessions[sessionKey(sessionId)];
    return Boolean(session && session.scope === 'recovery' && session.expiresAt > Date.now());
  } catch {
    return false;
  }
}

export async function getEnrollmentHash(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ENROLLMENT_COOKIE)?.value;
  return token ? sessionKey(token) : null;
}

/** Non-sensitive status only; never returns secrets, hashes, QR codes or sessions. */
export async function getAuthStatus(): Promise<{ status: AuthStatus; csrfToken: string | null }> {
  const cookieStore = await cookies();
  let csrfToken = cookieStore.get(CSRF_COOKIE)?.value ?? null;
  if (!csrfToken) {
    csrfToken = randomSessionId();
  }

  const storageReady = isAuthStorageConfigured();
  let configured = false;
  let authenticated = false;
  let recoverySession = false;
  let enrollmentPending = false;
  let sessionExpired = false;

  if (storageReady) {
    try {
      const snapshot = await readAuthSnapshot();
      configured = snapshot.configured;
      const fullId = cookieStore.get(SESSION_COOKIE)?.value;
      const fullSession = fullId ? snapshot.sessions[sessionKey(fullId)] : undefined;
      authenticated = Boolean(
        configured &&
          fullSession &&
          fullSession.scope === 'full' &&
          fullSession.version === snapshot.version &&
          fullSession.expiresAt > Date.now(),
      );
      if (!authenticated && fullSession) sessionExpired = true;

      const recoveryId = cookieStore.get(RECOVERY_COOKIE)?.value;
      const recovery = recoveryId ? snapshot.sessions[sessionKey(recoveryId)] : undefined;
      recoverySession = Boolean(recovery && recovery.scope === 'recovery' && recovery.expiresAt > Date.now());

      const enrollId = cookieStore.get(ENROLLMENT_COOKIE)?.value;
      const enrollment = enrollId ? snapshot.enrollments[sessionKey(enrollId)] : undefined;
      enrollmentPending = Boolean(enrollment && enrollment.expiresAt > Date.now());
    } catch {
      // Status remains unauthenticated if storage cannot be read.
    }
  }

  return {
    status: {
      storageReady,
      configured,
      authenticated,
      recoverySession,
      enrollmentPending,
      csrfToken,
      sessionExpired,
    },
    csrfToken,
  };
}

function requestOriginMatches(request: Request): boolean {
  const host = request.headers.get('host');
  const forwardedHost = request.headers.get('x-forwarded-host');
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  const raw = origin ?? referer;
  if (!raw) return false;
  let candidate: URL;
  try {
    candidate = new URL(raw);
  } catch {
    return false;
  }
  const allowedHosts = [host, forwardedHost].filter(Boolean);
  return allowedHosts.some((allowed) => allowed === candidate.host);
}

/** CSRF + origin protection for every state-changing authentication request. */
export async function verifyAuthRequest(
  request: Request,
): Promise<{ ok: true; csrfToken: string } | { ok: false; response: NextResponse }> {
  if (!requestOriginMatches(request)) return { ok: false, response: forbiddenResponse() };
  const cookieStore = await cookies();
  const csrfCookie = cookieStore.get(CSRF_COOKIE)?.value;
  const csrfHeader = request.headers.get('x-manage-csrf');
  if (!csrfCookie || !csrfHeader || !safeCompare(csrfCookie, csrfHeader)) {
    return { ok: false, response: forbiddenResponse() };
  }
  return { ok: true, csrfToken: csrfCookie };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 80);
  return (request.headers.get('x-real-ip') ?? 'unknown').slice(0, 80);
}

function rateLimitKeys(request: Request, purpose: string): string[] {
  return [`ip:${sha256(clientIp(request) + ':' + purpose)}`, `global:${purpose}`];
}

/** Consumes the rate-limit buckets inside the SAME CAS mutation as the auth operation. */
function consumeAuthRateLimit(
  data: AuthFile,
  request: Request,
  purpose: string,
): { allowed: boolean; retryAfterSec: number } {
  let retryAfterSec = 0;
  for (const key of rateLimitKeys(request, purpose)) {
    const result = consumeRateLimit(data, key, key.startsWith('global:') ? 40 : 10);
    if (!result.allowed) retryAfterSec = Math.max(retryAfterSec, result.retryAfterSec);
  }
  return { allowed: retryAfterSec === 0, retryAfterSec };
}

const TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait before trying again.';

/**
 * Runs rate-limit enforcement and the credential mutation in one atomic
 * compare-and-swap write: no separate rate-limit or cleanup writes, no window
 * where rate limiting and credential changes can diverge.
 */
async function mutateWithRateLimit<T>(
  request: Request,
  purpose: string,
  mutate: (data: AuthFile) => T | null | Promise<T | null>,
): Promise<
  | { rateLimited: false; result: T | null }
  | { rateLimited: true; retryAfterSec: number }
> {
  const outcome = await mutateAuthFile(async (data) => {
    const rate = consumeAuthRateLimit(data, request, purpose);
    if (!rate.allowed) {
      return { rateLimited: true as const, retryAfterSec: rate.retryAfterSec, result: null as T | null };
    }
    const result = await mutate(data);
    if (result === null) return null;
    return { rateLimited: false as const, retryAfterSec: 0, result };
  });
  if (!outcome) return { rateLimited: false, result: null };
  return outcome.rateLimited
    ? { rateLimited: true, retryAfterSec: outcome.retryAfterSec }
    : { rateLimited: false, result: outcome.result };
}

export function rateLimitResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    { error: TOO_MANY_ATTEMPTS, code: 'RATE_LIMITED' },
    {
      status: 429,
      headers: {
        'Cache-Control': 'no-store',
        'Retry-After': String(Math.max(30, retryAfterSec)),
      },
    },
  );
}

export interface EnrollmentChallenge {
  secret: string;
  manualSecret: string;
  qrDataUrl: string;
  token: string;
}

export type EnrollmentOutcome =
  | { kind: 'challenge'; challenge: EnrollmentChallenge }
  | { kind: 'rate_limited'; retryAfterSec: number }
  | { kind: 'already_configured' };

/** Creates a pending enrollment in one CAS write, including rate limiting. */
export async function createEnrollmentChallenge(
  request: Request,
  purpose: 'initial' | 'reset',
): Promise<EnrollmentOutcome> {
  const secret = generateTotpSecret();
  const token = randomSessionId();
  const qrDataUrl = await QRCode.toDataURL(otpauthUri(secret), {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 220,
    color: { dark: '#0F0F0E', light: '#FFFFFF' },
  });

  const outcome = await mutateWithRateLimit(
    request,
    purpose === 'initial' ? 'setup' : 'reset',
    (data) => {
      if (purpose === 'initial' && data.configured) return null;
      const now = Date.now();
      // Invalidate any prior pending enrollments so only the latest QR is active.
      data.enrollments = {
        [sessionKey(token)]: {
          secretEnc: encryptSecret(secret),
          purpose,
          createdAt: now,
          expiresAt: now + ENROLLMENT_TTL_MS,
          attempts: 0,
          usedSteps: [],
        },
      };
      return true;
    },
  );

  if (outcome.rateLimited) {
    return { kind: 'rate_limited', retryAfterSec: outcome.retryAfterSec };
  }
  if (!outcome.result) return { kind: 'already_configured' };
  return {
    kind: 'challenge',
    challenge: { secret, manualSecret: formatManualSecret(secret), qrDataUrl, token },
  };
}

function isKnownTotpStep(data: AuthFile, version: number, step: number): boolean {
  return Boolean(data.usedTotpSteps[`${version}:${step}`]);
}

function markTotpStep(data: AuthFile, version: number, step: number): void {
  data.usedTotpSteps[`${version}:${step}`] = Date.now();
}

export interface ActivationResult {
  recoveryCode: string;
  sessionId: string;
}

/**
 * Verifies a 6-digit TOTP code for the pending enrollment and only then
 * activates the authenticator (initial setup or deliberate reset).
 * Returns the one-time recovery code exactly once.
 */
export async function verifyAndActivateEnrollment(
  request: Request,
  code: string,
  purpose: 'initial' | 'reset',
): Promise<
  | { ok: true; result: ActivationResult }
  | { ok: false; status: number; error: string; expired?: boolean }
> {
  const enrollmentHash = await getEnrollmentHash();
  if (!enrollmentHash) {
    return { ok: false, status: 400, error: 'Setup session expired. Start setup again.', expired: true };
  }

  const ratePurpose = purpose === 'initial' ? 'setup' : 'reset';
  const recovery = generateRecoveryCode();
  const recoveryHash = await hashRecoveryCode(recovery.normalized);
  const sessionId = randomSessionId();
  const now = Date.now();

  const limited = await mutateWithRateLimit(request, ratePurpose, (data) => {
    const enrollment = data.enrollments[enrollmentHash];
    if (!enrollment || enrollment.purpose !== purpose) {
      return { kind: 'expired' as const };
    }
    if (enrollment.expiresAt <= now || enrollment.attempts >= 10) {
      delete data.enrollments[enrollmentHash];
      return { kind: 'expired' as const };
    }

    const secret = decryptSecret(enrollment.secretEnc);
    const step = verifyTotpCode(secret, code, now);
    if (step === null || enrollment.usedSteps.includes(step)) {
      enrollment.attempts += 1;
      return { kind: 'invalid' as const };
    }
    // Activation: invalidate old credentials (if any) and every existing session.
    data.version += 1;
    data.configured = true;
    data.totpSecretEnc = encryptSecret(secret);
    data.recoveryHash = recoveryHash;
    data.recoveryUsedAt = null;
    data.enrollments = {};
    data.sessions = {
      [sessionKey(sessionId)]: {
        scope: 'full',
        version: data.version,
        createdAt: now,
        expiresAt: now + SESSION_TTL_MS,
      },
    };
    data.usedTotpSteps = { [`${data.version}:${step}`]: now };
    return { kind: 'activated' as const };
  });

  if (limited.rateLimited) {
    return { ok: false, status: 429, error: TOO_MANY_ATTEMPTS };
  }
  const outcome = limited.result;
  if (!outcome) return { ok: false, status: 400, error: 'Setup session expired. Start setup again.', expired: true };
  if (outcome.kind === 'expired') {
    return { ok: false, status: 400, error: 'Setup session expired. Start setup again.', expired: true };
  }
  if (outcome.kind === 'invalid') {
    return { ok: false, status: 400, error: 'Invalid verification code. Please try again.' };
  }
  return { ok: true, result: { recoveryCode: recovery.display, sessionId } };
}

/** Normal TOTP login: grants a full, persistent management session. */
export async function loginWithTotp(
  request: Request,
  code: string,
): Promise<
  | { ok: true; sessionId: string }
  | { ok: false; status: number; error: string }
> {
  const cookieStore = await cookies();
  const existingSessionId = cookieStore.get(SESSION_COOKIE)?.value;
  const existingRecoveryId = cookieStore.get(RECOVERY_COOKIE)?.value;
  const sessionId = randomSessionId();
  const now = Date.now();
  const limited = await mutateWithRateLimit(request, 'login', (data) => {
    if (!data.configured || !data.totpSecretEnc) return { kind: 'not_configured' as const };
    const secret = decryptSecret(data.totpSecretEnc);
    const step = verifyTotpCode(secret, code, now);
    if (step === null) return { kind: 'invalid' as const };
    if (isKnownTotpStep(data, data.version, step)) return { kind: 'reused' as const };

    // Prevent session fixation: remove the presented session ID before issuing a new one.
    if (existingSessionId) delete data.sessions[sessionKey(existingSessionId)];
    if (existingRecoveryId) delete data.sessions[sessionKey(existingRecoveryId)];
    markTotpStep(data, data.version, step);
    data.sessions[sessionKey(sessionId)] = {
      scope: 'full',
      version: data.version,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };
    return { kind: 'ok' as const };
  });

  if (limited.rateLimited) {
    return { ok: false, status: 429, error: TOO_MANY_ATTEMPTS };
  }
  const outcome = limited.result;
  if (!outcome) return { ok: false, status: 400, error: AUTH_FAILURE_MESSAGE };
  if (outcome.kind === 'ok') return { ok: true, sessionId };
  return { ok: false, status: 400, error: AUTH_FAILURE_MESSAGE };
}

/** One-time recovery login: consumes the hash atomically and grants only a restricted session. */
export async function loginWithRecoveryCode(
  request: Request,
  input: string,
): Promise<
  | { ok: true; sessionId: string }
  | { ok: false; status: number; error: string }
> {
  const normalized = normalizeRecoveryCode(input);
  if (normalized.length < 16) {
    return { ok: false, status: 400, error: RECOVERY_FAILURE_MESSAGE };
  }

  const cookieStore = await cookies();
  const existingRecoveryId = cookieStore.get(RECOVERY_COOKIE)?.value;
  const sessionId = randomSessionId();
  const now = Date.now();
  let matched = false;

  const limited = await mutateWithRateLimit<{ kind: 'ok' | 'unavailable' | 'invalid' }>(
    request,
    'recovery',
    async (data) => {
      if (!data.configured || !data.recoveryHash || data.recoveryUsedAt !== null) {
        return { kind: 'unavailable' as const };
      }
      matched = await verifyRecoveryCodeHash(normalized, data.recoveryHash);
      if (!matched) return { kind: 'invalid' as const };

      // Invalidate the recovery code permanently and all full sessions, while
      // leaving the existing TOTP configuration untouched until a deliberate reset.
      data.recoveryHash = null;
      data.recoveryUsedAt = now;
      data.sessions = {
        [sessionKey(sessionId)]: {
          scope: 'recovery',
          version: data.version,
          createdAt: now,
          expiresAt: now + RECOVERY_SESSION_TTL_MS,
        },
      };
      if (existingRecoveryId) delete data.sessions[sessionKey(existingRecoveryId)];
      return { kind: 'ok' as const };
    },
  );

  if (limited.rateLimited) {
    return { ok: false, status: 429, error: TOO_MANY_ATTEMPTS };
  }
  const outcome = limited.result;
  if (!outcome) return { ok: false, status: 400, error: RECOVERY_FAILURE_MESSAGE };
  if (outcome.kind === 'ok') return { ok: true, sessionId };
  return { ok: false, status: 400, error: RECOVERY_FAILURE_MESSAGE };
}

/** Removes all sessions and enrollments tied to the presented cookies in one CAS write. */
export async function clearAuthSessions(): Promise<void> {
  const cookieStore = await cookies();
  const keys = [SESSION_COOKIE, RECOVERY_COOKIE, ENROLLMENT_COOKIE]
    .map((name) => cookieStore.get(name)?.value)
    .filter((value): value is string => Boolean(value))
    .map(sessionKey);
  if (keys.length === 0) return;
  await mutateAuthFile((data) => {
    for (const key of keys) {
      delete data.sessions[key];
      delete data.enrollments[key];
    }
    return true;
  });
}

/** Used by reset start to ensure the pending enrollment is tied to the recovery session. */
export async function assertRecoverySessionActive(): Promise<boolean> {
  return getRecoverySession();
}

export const MANAGE_ACCOUNT_LABEL = AUTH_ISSUER;
