'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ShoppingBag, Check } from 'lucide-react';
import { ARTWORKS, Artwork, ArtworkCategory } from '@/data/artworks';
import { useCart } from '@/components/CartProvider';
import { GalleryImage } from '@/components/GalleryImage';
import { ArtworkModal } from '@/components/ArtworkModal';

type ShopCategory = 'All' | ArtworkCategory;

export function ShopClient() {
  const [category, setCategory] = useState<ShopCategory>('All');
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const { items, addItem, openCart, totalCount, isHydrated } = useCart();

  const availableWorks = useMemo(() => {
    return ARTWORKS.filter(
      (work) =>
        work.forSale && (category === 'All' || work.category === category)
    );
  }, [category]);

  const isInBag = (workId: string) => items.some((entry) => entry.artwork.id === workId);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-12">
      {/* Header */}
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Available Originals &amp; Editions
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
            Collector Shop
          </h1>
          <p className="text-xs uppercase tracking-[0.06em] text-[#B8B8B3] max-w-xl leading-relaxed">
            A curated selection of original works and editions. Availability and pricing are provided on enquiry.
          </p>
        </div>
      </div>

      {/* Filter & Bag Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter shop works by category"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#181816] border border-[#2A2A28]"
        >
          {(['All', 'Painting', 'Works on Paper', 'Editions'] as ShopCategory[]).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                    : 'text-[#9A9A95] hover:text-[#F5F5F3]'
                }`}
              >
                {cat === 'All' ? 'All Available' : cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="shop-sort" className="sr-only">
            Sort artworks
          </label>
          <select
            id="shop-sort"
            defaultValue="catalog"
            className="bg-[#141413] border border-[#2E2E2B] px-3 py-2 text-[11px] uppercase tracking-[0.1em] text-[#F5F5F3] focus:outline-none focus:border-[#F5F5F3]"
          >
            <option value="catalog">Sort: Catalog Order</option>
          </select>

          <button
            type="button"
            onClick={openCart}
            className="inline-flex items-center gap-2 bg-[#F5F5F3] text-[#0F0F0E] px-4 py-2 text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>
              Collector Bag ({isHydrated ? totalCount : 0})
            </span>
          </button>
        </div>
      </div>

      {/* Product Grid */}
      {availableWorks.length === 0 ? (
        <div className="border border-[#2A2A28] bg-[#141413] p-10 md:p-14 text-center space-y-5">
          <p className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
            No works are currently listed for online acquisition.
          </p>
          <p className="text-sm text-[#9A9A95] max-w-md mx-auto leading-relaxed">
            The studio welcomes enquiries about available originals, editions and
            commissions. Please get in touch to discuss a work.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/contact"
              className="inline-flex items-center justify-center px-5 py-2.5 min-h-[40px] bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-white transition-colors"
            >
              Enquire About Available Works
            </Link>
            <Link
              href="/works"
              className="inline-flex items-center justify-center px-5 py-2.5 min-h-[40px] border border-[#383835] text-[#F5F5F3] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#1E1E1C] transition-colors"
            >
              View Selected Works
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-14 items-start">
          {availableWorks.map((work) => {
            const added = isHydrated && isInBag(work.id);
            return (
              <article
                key={work.id}
                className="flex flex-col justify-between border-b border-[#262624] pb-8 space-y-5"
              >
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setSelectedArtwork(work)}
                    className="group block w-full text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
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
                  </button>

                  <div className="space-y-1.5">
                    <p className="text-[10px] tracking-[0.14em] uppercase text-[#8E8E8A] tabular-nums">
                      {work.catalogCode} · {work.category}
                    </p>
                    <h2 className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
                      <button
                        type="button"
                        onClick={() => setSelectedArtwork(work)}
                        className="text-left hover:text-white transition-colors"
                      >
                        {work.title}
                      </button>
                    </h2>
                    {work.medium && (
                      <p className="text-xs text-[#B8B8B3]">{work.medium}</p>
                    )}
                    {(work.dimensions || work.year) && (
                      <p className="text-[11px] text-[#7A7A76] tabular-nums">
                        {[work.dimensions, work.year].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-2xl font-light text-[#F5F5F3] tabular-nums">
                      {work.priceUsd !== null
                        ? `$${work.priceUsd.toLocaleString()}`
                        : 'Enquiry'}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[#7A7A76]">
                      Enquire for availability
                    </p>
                  </div>

                  {added && work.isUniqueOriginal ? (
                    <button
                      type="button"
                      onClick={openCart}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] border border-[#F5F5F3] text-[#F5F5F3] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#F5F5F3] hover:text-[#0F0F0E] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>In Bag · View</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addItem(work)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{added ? 'Add Another' : 'Add to Bag'}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ArtworkModal
        artwork={selectedArtwork}
        artworks={availableWorks}
        onClose={() => setSelectedArtwork(null)}
        onSelect={(work) => setSelectedArtwork(work)}
      />
    </div>
  );
}
