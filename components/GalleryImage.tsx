'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { displayImageSrc } from '@/lib/artwork-master-manifest';

interface GalleryImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  objectPosition?: string;
  protectedArtwork?: boolean;
}

export function GalleryImage({
  src,
  alt,
  title,
  className,
  imgClassName,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  priority = false,
  objectPosition = 'center center',
  protectedArtwork = true,
}: GalleryImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center bg-[#181816] text-[#8E8E8A] border border-[#2A2A28] p-6 text-center',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 mb-2 opacity-60 text-[#F5F5F3]" strokeWidth={1.5} />
        <p className="text-sm uppercase tracking-wider text-[#F5F5F3] leading-snug">
          {title || 'Artwork'}
        </p>
        <p className="text-[11px] mt-1 text-[#7A7A76]">Image preview unavailable</p>
      </div>
    );
  }

  return (
    <div
      className={cn('relative overflow-hidden bg-[#181816]', protectedArtwork && 'select-none', className)}
      onContextMenu={protectedArtwork ? (e) => e.preventDefault() : undefined}
      onDragStart={protectedArtwork ? (e) => e.preventDefault() : undefined}
    >
      <Image
        src={displayImageSrc(src)}
        alt={alt}
        fill
        priority={priority}
        quality={protectedArtwork ? 90 : undefined}
        sizes={sizes}
        referrerPolicy="no-referrer"
        draggable={false}
        onContextMenu={protectedArtwork ? (e) => e.preventDefault() : undefined}
        onDragStart={protectedArtwork ? (e) => e.preventDefault() : undefined}
        className={cn('object-cover', protectedArtwork && 'artwork-image-protected', imgClassName)}
        style={{ objectPosition }}
        onError={() => setHasError(true)}
      />
    </div>
  );
}
