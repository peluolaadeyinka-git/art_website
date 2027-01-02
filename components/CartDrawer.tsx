'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { X, Plus, Minus, Trash2 } from 'lucide-react';
import { useCart } from '@/components/CartProvider';
import { useCurrency } from '@/components/CurrencyProvider';
import { GalleryImage } from '@/components/GalleryImage';
import { SearchableSelect } from '@/components/manage/SearchableSelect';
import { SHIPPING_COUNTRIES, countryName } from '@/lib/shipping-countries';
import { calculateShippingQuote } from '@/lib/shipping-rates';
import type { ShippingQuote } from '@/lib/shipping-rates';
import type { ShippingProfile } from '@/lib/shipping-types';
import { PurchaseRequestModal } from '@/components/PurchaseRequestModal';

interface ShippingLine {
  artworkId: string;
  title: string;
  quantity: number;
  profile: ShippingProfile | null;
  quote: ShippingQuote;
}

const COUNTRY_OPTIONS = SHIPPING_COUNTRIES.map((country) => ({
  value: country.code,
  label: country.name,
  sublabel: country.code,
}));

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    clearCart,
    shopArtworks,
    getShippingProfile,
  } = useCart();
  const { formatAmount, formatUsdAmount, currency, countryCode } = useCurrency();

  const [destinationCountry, setDestinationCountry] = useState(
    () => countryCode && SHIPPING_COUNTRIES.some((c) => c.code === countryCode)
      ? countryCode
      : 'US',
  );
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutCompleted, setCheckoutCompleted] = useState(false);

  useEffect(() => {
    if (countryCode && SHIPPING_COUNTRIES.some((c) => c.code === countryCode)) {
      setDestinationCountry(countryCode);
    }
  }, [countryCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showCheckout) closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeCart, showCheckout]);

  // Close checkout when bag is closed/emptied.
  useEffect(() => {
    if (!isOpen) {
      setShowCheckout(false);
      setCheckoutCompleted(false);
    }
  }, [isOpen]);

  const resolvedItems = useMemo(
    () =>
      items.map(({ artwork, quantity }) => ({
        artwork: shopArtworks.find((entry) => entry.id === artwork.id) ?? artwork,
        quantity,
      })),
    [items, shopArtworks],
  );

  const shippingLines = useMemo<ShippingLine[]>(
    () =>
      resolvedItems.map(({ artwork, quantity }) => {
        const profile = getShippingProfile(artwork);
        return {
          artworkId: artwork.id,
          title: artwork.title,
          quantity,
          profile,
          quote: calculateShippingQuote(profile, destinationCountry),
        };
      }),
    [resolvedItems, getShippingProfile, destinationCountry],
  );

  const hasMissingShippingProfile = resolvedItems.some(
    ({ artwork }) => !getShippingProfile(artwork),
  );
  const hasCustomQuote = shippingLines.some((line) => line.quote.status === 'custom_quote');
  const isNgnDisplay = currency === 'NGN';

  // Shipping display/calc uses the same currency as artwork pricing:
  // - Nigeria (NGN) visitors: NGN shipping amount for NG destinations (studio-entered), else USD base fallback shown as USD only when unavoidable.
  // - International visitors: USD base shipping converted via existing currency-conversion system (formatUsdAmount).
  const shippingLineDisplay = (line: ShippingLine): { text: string; amountForTotal: number | null; currency: 'NGN' | 'DISPLAY_USD' | null } => {
    if (line.quote.status !== 'fixed') return { text: line.quote.status === 'custom_quote' ? 'Custom quote required' : 'Unavailable', amountForTotal: null, currency: null };
    if (isNgnDisplay) {
      if (typeof line.quote.amountNgn === 'number') {
        return { text: formatAmount(line.quote.amountNgn * line.quantity, 'NGN'), amountForTotal: line.quote.amountNgn * line.quantity, currency: 'NGN' };
      }
      // Fallback: no NGN shipping set for this destination; show USD base as USD (do not mislabel/invent NGN).
      if (typeof line.quote.amountUsd === 'number') {
        const usd = line.quote.amountUsd * line.quantity;
        return { text: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(usd) + ' (USD)', amountForTotal: null, currency: 'DISPLAY_USD' };
      }
      return { text: 'Custom quote required', amountForTotal: null, currency: null };
    }
    // International display: USD base converted by existing currency system.
    if (typeof line.quote.amountUsd === 'number') {
      return { text: formatUsdAmount(line.quote.amountUsd * line.quantity), amountForTotal: line.quote.amountUsd * line.quantity, currency: 'DISPLAY_USD' };
    }
    // USD base missing (e.g. NGN-only rate) - cannot safely convert NGN to international currency here.
    return { text: 'To be confirmed', amountForTotal: null, currency: null };
  };

  const shippingDisplays = shippingLines.map(shippingLineDisplay);
  const hasShippingTotalUnknown = shippingDisplays.some((s) => s.amountForTotal === null);
  const shippingTotalNgn = isNgnDisplay && !hasShippingTotalUnknown
    ? shippingDisplays.reduce((sum, s) => sum + (s.amountForTotal ?? 0), 0)
    : null;
  const shippingTotalUsd = !isNgnDisplay && !hasShippingTotalUnknown
    ? shippingDisplays.reduce((sum, s) => sum + (s.amountForTotal ?? 0), 0)
    : null;

  const artworkTotalUsd = resolvedItems.reduce(
    (sum, { artwork, quantity }) => sum + (artwork.priceUsd ?? 0) * quantity,
    0,
  );
  const artworkTotalNgn = resolvedItems.reduce(
    (sum, { artwork, quantity }) =>
      sum +
      (typeof artwork.priceNgn === 'number'
        ? artwork.priceNgn * quantity
        : (artwork.priceUsd ?? 0) * quantity),
    0,
  );
  const artworkSubtotalDisplay =
    currency === 'NGN'
      ? formatAmount(artworkTotalNgn, 'NGN')
      : formatUsdAmount(artworkTotalUsd);
  const shippingTotalDisplay = isNgnDisplay
    ? (shippingTotalNgn !== null ? formatAmount(shippingTotalNgn, 'NGN') : (hasCustomQuote || hasMissingShippingProfile ? 'To be confirmed' : 'To be confirmed'))
    : (shippingTotalUsd !== null ? formatUsdAmount(shippingTotalUsd) : 'To be confirmed');
  const missingLocalPrice = resolvedItems.some(({ artwork }) =>
    currency === 'NGN'
      ? typeof artwork.priceNgn !== 'number' && typeof artwork.priceUsd !== 'number'
      : typeof artwork.priceUsd !== 'number',
  );

  if (!isOpen) return null;

  const checkoutItems = resolvedItems.map(({ artwork, quantity }) => ({
    artwork: (shopArtworks.find((entry) => entry.id === artwork.id) ?? artwork) as any,
    quantity,
    shippingProfile: getShippingProfile(artwork),
  }));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Collector Bag"
    >
      <div
        className="absolute inset-0"
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-[#121211] text-[#F5F5F3] h-full flex flex-col border-l border-[#2A2A28] shadow-2xl">
        <div className="px-6 py-5 border-b border-[#2A2A28] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-light uppercase tracking-[0.14em] text-[#F5F5F3]">
              Collector Bag
            </h2>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[#8E8E8A] mt-0.5">
              Review &amp; checkout
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close collector bag"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#F5F5F3] hover:text-white transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-4">
              <p className="text-xl font-light uppercase tracking-[0.1em] text-[#F5F5F3]">
                Your collector bag is empty.
              </p>
              <p className="text-sm text-[#8E8E8A] max-w-xs mx-auto leading-relaxed">
                Explore original paintings, works on paper and editions in the shop.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="inline-flex items-center justify-center px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] font-medium bg-[#F5F5F3] text-[#0F0F0E] hover:bg-white transition-colors"
              >
                Browse Available Works
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-5">
                {resolvedItems.map(({ artwork, quantity }) => (
                  <div
                    key={artwork.id}
                    className="flex gap-4 pb-5 border-b border-[#262624]"
                  >
                    <GalleryImage
                      protectedArtwork
                      src={artwork.image}
                      alt={artwork.imageAlt}
                      title={artwork.title}
                      className="w-20 h-24 shrink-0 border border-[#2A2A28]"
                      sizes="80px"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <p className="text-[10px] text-[#8E8E8A] tracking-[0.14em] uppercase">
                        {artwork.catalogCode} • {artwork.category}
                      </p>
                      <h3 className="text-sm font-normal uppercase tracking-wide text-[#F5F5F3] leading-snug">
                        {artwork.title}
                      </h3>
                      <p className="text-xs text-[#8E8E8A] truncate">
                        {artwork.editionInfo}
                      </p>
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-sm font-medium text-[#F5F5F3] tabular-nums">
                          {(() => {
                            if (currency === 'NGN' && typeof artwork.priceNgn === 'number') {
                              return formatAmount(artwork.priceNgn * quantity, 'NGN');
                            }
                            if (typeof artwork.priceUsd === 'number') {
                              return formatUsdAmount(artwork.priceUsd * quantity);
                            }
                            return 'Enquiry';
                          })()}
                        </span>

                        <div className="flex items-center gap-2">
                          {!artwork.isUniqueOriginal ? (
                            <div className="inline-flex items-center border border-[#2A2A28] bg-[#181816]">
                              <button
                                type="button"
                                onClick={() => updateQuantity(artwork.id, quantity - 1)}
                                aria-label={`Decrease quantity of ${artwork.title}`}
                                className="w-8 h-8 inline-flex items-center justify-center text-[#F5F5F3] hover:bg-[#242422]"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center text-xs tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(artwork.id, quantity + 1)}
                                aria-label={`Increase quantity of ${artwork.title}`}
                                className="w-8 h-8 inline-flex items-center justify-center text-[#F5F5F3] hover:bg-[#242422]"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] uppercase tracking-wider text-[#8E8E8A]">1 of 1</span>
                          )}

                          <button
                            type="button"
                            onClick={() => removeItem(artwork.id)}
                            aria-label={`Remove ${artwork.title} from bag`}
                            className="p-2 text-[#8E8E8A] hover:text-white transition-colors"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4 pt-2">
                <h3 className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8E8E8A]">
                  Shipping Estimate
                </h3>

                <div className="space-y-1">
                  <label htmlFor="bag-country" className="block text-[11px] uppercase tracking-wider text-[#9A9A95]">
                    Shipping Destination
                  </label>
                  <SearchableSelect
                    id="bag-country"
                    options={COUNTRY_OPTIONS}
                    value={destinationCountry}
                    onChange={setDestinationCountry}
                    placeholder="Search destination country..."
                  />
                </div>

                <div className="pt-3 border-t border-[#262624] space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#9A9A95]">Artwork Subtotal</span>
                    <span className="font-medium text-[#F5F5F3] tabular-nums">
                      {missingLocalPrice ? 'Enquiry' : artworkSubtotalDisplay}
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-[#262624] pt-3">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">
                      Estimated Shipping — {countryName(destinationCountry)}
                    </p>
                    {shippingLines.map((line) => {
                      const sd = shippingLineDisplay(line);
                      return (
                      <div
                        key={line.artworkId}
                        className="flex items-start justify-between gap-3 text-xs"
                      >
                        <span className="text-[#9A9A95] min-w-0">
                          <span className="block truncate">{line.title}</span>
                          <span className="block text-[10px] text-[#7A7A76]">
                            {line.profile?.name ?? 'No shipping profile'}
                            {line.quote.status !== 'unavailable'
                              ? ` · ${line.quote.scope === 'country' ? 'Country rate' : line.quote.scope === 'region' ? 'Regional rate' : 'Rest of World rate'}`
                              : ''}
                          </span>
                        </span>
                        <span className={`text-right shrink-0 tabular-nums ${line.quote.status === 'fixed' ? 'text-[#F5F5F3]' : 'text-[#FDE68A]'}`}>
                          {sd.text}
                        </span>
                      </div>
                    ); })}
                  </div>
                  <div className="flex items-center justify-between text-sm border-t border-[#262624] pt-3">
                    <span className="text-[#9A9A95]">Estimated Total</span>
                    <span className="font-medium text-[#F5F5F3] tabular-nums text-right">
                      {hasMissingShippingProfile
                        ? 'Shipping profile required'
                        : hasCustomQuote
                          ? 'Custom shipping quote required'
                          : missingLocalPrice
                            ? 'Enquiry'
                            : isNgnDisplay
                              ? (shippingTotalNgn !== null ? formatAmount(artworkTotalNgn + shippingTotalNgn, 'NGN') : (hasShippingTotalUnknown ? `${artworkSubtotalDisplay} + shipping to be confirmed` : `${artworkSubtotalDisplay} + ${shippingTotalDisplay}`))
                              : (shippingTotalUsd !== null ? formatUsdAmount(artworkTotalUsd + shippingTotalUsd) : 'To be confirmed')}
                    </span>
                  </div>

                  {isNgnDisplay && !hasCustomQuote && !hasMissingShippingProfile && hasShippingTotalUnknown && (
                    <p className="text-[11px] text-[#7A7A76] leading-relaxed">
                      Some shipping amounts are not set in NGN for this destination. The studio will confirm the final shipping/total before invoicing.
                    </p>
                  )}

                  {hasMissingShippingProfile && (
                    <p className="text-xs text-[#FCA5A5] leading-relaxed">
                      One or more works do not have a valid shipping profile, so checkout cannot be submitted for them yet.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutCompleted(false);
                      setShowCheckout(true);
                    }}
                    disabled={hasMissingShippingProfile || resolvedItems.length === 0}
                    className="w-full min-h-[44px] bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.16em] font-medium py-3 px-4 hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Proceed to Checkout
                  </button>
                  <p className="text-[11px] text-[#8E8E8A] leading-relaxed">
                    Checkout submits a single manual invoice request for all selected artworks. No payment is taken now.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>

      {showCheckout && checkoutItems.length > 0 && (
        <PurchaseRequestModal
          items={checkoutItems}
          onClose={() => {
            setShowCheckout(false);
            if (checkoutCompleted) {
              clearCart();
              closeCart();
              setCheckoutCompleted(false);
            }
          }}
          onSuccess={() => setCheckoutCompleted(true)}
        />
      )}
    </div>
  );
}




