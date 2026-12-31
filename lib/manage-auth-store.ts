import { BlobError, BlobPreconditionFailedError, del, get, head, list, put } from '@vercel/blob';
import { readFile, writeFile } from 'node:fs/promises';
import { AuthConfigError, sha256 } from '@/lib/manage-auth-crypto';

const AUTH_CAS_MAX_ATTEMPTS = 16;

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
 *
 * Overwriting one mutable path (`auth/state.json`) cannot be made reliable:
 * Vercel Blob's CDN caches overwritten downloads for up to 60s even with
 * `useCache: false`, so `get()` can return an ETag permanently behind the Blob
 * API metadata ETag used to validate `x-if-match`, making CAS retries unable to
 * converge. Instead, state is an append-only chain of immutable revision blobs
 * (`auth/rev/<seq>.json`) discovered via `list()`, and CAS is an atomic create
 * (`allowOverwrite: false`) of the next revision. Two writers that both read
 * revision N cannot both create N+1: the loser retries on the winner's state.
 *
 * The original `auth/state.json` is never overwritten or deleted, so existing
 * TOTP and recovery credentials survive verbatim and seed the first revision.
 */
const AUTH_BLOB_KEY = 'auth/state.json';
const REVISION_PREFIX = 'auth/rev/';
const REVISION_PATTERN = /^auth\/rev\/(\d{8})\.json$/;
const LOCAL_FILE = process.env.MANAGE_AUTH_LOCAL_FILE;

function revisionPathname(seq: number): string {
  return `${REVISION_PREFIX}${String(seq).padStart(8, '0')}.json`;
}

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

function parseRevision(pathname: string): number | null {
  const match = REVISION_PATTERN.exec(pathname);
  return match ? Number(match[1]) : null;
}

/**
 * Blob API metadata (list/head/put) is authoritative, whereas downloads of a
 * repeatedly overwritten pathname can lag behind. Auth state therefore lives
 * in an append-only chain of immutable revision blobs discovered via list().
 * CAS is enforced by creating `auth/rev/<next>.json` with allowOverwrite:false:
 * two writers cannot both commit the same revision, and the loser retries on
 * the winner's state instead of overwriting it.
 */
async function findLatestRevision(): Promise<number> {
  let cursor: string | undefined;
  let latest = -1;
  for (let page = 0; page < 5; page += 1) {
    const result = await list({
      prefix: REVISION_PREFIX,
      ...(cursor ? { cursor } : {}),
      ...privateCredentials(),
    });
    for (const blob of result.blobs) {
      const seq = parseRevision(blob.pathname);
      if (seq !== null && seq > latest) latest = seq;
    }
    if (!result.hasMore || !result.cursor) break;
    cursor = result.cursor;
  }
  return latest;
}

async function readBlobText(pathname: string): Promise<string | null> {
  const current = await get(pathname, privateReadOptions());
  if (!current || current.statusCode !== 200 || !current.stream) return null;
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
  return new TextDecoder().decode(bytes);
}

