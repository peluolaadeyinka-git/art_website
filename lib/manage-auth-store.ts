import { BlobError, BlobPreconditionFailedError, get, head, put } from '@vercel/blob';
import { readFile, writeFile } from 'node:fs/promises';
import { AuthConfigError, sha256 } from '@/lib/manage-auth-crypto';

const AUTH_CAS_MAX_ATTEMPTS = 12;

/** Raised when optimistic concurrency retries are exhausted; never overwrites newer state. */
export class AuthStorageBusyError extends Error {
  constructor(detail?: string) {
    super(
      detail
        ? `Authentication storage is busy after repeated concurrent updates (${detail}). Please try again in a moment.`
        : 'Authentication storage is busy after repeated concurrent updates. Please try again in a moment.',
    );
    this.name = 'AuthStorageBusyError';
  }
}

/** Never include credential values in client-facing error text. */
export function describeAuthStorageError(error: unknown): string {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return raw.replace(/vercel_blob_[a-z0-9_]+/gi, '[REDACTED_TOKEN]').slice(0, 300);
}

export function isAuthStorageError(error: unknown): boolean {
  return (
    error instanceof AuthConfigError ||
    error instanceof AuthStorageBusyError ||
    error instanceof BlobError ||
    (error instanceof Error &&
      /Vercel Blob|ETag mismatch|Authentication storage|Private authentication Blob/i.test(error.message))
  );
}

/**
 * Authentication state lives in a PRIVATE Vercel Blob store, deliberately
 * separate from the public `managed/store.json` artwork/shipping store.
 * All reads use `useCache: false`, and all writes use ETag compare-and-swap
 * so a one-time recovery code cannot be consumed by two concurrent requests.
 */
const AUTH_BLOB_KEY = 'auth/state.json';
const LOCAL_FILE = process.env.MANAGE_AUTH_LOCAL_FILE;

export type SessionScope = 'full' | 'recovery';

export interface AuthSession {
  scope: SessionScope;
  version: number;
  createdAt: number;
  expiresAt: number;
}

export interface PendingEnrollment {
  secretEnc: string;
  purpose: 'initial' | 'reset';
  createdAt: number;
  expiresAt: number;
  attempts: number;
  usedSteps: number[];
}

export interface RateBucket {
  count: number;
  windowStart: number;
  blockedUntil: number;
}

export interface AuthFile {
  version: number;
  configured: boolean;
  totpSecretEnc: string | null;
  recoveryHash: string | null;
  recoveryUsedAt: number | null;
  enrollments: Record<string, PendingEnrollment>;
  sessions: Record<string, AuthSession>;
  rateLimits: Record<string, RateBucket>;
  usedTotpSteps: Record<string, number>;
  updatedAt: number;
}

function emptyAuthFile(): AuthFile {
  return {
    version: 1,
    configured: false,
    totpSecretEnc: null,
    recoveryHash: null,
    recoveryUsedAt: null,
    enrollments: {},
    sessions: {},
    rateLimits: {},
    usedTotpSteps: {},
    updatedAt: 0,
  };
}

function privateCredentials() {
  const token = process.env.MANAGE_AUTH_BLOB_TOKEN?.trim();
  const storeId = process.env.MANAGE_AUTH_BLOB_STORE_ID?.trim();

  if (token) return { token } as const;
  // Pass only storeId so @vercel/blob resolves and refreshes the rotating OIDC
  // token automatically (request header on Vercel Functions, env var locally).
  if (storeId) return { storeId } as const;
  throw new AuthConfigError('Private authentication Blob storage is not configured.');
}

function privateReadOptions() {
  return { ...privateCredentials(), access: 'private' as const, useCache: false as const };
}

function privateWriteOptions(etag?: string) {
  return { ...privateCredentials(), access: 'private' as const, ...(etag ? { ifMatch: etag } : {}) };
}

