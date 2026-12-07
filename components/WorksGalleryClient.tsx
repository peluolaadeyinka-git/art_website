'use client';

import React, { useState, useMemo } from 'react';
import { ARTWORKS, Artwork, ArtworkCategory } from '@/data/artworks';
import { GalleryImage } from '@/components/GalleryImage';
import { ArtworkModal } from '@/components/ArtworkModal';
import { ArrowUpRight } from 'lucide-react';

type FilterCategory = 'All' | ArtworkCategory;

const CATEGORIES: FilterCategory[] = ['All', 'Painting', 'Works on Paper', 'Editions'];

export function WorksGalleryClient() {
  const [category, setCategory] = useState<FilterCategory>('All');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  const filteredArtworks = useMemo(() => {
    return ARTWORKS.filter((work) => {
      const matchesCategory = category === 'All' || work.category === category;
      const matchesAvail = !availableOnly || work.forSale;
      return matchesCategory && matchesAvail;
    });
  }, [category, availableOnly]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-12">
      {/* Page Header */}
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Selected Works · Studio Archive
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
            Selected Works
          </h1>
          <p className="text-xs uppercase tracking-[0.06em] text-[#B8B8B3] max-w-xl leading-relaxed">
            A selection of works from the studio of Peluola Akinkunmi Paul. Catalogue details are available on enquiry.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter works by medium"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#181816] border border-[#2A2A28]"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                    : 'text-[#9A9A95] hover:text-[#F5F5F3]'
                }`}
              >
                {cat === 'All' ? 'All Mediums' : cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setAvailableOnly((prev) => !prev)}
            aria-pressed={availableOnly}
            className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium border whitespace-nowrap shrink-0 transition-colors ${
              availableOnly
                ? 'bg-[#F5F5F3] text-[#0F0F0E] border-[#F5F5F3]'
                : 'bg-[#0F0F0E] text-[#B8B8B3] border-[#2E2E2B] hover:border-[#F5F5F3] hover:text-[#F5F5F3]'
            }`}
          >
            {availableOnly ? 'Showing Available Works' : 'Available Only'}
          </button>
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#8E8E8A] tabular-nums whitespace-nowrap">
            {filteredArtworks.length} {filteredArtworks.length === 1 ? 'work' : 'works'}
          </span>
        </div>
      </div>

      {/* Artwork Grid */}
      {filteredArtworks.length === 0 ? (
        <div className="border border-[#2A2A28] bg-[#141413] p-12 text-center space-y-4">
          <p className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
            No artworks match the current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setAvailableOnly(false);
            }}
            className="px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] font-medium bg-[#F5F5F3] text-[#0F0F0E] hover:bg-white"
          >
            Reset Gallery Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-14 items-start">
          {filteredArtworks.map((work) => (
            <article key={work.id} className="group space-y-4">
              <button
                type="button"
                onClick={() => setSelectedArtwork(work)}
                className="relative block w-full text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
              >
                <div
                  className={`w-full border border-[#2A2A28] bg-[#181816] overflow-hidden ${
                    work.aspect === 'portrait' ? 'aspect-[3/4]' : 'aspect-[4/3]'
                  }`}
                >
                  <GalleryImage
                    src={work.image}
                    alt={work.imageAlt}
                    title={work.title}
                    className="w-full h-full"
                    imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    objectPosition={work.objectPosition}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="absolute bottom-2.5 right-2.5 w-7 h-7 bg-[#0F0F0E]/85 border border-[#2E2E2B] text-[#F5F5F3] inline-flex items-center justify-center group-hover:bg-[#F5F5F3] group-hover:text-[#0F0F0E] transition-colors"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </span>
              </button>

              <div className="space-y-1.5">
                <p className="text-[10px] tracking-[0.14em] uppercase text-[#8E8E8A] tabular-nums">
                  {work.catalogCode} · {work.category} · {work.availability}
                </p>
                <h2 className="text-xl font-light uppercase tracking-wide text-[#F5F5F3] group-hover:text-white transition-colors">
                  <button
                    type="button"
                    onClick={() => setSelectedArtwork(work)}
                    className="text-left"
                  >
                    {work.title}
                  </button>
                </h2>
                {work.medium && (
                  <p className="text-xs text-[#B8B8B3] leading-relaxed">{work.medium}</p>
                )}
                {(work.dimensions || work.year) && (
                  <p className="text-[11px] text-[#7A7A76] tabular-nums">
                    {[work.dimensions, work.year].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ArtworkModal
        artwork={selectedArtwork}
        artworks={filteredArtworks}
        onClose={() => setSelectedArtwork(null)}
        onSelect={(work) => setSelectedArtwork(work)}
      />
    </div>
  );
}
