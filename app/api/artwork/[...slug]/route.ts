import { NextResponse } from 'next/server';
import { Readable } from 'node:stream';
import path from 'node:path';
import { access } from 'node:fs/promises';
import sharp from 'sharp';
import { ARTWORK_MASTER_PATHS } from '@/lib/artwork-master-manifest';

export const runtime = 'nodejs';

const MASTER_ROOT = path.join(process.cwd(), 'private', 'artwork-masters');
const MASTER_SET = new Set<string>(ARTWORK_MASTER_PATHS);

// Responsive display widths. Original masters are never served directly;
// the largest derivative is 2048px for crisp detail inspection/zoom.
const DISPLAY_WIDTHS = [32, 64, 96, 128, 256, 384, 480, 640, 828, 1080, 1200, 1600, 2048];
const MAX_DISPLAY_WIDTH = 2048;
const DISPLAY_QUALITIES = [88, 90, 92];

function nearestAllowed(value: number, allowed: readonly number[]): number {
  return allowed.reduce((best, candidate) =>
    Math.abs(candidate - value) < Math.abs(best - value) ? candidate : best
  );
}

function resolveWidth(raw: string | null): number {
  const requested = Number(raw);
  if (!Number.isFinite(requested) || requested <= 0) return 1600;
  const clamped = Math.min(Math.max(Math.round(requested), DISPLAY_WIDTHS[0]), MAX_DISPLAY_WIDTH);
  return nearestAllowed(clamped, DISPLAY_WIDTHS);
}

function resolveQuality(raw: string | null): number {
  const requested = Number(raw);
  if (!Number.isFinite(requested) || requested <= 0) return 90;
  const clamped = Math.min(Math.max(Math.round(requested), DISPLAY_QUALITIES[0]), 92);
  return nearestAllowed(clamped, DISPLAY_QUALITIES);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string[] }> }
) {
  let slug: string[];
  try {
    const params = await context.params;
    slug = params.slug.map((segment) => decodeURIComponent(segment));
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }

  const relativePath = slug.join('/');
  if (!MASTER_SET.has(relativePath)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const filePath = path.resolve(MASTER_ROOT, relativePath);
  if (!filePath.startsWith(MASTER_ROOT + path.sep)) {
    return new NextResponse('Not found', { status: 404 });
  }

  try {
    await access(filePath);
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const width = resolveWidth(searchParams.get('w'));
  const quality = resolveQuality(searchParams.get('q'));
  const accept = request.headers.get('accept') || '';
  const useWebp = accept.includes('image/webp');

  try {
    // Re-encode every request from the private master so no original file bytes
    // are ever exposed. Lanczos3 + high quality preserves brushwork and texture.
    const resized = sharp(filePath, { failOn: 'error' })
      .rotate()
      .resize({ width, withoutEnlargement: true, kernel: sharp.kernel.lanczos3 });

    const output = useWebp
      ? resized.webp({ quality, effort: 4 })
      : resized.jpeg({ quality, mozjpeg: true });

    const stream = Readable.toWeb(output) as unknown as ReadableStream;

    return new NextResponse(stream, {
      status: 200,
      headers: {
        'Content-Type': useWebp ? 'image/webp' : 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
        'X-Robots-Tag': 'noindex, noimageindex, noarchive',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        Vary: 'Accept',
      },
    });
  } catch (error) {
    console.error('Artwork display image generation failed:', error);
    return new NextResponse('Image unavailable', { status: 500 });
  }
}
