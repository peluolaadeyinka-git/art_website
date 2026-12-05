'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GalleryImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  objectPosition?: string;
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
          {title || 'Demonstration Work'}
        </p>
        <p className="text-[11px] mt-1 text-[#7A7A76]">Image preview unavailable</p>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-[#181816]', className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        style={{ objectPosition }}
        className={cn('object-cover', imgClassName)}
      />
    </div>
  );
}