async function readStore(): Promise<{ data: AuthFile; revision: number }> {
  if (isLocalDevStoreEnabled()) {
    try {
      const raw = await readFile(localOptions(), 'utf8');
      return {
        data: normalizeAuthFile(JSON.parse(raw) as Partial<AuthFile>),
        revision: 0,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { data: emptyAuthFile(), revision: 0 };
      }
      throw error;
    }
  }

  const latest = await findLatestRevision();
  // Immutable revision blobs never change, so their content can always be read
  // safely (even from CDN cache) — no stale overwrite can masquerade as current.
  if (latest >= 0) {
    const text = await readBlobText(revisionPathname(latest));
    if (text === null) throw new Error('Unable to read authentication store.');
    return {
      data: normalizeAuthFile(JSON.parse(text) as Partial<AuthFile>),
      revision: latest,
    };
  }

  // First run after deployment: seed from the existing auth/state.json so the
  // current TOTP secret, recovery hash and version are preserved verbatim.
  const text = await readBlobText(AUTH_BLOB_KEY);
  if (text === null) {
    const probe = await head(AUTH_BLOB_KEY, privateCredentials()).catch(() => null);
    if (probe) throw new Error('Unable to read authentication store.');
    return { data: emptyAuthFile(), revision: -1 };
  }
  return {
    data: normalizeAuthFile(JSON.parse(text) as Partial<AuthFile>),
    revision: -1,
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

async function writeStore(data: AuthFile, revision: number): Promise<void> {
  const payload = JSON.stringify(data, null, 2);
  if (isLocalDevStoreEnabled()) {
    await writeFile(localOptions(), payload, { encoding: 'utf8', flag: 'w' });
    return;
  }
  const nextSeq = revision + 1;
  // Atomic create of the next immutable revision — never overwrites any blob.
  await put(revisionPathname(nextSeq), payload, {
    ...privateCredentials(),
    access: 'private' as const,
    allowOverwrite: false,
    contentType: 'application/json; charset=utf-8',
    cacheControlMaxAge: 60,
  });
  await pruneOldRevisions(nextSeq);
}

async function pruneOldRevisions(currentSeq: number): Promise<void> {
  // Bound growth without racing active readers: only prune revisions at least
  // 30 behind the head and older than 24 hours, at most once every 20 writes.
  if (currentSeq < 40 || currentSeq % 20 !== 0) return;
  try {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const { blobs } = await list({ prefix: REVISION_PREFIX, ...privateCredentials() });
    const stale = blobs
      .filter(
        (blob) =>
          blob.uploadedAt.getTime() < cutoff &&
          (parseRevision(blob.pathname) ?? Infinity) <= currentSeq - 30,
      )
      .map((blob) => blob.pathname);
    for (const pathname of stale) {
      await del(pathname, privateCredentials()).catch(() => {});
    }
  } catch {
    // Best-effort cleanup only; never fail an auth mutation because of pruning.
  }
}

/**
 * A concurrent writer that already created the target revision raises either
 * `BlobPreconditionFailedError` (412) or a plain `BlobError: This blob already
 * exists` (400/bad_request) depending on the Blob API response. @vercel/blob
 * 2.x also fails to set `error.name` on these classes, so test the message.
 */
function isRevisionConflict(error: unknown): boolean {
  return (
    error instanceof BlobPreconditionFailedError ||
    (error instanceof Error &&
      (/Precondition failed: ETag mismatch/i.test(error.message) ||
        /already exists/i.test(error.message)))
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
      const { data, revision } = await readStore();
      pruneExpired(data);
      const result = await mutate(data);
      if (result === null) return null;
      await writeStore(data, revision);
      return result;
    });
  }

  // Every CAS attempt re-reads the latest revision from Blob API metadata before
  // applying the mutation, then atomically creates the next revision. Losing
  // writers retry on the winner's state, so no update is ever lost or overwritten.
  let lastRevision = -1;
  for (let attempt = 0; attempt < AUTH_CAS_MAX_ATTEMPTS; attempt += 1) {
    const { data, revision } = await readStore();
    lastRevision = revision;
    pruneExpired(data);
    const result = await mutate(data);
    if (result === null) return null;
    try {
      await writeStore(data, revision);
      return result;
    } catch (error) {
      if (!isRevisionConflict(error)) throw error;
      if (attempt < AUTH_CAS_MAX_ATTEMPTS - 1) {
        await new Promise((resolve) => setTimeout(resolve, casBackoffMs(attempt)));
      }
    }
  }

  // Diagnostic: if the conflicting revision exists in head() but list() never
  // reported it, Blob API listing lagged behind writes. Never force a write.
  let detail: string | undefined;
  try {
    await head(revisionPathname(lastRevision + 1), privateCredentials());
    detail = 'storage read behind current version';
  } catch {
    // Genuine write contention, or the conflicting revision was pruned.
  }
  console.error('Manage auth CAS retries exhausted', {
    attempts: AUTH_CAS_MAX_ATTEMPTS,
    lastRevision,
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
