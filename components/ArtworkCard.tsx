'use client';

import React, { useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Artwork, getArtworkImages } from '@/data/artworks';
import { GalleryImage } from '@/components/GalleryImage';

interface ArtworkCardProps {
  artwork: Artwork;
  onOpen: (artwork: Artwork) => void;
}

export function ArtworkCard({ artwork, onOpen }: ArtworkCardProps) {
  const images = getArtworkImages(artwork);
  const [activeIndex, setActiveIndex] = useState(0);

  const imageCount = images.length;
  const safeIndex = imageCount > 0 ? activeIndex % imageCount : 0;
  const activeImage = images[safeIndex] ?? artwork.image;
  const hasCarousel = imageCount > 1;

  const step = (direction: number) => {
    if (!hasCarousel) return;
    setActiveIndex((current) => (current + direction + imageCount) % imageCount);
  };

  return (
    <article className="group space-y-4">
      <div
        className={`relative w-full border border-[#2A2A28] bg-[#181816] overflow-hidden ${
          artwork.aspect === 'portrait' ? 'aspect-[3/4]' : 'aspect-[4/3]'
        }`}
      >
        <button
          type="button"
          onClick={() => onOpen(artwork)}
          aria-label={`View ${artwork.title}`}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
        >
          <GalleryImage
            protectedArtwork
            key={activeImage}
            src={activeImage}
            alt={artwork.imageAlt}
            title={artwork.title}
            className="w-full h-full"
            imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            objectPosition={artwork.objectPosition}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        </button>

        {hasCarousel && (
          <>
            <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 border border-[#2E2E2B] bg-[#0F0F0E]/90 px-2 py-1 text-[10px] uppercase tracking-[0.12em] tabular-nums text-[#F5F5F3]">
              {String(safeIndex + 1).padStart(2, '0')} /{' '}
              {String(imageCount).padStart(2, '0')}
            </div>

            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={`Previous image of ${artwork.title}`}
              className="absolute left-2.5 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[#2E2E2B] bg-[#0F0F0E]/90 text-[#F5F5F3] transition-colors hover:bg-[#F5F5F3] hover:text-[#0F0F0E]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={`Next image of ${artwork.title}`}
              className="absolute right-2.5 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[#2E2E2B] bg-[#0F0F0E]/90 text-[#F5F5F3] transition-colors hover:bg-[#F5F5F3] hover:text-[#0F0F0E]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </>
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center border border-[#2E2E2B] bg-[#0F0F0E]/85 text-[#F5F5F3] transition-colors group-hover:bg-[#F5F5F3] group-hover:text-[#0F0F0E]"
        >
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </span>

        {hasCarousel && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex gap-1 bg-gradient-to-t from-[#0F0F0E] via-[#0F0F0E]/70 to-transparent px-3 pb-3 pr-12 pt-10"
          >
            {images.map((image, index) => (
              <span
                key={`${image}-${index}`}
                className={`h-px flex-1 transition-colors duration-300 ${
                  index === safeIndex ? 'bg-[#F5F5F3]' : 'bg-[#4A4A46]'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] tracking-[0.14em] uppercase text-[#8E8E8A] tabular-nums">
          {artwork.catalogCode} · {artwork.category} · {artwork.availability}
        </p>
        <h2 className="text-xl font-light uppercase tracking-wide text-[#F5F5F3] group-hover:text-white transition-colors">
          <button
            type="button"
            onClick={() => onOpen(artwork)}
            className="text-left"
          >
            {artwork.title}
          </button>
        </h2>
        {artwork.medium && (
          <p className="text-xs text-[#B8B8B3] leading-relaxed">{artwork.medium}</p>
        )}
        {(artwork.dimensions || artwork.year) && (
          <p className="text-[11px] text-[#7A7A76] tabular-nums">
            {[artwork.dimensions, artwork.year].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>
    </article>
  );
}
