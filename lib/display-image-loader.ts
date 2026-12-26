'use client';

import { displayImageSrc } from './artwork-master-manifest';

/**
 * Responsive image loader:
 * - Artwork masters are served as high-quality, width-specific derivatives from
 *   /api/artwork (original full-resolution files stay outside public/).
 * - Site UI, studio and journal images continue through Next's image optimizer.
 */
export default function displayImageLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  const mapped = displayImageSrc(src);

  if (mapped.startsWith('/api/artwork/')) {
    return `${mapped}?w=${width}&q=${quality || 90}`;
  }

  return `/_next/image?url=${encodeURIComponent(mapped)}&w=${width}&q=${quality || 75}`;
}