export function isAuthStorageConfigured(): boolean {
  if (!process.env.MANAGE_ENCRYPTION_KEY?.trim()) return false;
  if (isLocalDevStoreEnabled()) return true;
  try {
    privateCredentials();
    return true;
  } catch {
    return false;
  }
}

function isLocalDevStoreEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' && Boolean(LOCAL_FILE?.trim());
}

function localOptions() {
  if (!process.env.MANAGE_ENCRYPTION_KEY?.trim()) {
    throw new AuthConfigError('MANAGE_ENCRYPTION_KEY is not configured.');
  }
  if (!isLocalDevStoreEnabled()) {
    throw new AuthConfigError('Private authentication Blob storage is not configured.');
  }
  return LOCAL_FILE!.trim();
}

async function readStore(): Promise<{ data: AuthFile; etag: string | undefined }> {
  if (isLocalDevStoreEnabled()) {
    try {
      const raw = await readFile(localOptions(), 'utf8');
      return {
        data: normalizeAuthFile(JSON.parse(raw) as Partial<AuthFile>),
        etag: sha256(raw),
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { data: emptyAuthFile(), etag: undefined };
      }
      throw error;
    }
  }

  const current = await get(AUTH_BLOB_KEY, privateReadOptions());
  if (!current || current.statusCode !== 200 || !current.stream) {
    const probe = await head(AUTH_BLOB_KEY, privateCredentials()).catch(() => null);
    // A missing blob has no ETag; creation is handled without ifMatch.
    if (probe) throw new Error('Unable to read authentication store.');
    return { data: emptyAuthFile(), etag: undefined };
  }
  const reader = current.stream.getReader();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const bytes = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const text = new TextDecoder().decode(bytes);
  return {
    data: normalizeAuthFile(JSON.parse(text) as Partial<AuthFile>),
    etag: current.blob.etag,
  };
}

function normalizeAuthFile(raw: Partial<AuthFile>): AuthFile {
  const base = emptyAuthFile();
  return {
    ...base,
    ...raw,
    configured: Boolean(raw.configured && raw.totpSecretEnc),
    enrollments: raw.enrollments ?? {},
    sessions: raw.sessions ?? {},
    rateLimits: raw.rateLimits ?? {},
    usedTotpSteps: raw.usedTotpSteps ?? {},
  };
}

async function writeStore(data: AuthFile, etag: string | undefined): Promise<void> {
  const payload = JSON.stringify(data, null, 2);
  if (isLocalDevStoreEnabled()) {
    await writeFile(localOptions(), payload, { encoding: 'utf8', flag: 'w' });
    return;
  }
  await put(AUTH_BLOB_KEY, payload, {
    ...privateWriteOptions(etag),
    allowOverwrite: true,
    contentType: 'application/json; charset=utf-8',
    cacheControlMaxAge: 0,
  });
}

/**
 * @vercel/blob 2.x does not set `error.name` on BlobPreconditionFailedError
 * (it inherits 'Error' from Error.prototype), so checking `name` never matched
 * and ETag mismatches aborted immediately instead of retrying.
 */
function isPreconditionError(error: unknown): boolean {
  return (
    error instanceof BlobPreconditionFailedError ||
    (error instanceof Error && /Precondition failed: ETag mismatch/i.test(error.message))
  );
}

/** Exponential backoff with jitter gives overlapping writers time to settle. */
function casBackoffMs(attempt: number): number {
  return Math.min(400, 40 * 2 ** attempt) + Math.floor(Math.random() * 40);
}

let localMutex: Promise<void> = Promise.resolve();

async function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const previous = localMutex;
  let release: () => void = () => {};
  localMutex = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

