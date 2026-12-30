import { NextResponse } from 'next/server';

/**
 * Stage 1 intentionally has no authentication. Every /manage page request and
 * /api/manage/* route calls this single guard so server-side Google
 * Authenticator session verification can be added in stage 2 without
 * restructuring the management page or API routes.
 *
 * IMPORTANT: /manage is NOT protected or secure at this stage. An obscure URL
 * and noindex metadata are only discoverability deterrents, not access control.
 */
export async function requireManageAccess(): Promise<
  { ok: true } | { ok: false; response: NextResponse }
> {
  return { ok: true };
}
