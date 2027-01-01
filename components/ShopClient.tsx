'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ExternalLink, ShoppingBag, Check, ArrowUpRight } from 'lucide-react';
import { Artwork, ArtworkCategory } from '@/data/artworks';
import type { ShopArtwork } from '@/lib/managed-types';
import type { ShippingProfile } from '@/lib/shipping-types';
import { getArtworkEnquiryHref } from '@/lib/contact';
import { useCart } from '@/components/CartProvider';
import { useCurrency } from '@/components/CurrencyProvider';
import { AvailabilityTag } from '@/components/AvailabilityTag';
import { GalleryImage } from '@/components/GalleryImage';
import { ArtworkModal } from '@/components/ArtworkModal';
import { PurchaseRequestModal } from '@/components/PurchaseRequestModal';

type ShopCategory = 'All' | 'Paintings' | 'Sculptures' | 'Editions';
type ShopFormat = 'All Formats' | string;
type ShopMedium = 'All Mediums' | string;

type ExternalPlatform = {
  name: string;
  description: string;
  href: string;
  logoSrc: string;
  logoAlt: string;
};

const SHOP_CATEGORIES: ShopCategory[] = ['All', 'Paintings', 'Sculptures', 'Editions'];

const CATEGORY_FORMAT_OPTIONS: Partial<Record<ShopCategory, string[]>> = {
  Paintings: ['Canvas', 'Paper'],
  Sculptures: ['Relief', '3D'],
};

const CATEGORY_MEDIUM_OPTIONS: Partial<Record<ShopCategory, string[]>> = {
  Paintings: ['Oil', 'Acrylic', 'Watercolor', 'Tempera'],
  Sculptures: ['Terracotta', 'Glass Fibre', 'Stone Carving'],
};

function getArtworkFormat(work: Artwork): string {
  if (work.category === 'Sculpture') {
    return /relief/i.test(`${work.title} ${work.description} ${work.medium}`)
      ? 'Relief'
      : '3D';
  }
  if (work.category === 'Works on Paper') return 'Paper';
  if (work.category === 'Editions') return 'Edition';
  return 'Canvas';
}

