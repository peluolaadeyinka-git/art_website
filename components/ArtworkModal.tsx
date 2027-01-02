'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, ShoppingBag } from 'lucide-react';
import { Artwork, getArtworkImages } from '@/data/artworks';
import { calculateShippingQuote } from '@/lib/shipping-rates';
import { countryName } from '@/lib/shipping-countries';
import { getArtworkEnquiryHref } from '@/lib/contact';
import { AvailabilityTag } from '@/components/AvailabilityTag';
import { GalleryImage } from '@/components/GalleryImage';
import { useCart } from '@/components/CartProvider';
import { useCurrency } from '@/components/CurrencyProvider';
import { PurchaseRequestModal } from '@/components/PurchaseRequestModal';

interface ArtworkModalProps {
  artwork: Artwork | null;
  artworks: Artwork[];
  onClose: () => void;
  onSelect: (artwork: Artwork) => void;
}

export function ArtworkModal({ artwork, artworks, onClose, onSelect }: ArtworkModalProps) {
  const [imageIndex, setImageIndex] = useState(0);
  const [zoomedId, setZoomedId] = useState<string | null>(null);
  const [showPurchase, setShowPurchase] = useState(false);
  const { addItem, getShippingProfile, getShopArtwork } = useCart();
  const { formatArtworkPrice, formatUsdAmount, formatAmount, isNigeria, countryCode } = useCurrency();
  const shopArtwork = artwork ? getShopArtwork(artwork.id) : null;
  const shippingProfile = shopArtwork ? getShippingProfile(shopArtwork) : null;
  const zoomed = Boolean(artwork && zoomedId === artwork.id);
  const images = artwork ? getArtworkImages(artwork) : [];
  const imageCount = images.length;
  const canPurchase = Boolean(
    shopArtwork?.published &&
      shopArtwork.priceUsd !== null &&
      shopArtwork.availability !== 'Sold' &&
      shippingProfile,
  );
  const toggleZoom = () => {
    if (!artwork) return;
    setZoomedId((prev) => (prev === artwork.id ? null : artwork.id));
  };

  useEffect(() => {
    setImageIndex(0);
    setZoomedId(null);
    setShowPurchase(false);
  }, [artwork?.id]);

  useEffect(() => {
    if (!artwork) return;
    const currentIndex = artworks.findIndex((a) => a.id === artwork.id);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        if (imageCount > 1) {
          setImageIndex((current) => (current + 1) % imageCount);
        } else if (artworks.length > 1) {
          const next = artworks[(currentIndex + 1) % artworks.length];
          if (next) onSelect(next);
        }
      }
      if (e.key === 'ArrowLeft') {
        if (imageCount > 1) {
          setImageIndex((current) => (current - 1 + imageCount) % imageCount);
        } else if (artworks.length > 1) {
          const prev = artworks[(currentIndex - 1 + artworks.length) % artworks.length];
          if (prev) onSelect(prev);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [artwork, artworks, imageCount, onClose, onSelect]);

  if (!artwork) return null;

  const currentIndex = artworks.findIndex((a) => a.id === artwork.id);
  const safeImageIndex = imageCount > 0 ? imageIndex % imageCount : 0;
  const activeImage = images[safeImageIndex] ?? artwork.image;
  const shippingQuote = calculateShippingQuote(shippingProfile, countryCode);

  const showPrevImage = () => {
    if (imageCount < 2) return;
    setZoomedId(null);
    setImageIndex((current) => (current - 1 + imageCount) % imageCount);
  };

  const showNextImage = () => {
    if (imageCount < 2) return;
    setZoomedId(null);
    setImageIndex((current) => (current + 1) % imageCount);
  };

  const handlePrev = () => {
    setImageIndex(0);
    const prev = artworks[(currentIndex - 1 + artworks.length) % artworks.length];
    if (prev) onSelect(prev);
  };

  const handleNext = () => {
    setImageIndex(0);
    const next = artworks[(currentIndex + 1) % artworks.length];
    if (next) onSelect(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={artwork.title}
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] bg-[#121211] border border-[#2A2A28] grid grid-cols-1 lg:grid-cols-12 overflow-hidden shadow-2xl">
        {/* Top Controls */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close artwork viewer"
          className="absolute top-3 right-3 z-20 min-h-[44px] min-w-[44px] inline-flex items-center justify-center bg-[#0F0F0E] text-[#F5F5F3] border border-[#2E2E2B] hover:bg-[#F5F5F3] hover:text-[#0F0F0E] transition-colors"
        >
          <X className="w-5 h-5" strokeWidth={1.5} />
        </button>

        {/* Left: High-Resolution Viewing Frame */}
        <div className="lg:col-span-7 bg-[#181816] relative flex items-center justify-center min-h-[320px] md:min-h-[460px] lg:min-h-[600px] overflow-hidden p-6 md:p-10">
          <div
            onClick={toggleZoom}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleZoom();
              }
            }}
            aria-label={zoomed ? 'Zoom out artwork view' : 'Zoom in artwork view'}
            className={`relative w-full h-full min-h-[280px] md:min-h-[420px] cursor-zoom-in transition-transform duration-300 ease-out ${
              zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
            }`}
          >
            <GalleryImage
              protectedArtwork
              key={activeImage}
              src={activeImage}
              alt={
                imageCount > 1
                  ? `${artwork.imageAlt} â€” image ${safeImageIndex + 1} of ${imageCount}`
                  : artwork.imageAlt
              }
              title={artwork.title}
              className="w-full h-full min-h-[280px] md:min-h-[420px] bg-transparent"
              imgClassName="object-contain"
              sizes="(max-width: 1024px) 100vw, 60vw"
              objectPosition={artwork.objectPosition}
            />
          </div>

          {imageCount > 1 && (
            <>
              <button
                type="button"
                onClick={showPrevImage}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 z-10 min-h-[44px] min-w-[44px] -translate-y-1/2 inline-flex items-center justify-center border border-[#2E2E2B] bg-[#0F0F0E]/90 text-[#F5F5F3] transition-colors hover:bg-[#F5F5F3] hover:text-[#0F0F0E]"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={showNextImage}
                aria-label="Next image"
                className="absolute right-3 top-1/2 z-10 min-h-[44px] min-w-[44px] -translate-y-1/2 inline-flex items-center justify-center border border-[#2E2E2B] bg-[#0F0F0E]/90 text-[#F5F5F3] transition-colors hover:bg-[#F5F5F3] hover:text-[#0F0F0E]"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
              </button>
              <div className="absolute left-3 top-3 z-10 inline-flex items-center gap-2 border border-[#2E2E2B] bg-[#0F0F0E]/90 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] text-[#F5F5F3] tabular-nums">
                <span>Image</span>
                <span>
                  {safeImageIndex + 1} / {imageCount}
                </span>
              </div>
            </>
          )}

          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1 bg-[#0F0F0E]/95 border border-[#2E2E2B] p-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous artwork"
                className="w-9 h-9 inline-flex items-center justify-center text-[#F5F5F3] hover:bg-[#222220]"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="px-2 text-xs text-[#8E8E8A] tabular-nums">
                Work {currentIndex + 1} / {artworks.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next artwork"
                className="w-9 h-9 inline-flex items-center justify-center text-[#F5F5F3] hover:bg-[#222220]"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="button"
              onClick={toggleZoom}
              className="pointer-events-auto inline-flex items-center gap-1.5 bg-[#0F0F0E]/95 border border-[#2E2E2B] px-3 py-2 text-xs text-[#F5F5F3] hover:bg-[#222220]"
            >
              {zoomed ? (
                <>
                  <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Reset Zoom</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Inspect Detail</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Museum Accession Metadata & Acquisition */}
        <div className="lg:col-span-5 p-6 md:p-8 lg:p-10 overflow-y-auto max-h-[45vh] lg:max-h-[92vh] flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="space-y-2 pr-10">
              <p className="text-[10px] tracking-[0.16em] uppercase text-[#8E8E8A] tabular-nums">
                {artwork.catalogCode} Â· {artwork.category}
              </p>
              <h2 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3] leading-tight">
                {artwork.title}
              </h2>
            </div>

            <p className="text-sm text-[#B8B8B3] leading-relaxed">
              {artwork.description}
            </p>

            <dl className="divide-y divide-[#262624] border-t border-b border-[#262624] text-sm">
              {artwork.medium && (
                <div className="py-3 grid grid-cols-3 gap-4">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Medium</dt>
                  <dd className="col-span-2 text-[#F5F5F3]">{artwork.medium}</dd>
                </div>
              )}
              {artwork.dimensions && (
                <div className="py-3 grid grid-cols-3 gap-4">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Dimensions</dt>
                  <dd className="col-span-2 text-[#F5F5F3] tabular-nums">{artwork.dimensions}</dd>
                </div>
              )}
              {artwork.year && (
                <div className="py-3 grid grid-cols-3 gap-4">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Year</dt>
                  <dd className="col-span-2 text-[#F5F5F3] tabular-nums">{artwork.year}</dd>
                </div>
              )}
              {artwork.editionInfo && (
                <div className="py-3 grid grid-cols-3 gap-4">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Edition</dt>
                  <dd className="col-span-2 text-[#F5F5F3]">{artwork.editionInfo}</dd>
                </div>
              )}
              {isNigeria && artwork.framingNote && (
                <div className="py-3 grid grid-cols-3 gap-4">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Framing</dt>
                  <dd className="col-span-2 text-[#B8B8B3]">{artwork.framingNote}</dd>
                </div>
              )}
              {!isNigeria && artwork.shippingNote && (
                <div className="py-3 grid grid-cols-3 gap-4">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Delivery</dt>
                  <dd className="col-span-2 text-[#B8B8B3]">{artwork.shippingNote}</dd>
                </div>
              )}
              {shopArtwork && (
                <div className="py-3 grid grid-cols-3 gap-4">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">
                    Shipping
                  </dt>
                  <dd className="col-span-2 text-[#B8B8B3] space-y-1">
                    <p className="tabular-nums">
                      {shippingQuote.status === 'fixed'
                        ? `${(isNigeria && typeof shippingQuote.amountNgn === 'number') ? formatAmount(shippingQuote.amountNgn, 'NGN') : (typeof shippingQuote.amountUsd === 'number' ? formatUsdAmount(shippingQuote.amountUsd) : 'To be confirmed')} to ${countryName(countryCode)}`
                        : shippingQuote.status === 'custom_quote'
                          ? 'Custom shipping quotation required'
                          : 'Shipping profile not configured'}
                    </p>
                    {shippingQuote.status !== 'unavailable' && (
                      <p className="text-[11px] text-[#7A7A76]">
                        {shippingProfile?.name} Â· {shippingQuote.scope === 'country'
                          ? 'Country rate'
                          : shippingQuote.scope === 'region'
                            ? 'Regional rate'
                            : 'Rest of World rate'}
                      </p>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-baseline justify-between">
              {artwork.availability === 'Available' || artwork.availability === 'Sold' ? (
                <AvailabilityTag status={artwork.availability} />
              ) : (
                <span className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
                  {artwork.availability}
                </span>
              )}
              <div className="text-right">
                <p className="text-2xl font-light text-[#F5F5F3] tabular-nums">
                  {formatArtworkPrice(artwork)}
                </p>
                <p className="text-[11px] text-[#8E8E8A]">{artwork.priceDisplayNote}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {canPurchase && (
                <button
                  type="button"
                  onClick={() => setShowPurchase(true)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#F5F5F3] text-[#0F0F0E] px-5 py-3 text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-white transition-colors"
                >
                  <span>Purchase This Artwork</span>
                </button>
              )}
              <Link
                href={getArtworkEnquiryHref(artwork)}
                onClick={onClose}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center border border-[#383835] text-[#F5F5F3] px-5 py-3 text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-[#1E1E1C] transition-colors"
              >
                Enquire About This Artwork
              </Link>
            </div>
            {canPurchase && (
              <button
                type="button"
                onClick={() => {
                  addItem(artwork);
                  onClose();
                }}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 text-[#B8B8B3] px-4 py-2 text-[10px] uppercase tracking-[0.14em] hover:text-[#F5F5F3] transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Add to Bag</span>
              </button>
            )}
          </div>
        </div>
      </div>
      {showPurchase && shopArtwork && (
        <PurchaseRequestModal
          items={[{ artwork: shopArtwork, quantity: 1, shippingProfile }]}
          onClose={() => setShowPurchase(false)}
        />
      )}
    </div>
  );
}