/** Compare-and-swap mutation; returns null when the mutator aborts by returning null. */
export async function mutateAuthFile<T>(
  mutate: (data: AuthFile) => T | null | Promise<T | null>,
): Promise<T | null> {
  if (isLocalDevStoreEnabled()) {
    return withLocalLock(async () => {
      const { data, etag } = await readStore();
      pruneExpired(data);
      const result = await mutate(data);
      if (result === null) return null;
      await writeStore(data, etag);
      return result;
    });
  }

  // Every CAS attempt re-reads the latest blob content AND ETag before applying
  // the mutation, so a legitimate update is never based on stale state and can
  // never overwrite a newer version written by another request.
  let lastEtag: string | undefined;
  for (let attempt = 0; attempt < AUTH_CAS_MAX_ATTEMPTS; attempt += 1) {
    const { data, etag } = await readStore();
    lastEtag = etag;
    pruneExpired(data);
    const result = await mutate(data);
    if (result === null) return null;
    try {
      await writeStore(data, etag);
      return result;
    } catch (error) {
      if (!isPreconditionError(error)) throw error;
      if (attempt < AUTH_CAS_MAX_ATTEMPTS - 1) {
        await new Promise((resolve) => setTimeout(resolve, casBackoffMs(attempt)));
      }
    }
  }

  // Distinguish genuine write contention from a lagging origin read: the Blob
  // API validates x-if-match against its own metadata ETag from head(), so a
  // mismatch here means get(useCache:false) is still behind the API. Never force
  // a write in that case — it would risk overwriting newer auth state.
  let detail: string | undefined;
  try {
    const metadata = await head(AUTH_BLOB_KEY, privateCredentials());
    if (lastEtag && metadata.etag && metadata.etag !== lastEtag) {
      detail = 'storage read behind current version';
    }
  } catch {
    // Ignore diagnostic lookup failures; still surface the busy error.
  }
  console.error('Manage auth CAS retries exhausted', {
    attempts: AUTH_CAS_MAX_ATTEMPTS,
    originLag: detail === 'storage read behind current version',
  });
  throw new AuthStorageBusyError(detail);
}

export async function readAuthSnapshot(): Promise<AuthFile> {
  const { data } = await readStore();
  pruneExpired(data);
  return data;
}

function pruneExpired(data: AuthFile): void {
  const now = Date.now();
  for (const [key, session] of Object.entries(data.sessions)) {
    if (session.expiresAt <= now) delete data.sessions[key];
  }
  for (const [key, enrollment] of Object.entries(data.enrollments)) {
    if (enrollment.expiresAt <= now) delete data.enrollments[key];
  }
  for (const [key, bucket] of Object.entries(data.rateLimits)) {
    if (bucket.blockedUntil <= now && now - bucket.windowStart > 15 * 60 * 1000) {
      delete data.rateLimits[key];
    }
  }
  for (const [key, usedAt] of Object.entries(data.usedTotpSteps)) {
    if (now - usedAt > 10 * 60 * 1000) delete data.usedTotpSteps[key];
  }
}

export function sessionKey(sessionId: string): string {
  return sha256(sessionId);
}

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
export const RECOVERY_SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const ENROLLMENT_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function consumeRateLimit(
  data: AuthFile,
  key: string,
  maxAttempts = 10,
  windowMs = 15 * 60 * 1000,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = data.rateLimits[key] ?? { count: 0, windowStart: now, blockedUntil: 0 };
  if (bucket.blockedUntil > now) {
    return { allowed: false, retryAfterSec: Math.ceil((bucket.blockedUntil - now) / 1000) };
  }
  if (now - bucket.windowStart >= windowMs) {
    bucket.count = 0;
    bucket.windowStart = now;
  }
  bucket.count += 1;
  if (bucket.count > maxAttempts) {
    bucket.blockedUntil = now + windowMs;
    data.rateLimits[key] = bucket;
    return { allowed: false, retryAfterSec: Math.ceil(windowMs / 1000) };
  }
  data.rateLimits[key] = bucket;
  return { allowed: true, retryAfterSec: 0 };
}

export function clearRateLimit(data: AuthFile, key: string): void {
  delete data.rateLimits[key];
}