function getArtworkMediumTags(work: Artwork): string[] {
  return work.medium
    .split(/\s*(?:\/|,|&|\band\b)\s*/i)
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function mediumMatches(option: string, tag: string) {
  const a = option.trim().toLowerCase();
  const b = tag.trim().toLowerCase();
  if (a === b) return true;
  if ((a === 'watercolour' || a === 'watercolor') && (b === 'watercolour' || b === 'watercolor')) return true;
  return false;
}

const EXTERNAL_PLATFORMS: ExternalPlatform[] = [
  {
    name: 'Saatchi Art',
    description: 'Explore our collection',
    href: 'https://www.saatchiart.com/account/profile/1874146',
    logoSrc: '/images/platforms/saatchi-art-transparent.png',
    logoAlt: 'Saatchi Art logo',
  },
  {
    name: 'Artfinder',
    description: 'Explore our collection',
    href: 'https://www.artfinder.com/akinkunmi-peluola',
    logoSrc: '/images/platforms/Artfinder.jpg',
    logoAlt: 'Artfinder logo',
  },
  {
    name: 'Artmajeur',
    description: 'Explore our collection',
    href: 'https://www.artmajeur.com/akinkunmi-peluola-9989697',
    logoSrc: '/images/platforms/Artmajeur logo.png',
    logoAlt: 'Artmajeur logo',
  },
  {
    name: 'ArtPal',
    description: 'Explore our collection',
    href: 'https://www.artpal.com/kpeluolaart',
    logoSrc: '/images/platforms/artpal-logo.png',
    logoAlt: 'ArtPal logo',
  },
];

export function ShopClient({ artworks = [] }: { artworks?: ShopArtwork[] }) {
  const [category, setCategory] = useState<ShopCategory>('All');
  const [format, setFormat] = useState<ShopFormat>('All Formats');
  const [medium, setMedium] = useState<ShopMedium>('All Mediums');
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [purchaseItem, setPurchaseItem] = useState<{
    artwork: ShopArtwork;
    shippingProfile: ShippingProfile | null;
  } | null>(null);
  const { items, addItem, openCart, totalCount, isHydrated, getShippingProfile } = useCart();
  const { formatArtworkPrice } = useCurrency();

  const availableWorks = useMemo(() => {
    return artworks.filter((work) => work.published);
  }, [artworks]);

  const matchesCategory = (work: Artwork, selected: ShopCategory) => {
    if (selected === 'All') return true;
    if (selected === 'Paintings') return work.category === 'Painting' || work.category === 'Works on Paper';
    if (selected === 'Sculptures') return work.category === 'Sculpture';
    if (selected === 'Editions') return work.category === 'Editions';
    return work.category === selected;
  };

  const categoryScopedWorks = useMemo(() => {
    return availableWorks.filter((work) => matchesCategory(work, category));
  }, [availableWorks, category]);

  const formatOptions = useMemo(() => {
    if (category === 'All') return [] as string[];
    const configured = CATEGORY_FORMAT_OPTIONS[category];
    if (configured) return configured;
    const seen = new Set<string>();
    const options: string[] = [];
    for (const work of categoryScopedWorks) {
      const value = getArtworkFormat(work);
      if (!seen.has(value)) {
        seen.add(value);
        options.push(value);
      }
    }
    return options;
  }, [category, categoryScopedWorks]);

  const mediumOptions = useMemo(() => {
    if (category === 'All') return [] as string[];
    const configured = CATEGORY_MEDIUM_OPTIONS[category];
    if (configured) return configured;
    const worksForMedium = categoryScopedWorks.filter(
      (work) => format === 'All Formats' || getArtworkFormat(work) === format,
    );
    const seen = new Set<string>();
    const options: string[] = [];
    for (const work of worksForMedium) {
      for (const tag of getArtworkMediumTags(work)) {
        if (!seen.has(tag)) {
          seen.add(tag);
          options.push(tag);
        }
      }
    }
    return options;
  }, [category, categoryScopedWorks, format]);

  const filteredWorks = useMemo(() => {
    return availableWorks.filter((work) => {
      if (!matchesCategory(work, category)) return false;
      if (format !== 'All Formats' && getArtworkFormat(work) !== format) return false;
      if (medium !== 'All Mediums' && !getArtworkMediumTags(work).some((tag) => mediumMatches(medium, tag))) return false;
      return true;
    });
  }, [availableWorks, category, format, medium]);

  const handleCategoryChange = (next: ShopCategory) => {
    setCategory(next);
    setFormat('All Formats');
    setMedium('All Mediums');
  };

  const handleFormatChange = (next: ShopFormat) => {
    setFormat(next);
    setMedium('All Mediums');
  };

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
            A curated selection of original works and editions. Availability and pricing are shown for each work
          </p>
        </div>
      </div>

      {/* Filter & Bag Controls */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div
            role="group"
            aria-label="Filter shop works by category"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#181816] border border-[#2A2A28]"
          >
            {SHOP_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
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

          <div className="flex flex-wrap items-center gap-3 xl:justify-end">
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

        <div className="space-y-3">
          <div
            role="group"
            aria-label="Filter shop works by format"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#141413] border border-[#2A2A28]"
          >
            <button
              type="button"
              onClick={() => handleFormatChange('All Formats')}
              className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                format === 'All Formats'
                  ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                  : 'text-[#9A9A95] hover:text-[#F5F5F3]'
              }`}
            >
              All Formats
            </button>
            {formatOptions.map((option) => {
              const active = format === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleFormatChange(option)}
                  className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                      : 'text-[#9A9A95] hover:text-[#F5F5F3]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter shop works by medium"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#141413] border border-[#2A2A28]"
          >
            <button
              type="button"
              onClick={() => setMedium('All Mediums')}
              className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                medium === 'All Mediums'
                  ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                  : 'text-[#9A9A95] hover:text-[#F5F5F3]'
              }`}
            >
              All Mediums
            </button>
            {mediumOptions.map((option) => {
              const active = medium === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMedium(option)}
                  className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                      : 'text-[#9A9A95] hover:text-[#F5F5F3]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filteredWorks.length === 0 ? (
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
          {filteredWorks.map((work) => {
            const added = isHydrated && isInBag(work.id);
            const hasShippingProfile = Boolean(getShippingProfile(work));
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
                        protectedArtwork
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

                <div className="pt-2 space-y-3">
                  <div>
                    <p className="text-2xl font-light text-[#F5F5F3] tabular-nums">
                      {formatArtworkPrice(work)}
                    </p>
                    <AvailabilityTag status={work.availability} className="mt-1.5" />
                  </div>

                  {work.availability !== 'Sold' && hasShippingProfile ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPurchaseItem({
                            artwork: work,
                            shippingProfile: getShippingProfile(work),
                          })
                        }
                        className="w-full min-h-[42px] inline-flex items-center justify-center px-4 py-2.5 bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-white transition-colors"
                      >
                        Purchase This Artwork
                      </button>

                      {added && work.isUniqueOriginal ? (
                        <button
                          type="button"
                          onClick={openCart}
                          className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-[#F5F5F3] text-[#F5F5F3] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#F5F5F3] hover:text-[#0F0F0E] transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>In Bag · View</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addItem(work)}
                          className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#383835] text-[#F5F5F3] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#1E1E1C] transition-colors"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{added ? 'Add Another' : 'Add to Bag'}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-[40px] inline-flex items-center justify-center px-4 py-2.5 border border-[#2E2E2B] bg-[#1C1C1A] text-[#6A6A65] text-[11px] uppercase tracking-[0.12em] font-medium cursor-not-allowed"
                      >
                        {!hasShippingProfile ? 'Shipping Setup Required' : 'Sold'}
                      </button>
                    </div>
                  )}

                  <Link
                    href={getArtworkEnquiryHref(work)}
                    className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#B8B8B3] hover:text-[#F5F5F3] underline underline-offset-4 decoration-[#3A3A37] hover:decoration-[#8A8A85] transition-colors"
                  >
                    <span>Enquire About This Artwork</span>
                    <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* External Marketplaces */}
      <section
        aria-labelledby="other-platforms-heading"
        className="border-t border-[#2A2A28] pt-12 md:pt-14 space-y-8"
      >
        <div className="space-y-3 max-w-2xl">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
            More Ways to Collect
          </p>
          <h2
            id="other-platforms-heading"
            className="text-2xl md:text-3xl font-light uppercase tracking-wide text-[#F5F5F3]"
          >
            Find Us on Other Platforms
          </h2>
          <p className="text-sm text-[#9A9A95] leading-relaxed">
            Discover Kpeluola Art on selected external art marketplaces where
            works are also presented.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {EXTERNAL_PLATFORMS.map((platform) => (
            <a
              key={platform.name}
              href={platform.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${platform.name} - ${platform.description} (opens in a new tab)`}
              className="group flex flex-col justify-between min-h-[180px] border border-[#2A2A28] bg-[#141413] p-6 md:p-7 transition-colors duration-200 hover:bg-[#181816] hover:border-[#3A3A37] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5F5F3]"
            >
              <div className="space-y-5">
                <div className="h-10 md:h-12 flex items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={platform.logoSrc}
                    alt={platform.logoAlt}
                    className="h-8 md:h-10 w-auto max-w-[180px] object-contain opacity-90 transition-opacity duration-200 group-hover:opacity-100"
                    loading="lazy"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
                    External Marketplace
                  </p>
                  {platform.name === 'Artfinder' ? (
                    <p
                      className="text-[34px] md:text-[40px] leading-none tracking-[-0.01em] text-[#FF1749]"
                      style={{ fontFamily: 'Boing, var(--font-sans-template)' }}
                    >
                      Artfinder
                    </p>
                  ) : platform.name === 'Artmajeur' ? (
                    <div className="h-[34px] md:h-[40px] flex items-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/platforms/Artmajeur.svg"
                        alt="Artmajeur"
                        className="h-full w-auto max-w-[220px] object-contain"
                        loading="lazy"
                      />
                    </div>
                  ) : platform.name === 'ArtPal' ? (
                    <div className="h-[34px] md:h-[40px] flex items-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/platforms/artpal-wordmark.svg"
                        alt="ArtPal"
                        className="h-full w-auto max-w-[180px] object-contain"
                        loading="lazy"
                      />
                    </div>
                  ) : platform.name === 'Saatchi Art' ? (
                    <p className="leading-none text-[#F5F5F3] whitespace-nowrap">
                      <span
                        className="text-[22px] md:text-[28px] font-semibold tracking-[0.04em] uppercase"
                        style={{ fontFamily: 'var(--font-sans-template)' }}
                      >
                        SAATCHI
                      </span>{' '}
                      <span
                        className="text-[22px] md:text-[28px] font-normal tracking-[0.01em] uppercase"
                        style={{ fontFamily: 'Georgia, "Times New Roman", "Times", serif' }}
                      >
                        ART
                      </span>
                    </p>
                  ) : (
                    <h3 className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
                      {platform.name}
                    </h3>
                  )}
                  <p className="text-sm text-[#9A9A95] leading-relaxed">
                    {platform.description}
                  </p>
                </div>
              </div>

              <div className="pt-6 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] font-medium text-[#F5F5F3]">
                <span>Visit Profile</span>
                <ExternalLink
                  className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </div>
            </a>
          ))}
        </div>

        <p className="text-[11px] text-[#7A7A76] leading-relaxed max-w-2xl">
          Platform availability may vary. For direct studio enquiries,{' '}
          <Link
            href="/contact"
            className="text-[#B8B8B3] underline underline-offset-4 decoration-[#3A3A37] hover:text-[#F5F5F3] hover:decoration-[#F5F5F3] transition-colors"
          >
            contact the studio
          </Link>
          .
        </p>
      </section>

      <ArtworkModal
        artwork={selectedArtwork}
        artworks={filteredWorks}
        onClose={() => setSelectedArtwork(null)}
        onSelect={(work) => setSelectedArtwork(work)}
      />

      {purchaseItem && (
        <PurchaseRequestModal
          items={[{ artwork: purchaseItem.artwork, quantity: 1, shippingProfile: purchaseItem.shippingProfile }]}
          onClose={() => setPurchaseItem(null)}
        />
      )}
    </div>
  );
}
