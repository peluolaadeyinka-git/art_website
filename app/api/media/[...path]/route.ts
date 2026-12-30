import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { getBlobAccess, isBlobConfigured, withBlobAuth } from '@/lib/managed-store';
import { get } from '@vercel/blob';

export const dynamic = 'force-dynamic';

/**
 * Read-only delivery for artwork images stored in a Private Vercel Blob store.
 * Private Blob URLs require a server-side Authorization header, so browsers
 * cannot load them directly; artwork images themselves are public content.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  if (!isBlobConfigured()) {
    return apiError('Blob storage is not configured.', 503);
  }
  const { path } = await context.params;
  const pathname = path.join('/');
  if (!pathname.startsWith('uploads/') || pathname.includes('..')) {
    return apiError('Invalid media path.', 400);
  }
  try {
    const access = await getBlobAccess();
    const result = await withBlobAuth((auth) =>
      get(pathname, { ...auth, access, useCache: false }),
    );
    if (!result || result.statusCode !== 200 || !result.stream) {
      return apiError('Image not found.', 404);
    }
    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        'Content-Type': result.blob.contentType || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Robots-Tag': 'noindex, noimageindex, noarchive',
        'Referrer-Policy': 'no-referrer',
      },
    });
  } catch (error) {
    return handleManageApiError(error);
  }
}
