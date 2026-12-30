'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { X, Plus, Minus, Trash2, CheckCircle2 } from 'lucide-react';
import { useCart } from '@/components/CartProvider';
import { useCurrency } from '@/components/CurrencyProvider';
import { GalleryImage } from '@/components/GalleryImage';
import { SearchableSelect } from '@/components/manage/SearchableSelect';
import { SHIPPING_COUNTRIES, countryName } from '@/lib/shipping-countries';
import { calculateShippingQuote } from '@/lib/shipping-rates';
import type { ShippingQuote } from '@/lib/shipping-rates';
import type { ShippingProfile } from '@/lib/shipping-types';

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

  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [destinationCountry, setDestinationCountry] = useState(
    () => countryCode && SHIPPING_COUNTRIES.some((c) => c.code === countryCode)
      ? countryCode
      : 'US',
  );
  const [collectorNote, setCollectorNote] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (countryCode && SHIPPING_COUNTRIES.some((c) => c.code === countryCode)) {
      setDestinationCountry(countryCode);
    }
  }, [countryCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeCart]);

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
  const shippingTotalUsd = shippingLines.reduce(
    (sum, line) =>
      sum + (line.quote.status === 'fixed' ? line.quote.amountUsd * line.quantity : 0),
    0,
  );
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
  const shippingTotalDisplay = formatUsdAmount(shippingTotalUsd);
  const missingLocalPrice = resolvedItems.some(({ artwork }) =>
    currency === 'NGN'
      ? typeof artwork.priceNgn !== 'number' && typeof artwork.priceUsd !== 'number'
      : typeof artwork.priceUsd !== 'number',
  );

  if (!isOpen) return null;

  const handleReservationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!buyerName.trim() || !buyerEmail.trim() || !buyerEmail.includes('@')) {
      setFormError('Please provide your name and a valid email address.');
      return;
    }
    if (hasMissingShippingProfile) {
      setFormError('Every artwork in your bag must have a valid shipping profile before requesting an invoice.');
      return;
    }
    const refId = `ACQ-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittedRef(refId);
    clearCart();
  };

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
              Acquisition enquiries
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
          {submittedRef ? (
            <div className="border border-[#2A2A28] bg-[#181816] p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#F5F5F3]">
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span className="text-[11px] font-medium tracking-[0.14em] uppercase">
                  Enquiry Summary
                </span>
              </div>
              <h3 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3]">
                Reference {submittedRef}
              </h3>
              <p className="text-sm text-[#B8B8B3] leading-relaxed">
                Thank you, {buyerName}. Your acquisition enquiry has been prepared. This is a request summary rather than a confirmed order, and no payment has been taken.
              </p>
              <p className="text-xs text-[#8E8E8A] leading-relaxed">
                Please send the details through the studio contact page so the studio can confirm availability, pricing and delivery.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRef(null);
                    closeCart();
                  }}
                  className="px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] font-medium bg-[#F5F5F3] text-[#0F0F0E] hover:bg-white transition-colors"
                >
                  Return to Gallery
                </button>
                <Link
                  href="/contact"
                  onClick={closeCart}
                  className="px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] font-medium border border-[#383835] text-[#F5F5F3] hover:bg-[#1E1E1C] transition-colors"
                >
                  Open Contact
                </Link>
              </div>
            </div>
          ) : items.length === 0 ? (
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
                        {artwork.catalogCode} · {artwork.category}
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

              <form onSubmit={handleReservationSubmit} className="space-y-4 pt-2">
                <h3 className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#8E8E8A]">
                  Collector Acquisition Request
                </h3>

                {formError && (
                  <p className="text-xs text-[#FCA5A5] bg-[#450A0A] border border-[#7F1D1D] px-3 py-2">
                    {formError}
                  </p>
                )}

                <div className="space-y-1">
                  <label htmlFor="bag-name" className="block text-[11px] uppercase tracking-wider text-[#9A9A95]">
                    Full Name
                  </label>
                  <input
                    id="bag-name"
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Collector name"
                    className="w-full px-3 py-2 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="bag-email" className="block text-[11px] uppercase tracking-wider text-[#9A9A95]">
                    Email Address
                  </label>
                  <input
                    id="bag-email"
                    type="email"
                    required
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="collector@example.com"
                    className="w-full px-3 py-2 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="bag-country" className="block text-[11px] uppercase tracking-wider text-[#9A9A95]">
                    Shipping Destination
                  </label>
                  <SearchableSelect
                    id="bag-country"
                    options={COUNTRY_OPTIONS}
                    value={destinationCountry}
                    onChange={setDestinationCountry}
                    placeholder="Search destination country…"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="bag-note" className="block text-[11px] uppercase tracking-wider text-[#9A9A95]">
                    Notes (Optional)
                  </label>
                  <textarea
                    id="bag-note"
                    rows={2}
                    value={collectorNote}
                    onChange={(e) => setCollectorNote(e.target.value)}
                    placeholder="Framing preference or viewing question"
                    className="w-full px-3 py-2 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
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
                      Estimated Shipping · {countryName(destinationCountry)}
                    </p>
                    {shippingLines.map((line) => (
                      <div
                        key={line.artworkId}
                        className="flex items-start justify-between gap-3 text-xs"
                      >
                        <span className="text-[#9A9A95] min-w-0">
                          <span className="block truncate">{line.title}</span>
                          <span className="block text-[10px] text-[#7A7A76]">
                            {line.profile?.name ?? 'No shipping profile'}
                            {line.quote.status !== 'unavailable'
                              ? ` · ${line.quote.scope === 'country'
                                  ? 'Country rate'
                                  : line.quote.scope === 'region'
                                    ? 'Regional rate'
                                    : 'Rest of World rate'}`
                              : ''}
                          </span>
                        </span>
                        <span
                          className={`text-right shrink-0 tabular-nums ${
                            line.quote.status === 'fixed' ? 'text-[#F5F5F3]' : 'text-[#FDE68A]'
                          }`}
                        >
                          {line.quote.status === 'fixed'
                            ? formatUsdAmount(line.quote.amountUsd * line.quantity)
                            : line.quote.status === 'custom_quote'
                              ? 'Custom quote required'
                              : 'Unavailable'}
                        </span>
                      </div>
                    ))}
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
                            : currency === 'NGN'
                              ? `${artworkSubtotalDisplay} + ${shippingTotalDisplay} shipping`
                              : formatUsdAmount(artworkTotalUsd + shippingTotalUsd)}
                    </span>
                  </div>

                  {currency === 'NGN' && !hasCustomQuote && !hasMissingShippingProfile && (
                    <p className="text-[11px] text-[#7A7A76] leading-relaxed">
                      Shipping is quoted in USD and shown separately from the Nigeria local price.
                      Final conversion is confirmed by the studio on the invoice.
                    </p>
                  )}

                  {hasMissingShippingProfile && (
                    <p className="text-xs text-[#FCA5A5] leading-relaxed">
                      One or more works do not have a valid shipping profile, so an acquisition
                      request cannot be submitted for them.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={hasMissingShippingProfile}
                    className="w-full min-h-[44px] bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.16em] font-medium py-3 px-4 hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Generate Acquisition Request
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
