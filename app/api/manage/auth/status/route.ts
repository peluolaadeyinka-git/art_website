import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { CSRF_COOKIE, getAuthStatus, setAuthCookie } from '@/lib/manage-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { status, csrfToken } = await getAuthStatus();
  const response = NextResponse.json(status, { headers: { 'Cache-Control': 'no-store' } });
  const cookieStore = await cookies();
  if (csrfToken && !cookieStore.get(CSRF_COOKIE)?.value) {
    setAuthCookie(response, CSRF_COOKIE, csrfToken, 12 * 60 * 60);
  }
  return response;
}
