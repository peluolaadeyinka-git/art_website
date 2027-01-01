'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { ARTIST_PROFILE } from '@/data/artist';
import type { ShopArtwork } from '@/lib/managed-types';
import type { ShippingProfile } from '@/lib/shipping-types';
import { useCurrency } from '@/components/CurrencyProvider';
import { GalleryImage } from '@/components/GalleryImage';
import { SearchableSelect } from '@/components/manage/SearchableSelect';
import { SHIPPING_COUNTRIES, countryName } from '@/lib/shipping-countries';
import { calculateShippingQuote } from '@/lib/shipping-rates';

export type PurchaseRequestLine = {
  artwork: ShopArtwork;
  quantity: number;
  shippingProfile: ShippingProfile | null;
};

type ProviderOption = { provider: 'paypal' | 'raenest'; label: string; description: string; mode?: 'manual'; automaticAvailable?: boolean };
type Config = {
  mode?: 'manual';
  providers: ProviderOption[];
  currencies: Array<'USD' | 'EUR' | 'GBP'>;
  missingRateCurrencies: Array<'USD' | 'EUR' | 'GBP'>;
  rates: Record<'USD' | 'EUR' | 'GBP', number>;
};

const COUNTRY_OPTIONS = SHIPPING_COUNTRIES.map((c) => ({ value: c.code, label: c.name, sublabel: c.code }));
const CURRENCY_LOCALE: Record<string, string> = { USD: 'en-US', EUR: 'en-IE', GBP: 'en-GB' };

function fmt(amount: number, currency: 'USD' | 'EUR' | 'GBP') {
  return new Intl.NumberFormat(CURRENCY_LOCALE[currency], { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
}

function emptyAddress() {
  return {
    fullName: '',
    email: '',
    phone: '',
    country: 'US',
    addressLine1: '',
    addressLine2: '',
    city: '',
    region: '',
    postalCode: '',
  };
}

export function PurchaseRequestModal({
  items,
  onClose,
  onSuccess,
}: {
  items: PurchaseRequestLine[];
  onClose: () => void;
  /** Called after a successful submission (e.g. to clear cart). */
  onSuccess?: (requestId: string) => void;
}) {
  const { countryCode } = useCurrency();
  const [config, setConfig] = useState<Config | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [provider, setProvider] = useState<'paypal' | 'raenest' | ''>('');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>('USD');
  const [customer, setCustomer] = useState(() => {
    const base = emptyAddress();
    const cc = (countryCode || '').toUpperCase();
    if (cc && SHIPPING_COUNTRIES.some((c) => c.code === cc)) base.country = cc;
    return base;
  });
  const [billingSame, setBillingSame] = useState(true);
  const [billing, setBilling] = useState(() => emptyAddress());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ requestId: string; message: string; totalsNote: string } | null>(null);

  const normalizedItems = useMemo(() => items.map((l) => ({
    artwork: l.artwork,
    quantity: l.artwork.isUniqueOriginal ? 1 : Math.max(1, Math.min(10, Math.floor(l.quantity || 1))),
    shippingProfile: l.shippingProfile,
  })), [items]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/invoice-config', { cache: 'no-store' });
        const data = (await res.json()) as Config & { error?: string };
        if (!res.ok) throw new Error(data.error || 'Unable to load purchase options.');
        if (cancelled) return;
        setConfig(data);
        if (data.providers[0]) setProvider(data.providers[0].provider);
        if (data.currencies.includes('USD')) setCurrency('USD');
        else if (data.currencies[0]) setCurrency(data.currencies[0]);
      } catch (e) {
        if (!cancelled) setConfigError(e instanceof Error ? e.message : 'Unable to load purchase options.');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const lines = useMemo(() => normalizedItems.map((line) => {
    const quote = calculateShippingQuote(line.shippingProfile, customer.country);
    const unitUsd = line.artwork.priceUsd;
    const shippingUsd = quote.status === 'fixed' ? quote.amountUsd : null;
    return { ...line, quote, unitUsd, shippingUsd };
  }), [normalizedItems, customer.country]);

  const rate = config?.rates?.[currency] ?? (currency === 'USD' ? 1 : 0);
  const canConvert = currency === 'USD' || rate > 0;
  const converted = (usd: number | null) => (usd == null || !canConvert ? null : usd * rate);
  const hasMissingProfile = lines.some((l) => !l.shippingProfile);
  const hasUnknown = lines.some((l) => l.unitUsd == null || l.quote.status !== 'fixed' || l.shippingUsd == null);
  const artworkSubtotalUsd = hasUnknown ? null : lines.reduce((s, l) => s + (l.unitUsd ?? 0) * l.quantity, 0);
  const shippingTotalUsd = hasUnknown ? null : lines.reduce((s, l) => s + (l.shippingUsd ?? 0) * l.quantity, 0);
  const totalUsd = artworkSubtotalUsd != null && shippingTotalUsd != null ? artworkSubtotalUsd + shippingTotalUsd : null;

  const updateCustomer = (patch: Partial<typeof customer>) => setCustomer((p) => ({ ...p, ...patch }));
  const updateBilling = (patch: Partial<typeof billing>) => setBilling((p) => ({ ...p, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!config) return;
    if (normalizedItems.length === 0) { setError('No artwork selected.'); return; }
    if (!provider) { setError('Select a payment provider.'); return; }
    if (!config.currencies.includes(currency)) { setError('Selected currency is not available.'); return; }
    const required = [
      ['Full name', customer.fullName],
      ['Email address', customer.email],
      ['Phone number', customer.phone],
      ['Country', customer.country],
      ['Street address', customer.addressLine1],
      ['City', customer.city],
      ['State/province/region', customer.region],
    ] as const;
    for (const [label, value] of required) {
      if (!String(value).trim()) { setError(`${label} is required.`); return; }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) { setError('Enter a valid email address.'); return; }
    if (!/^\+?[0-9\s().-]{7,20}$/.test(customer.phone)) { setError('Enter a valid phone number including country code.'); return; }
    if (!billingSame) {
      for (const [label, value] of [['Billing full name', billing.fullName], ['Billing email', billing.email], ['Billing phone', billing.phone], ['Billing country', billing.country], ['Billing street address', billing.addressLine1], ['Billing city', billing.city], ['Billing state/province/region', billing.region]] as const) {
        if (!String(value).trim()) { setError(`${label} is required.`); return; }
      }
    }

    setBusy(true);
    try {
      const res = await fetch('/api/invoice-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          currency,
          customer,
          billingSameAsShipping: billingSame,
          billingAddress: billingSame ? null : billing,
          note,
          items: normalizedItems.map((l) => ({ artworkId: l.artwork.catalogueId || l.artwork.id, quantity: l.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit invoice request.');
      setResult({ requestId: data.requestId, message: data.message, totalsNote: data.totalsNote || '' });
      onSuccess?.(data.requestId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to submit invoice request.');
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full px-3 py-2 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]';
  const label = 'block text-[11px] uppercase tracking-wider text-[#9A9A95] mb-1';
  const single = normalizedItems.length === 1 ? normalizedItems[0].artwork : null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Purchase artwork">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-[#121211] border border-[#2A2A28] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-5 border-b border-[#2A2A28] bg-[#121211]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">Purchase Request</p>
            <h2 className="text-xl font-light uppercase tracking-wide text-[#F5F5F3] mt-1">{single ? 'Request an Invoice' : 'Checkout — Request an Invoice'}</h2>
            <p className="text-xs text-[#9A9A95] mt-2 max-w-2xl leading-relaxed">This submits a secure purchase request to the studio. The studio reviews the request and manually issues your invoice using your selected provider. No payment is taken now and no invoice is sent automatically.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-[#2E2E2B] text-[#F5F5F3] hover:bg-[#1E1E1C]"><X className="w-5 h-5" /></button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
          <div className="lg:col-span-5 p-6 border-b lg:border-b-0 lg:border-r border-[#2A2A28] space-y-4">
            {single ? (
              <>
                <GalleryImage protectedArtwork src={single.image} alt={single.imageAlt || single.title} title={single.title} className="w-full aspect-[4/5] border border-[#2A2A28] bg-[#181816]" sizes="(max-width: 1024px) 100vw, 40vw" />
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">{single.catalogCode ? `${single.catalogCode} — ` : ''}{single.category}</p>
                  <h3 className="text-lg font-light uppercase tracking-wide text-[#F5F5F3]">{single.title}</h3>
                  <p className="text-sm text-[#B8B8B3]">{ARTIST_PROFILE.artistName}</p>
                </div>
                <dl className="divide-y divide-[#262624] border-t border-b border-[#262624] text-sm">
                  {single.medium && <div className="py-2.5 grid grid-cols-3 gap-3"><dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Medium</dt><dd className="col-span-2 text-[#F5F5F3]">{single.medium}</dd></div>}
                  {single.dimensions && <div className="py-2.5 grid grid-cols-3 gap-3"><dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Dimensions</dt><dd className="col-span-2 text-[#F5F5F3]">{single.dimensions}</dd></div>}
                  {single.year && <div className="py-2.5 grid grid-cols-3 gap-3"><dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Year</dt><dd className="col-span-2 text-[#F5F5F3]">{single.year}</dd></div>}
                  {single.editionInfo && <div className="py-2.5 grid grid-cols-3 gap-3"><dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Edition</dt><dd className="col-span-2 text-[#F5F5F3]">{single.editionInfo}</dd></div>}
                  <div className="py-2.5 grid grid-cols-3 gap-3"><dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Original</dt><dd className="col-span-2 text-[#F5F5F3]">{single.isUniqueOriginal ? 'Unique original work' : 'Edition / multiple'}</dd></div>
                  <div className="py-2.5 grid grid-cols-3 gap-3"><dt className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Availability</dt><dd className="col-span-2 text-[#F5F5F3]">{single.availability}</dd></div>
                </dl>
                {single.description && <p className="text-sm text-[#B8B8B3] leading-relaxed">{single.description}</p>}
              </>
            ) : (
              <>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Order Summary ({lines.reduce((s,l)=>s+l.quantity,0)} item{lines.reduce((s,l)=>s+l.quantity,0)===1?'':'s'})</p>
                <div className="space-y-4">
                  {lines.map((line) => (
                    <div key={line.artwork.id} className="flex gap-3 pb-4 border-b border-[#262624]">
                      <GalleryImage protectedArtwork src={line.artwork.image} alt={line.artwork.imageAlt || line.artwork.title} title={line.artwork.title} className="w-20 h-24 shrink-0 border border-[#2A2A28] bg-[#181816]" sizes="80px" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">{line.artwork.catalogCode ? `${line.artwork.catalogCode} — ` : ''}{line.artwork.category}</p>
                        <p className="text-sm text-[#F5F5F3] uppercase tracking-wide leading-snug">{line.artwork.title}</p>
                        <p className="text-[11px] text-[#9A9A95]">{[line.artwork.medium, line.artwork.dimensions, line.artwork.year].filter(Boolean).join(' · ')}</p>
                        {line.artwork.editionInfo && <p className="text-[11px] text-[#8E8E8A]">{line.artwork.editionInfo}</p>}
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] text-[#9A9A95]">Qty {line.quantity}{line.artwork.isUniqueOriginal ? ' (unique)' : ''}</span>
                          <span className="text-sm text-[#F5F5F3] tabular-nums">{typeof line.unitUsd === 'number' ? fmt(line.unitUsd * line.quantity, 'USD') : 'Price on enquiry'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-7 p-6">
            {result ? (
              <div className="border border-[#2A2A28] bg-[#181816] p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#F5F5F3]"><CheckCircle2 className="w-4 h-4" /><span className="text-[11px] uppercase tracking-[0.14em]">Invoice Request Received</span></div>
                <p className="text-sm text-[#B8B8B3] leading-relaxed">{result.message}</p>
                <p className="text-xs text-[#8E8E8A]">Reference: <span className="text-[#F5F5F3] font-mono">{result.requestId}</span></p>
                {result.totalsNote && <p className="text-xs text-[#8E8E8A] leading-relaxed">{result.totalsNote}</p>}
                <p className="text-xs text-[#8E8E8A] leading-relaxed">Your request is awaiting studio review. The studio will confirm availability, shipping and the final amount, then manually issue your invoice through the selected provider. No payment has been taken and no invoice has been sent automatically.</p>
                <button type="button" onClick={onClose} className="px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] font-medium bg-[#F5F5F3] text-[#0F0F0E]">Close</button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                {configError && <p className="text-xs text-[#FCA5A5] bg-[#450A0A] border border-[#7F1D1D] px-3 py-2">{configError}</p>}
                {error && <p className="text-xs text-[#FCA5A5] bg-[#450A0A] border border-[#7F1D1D] px-3 py-2">{error}</p>}
                {hasMissingProfile && <p className="text-xs text-[#FCA5A5] bg-[#450A0A] border border-[#7F1D1D] px-3 py-2">One or more selected works is missing a valid shipping profile. The studio must assign a shipping profile before this order can be invoiced.</p>}

                <div className="space-y-3">
                  <p className={label}>Payment Option</p>
                  {config?.providers.length ? config.providers.map((p) => (
                    <label key={p.provider} className={`block border px-4 py-3 cursor-pointer ${provider === p.provider ? 'border-[#F5F5F3] bg-[#181816]' : 'border-[#2E2E2B] bg-[#0F0F0E]'}`}>
                      <div className="flex items-start gap-3">
                        <input type="radio" name="provider" value={p.provider} checked={provider === p.provider} onChange={() => setProvider(p.provider)} className="mt-1" />
                        <div>
                          <p className="text-sm text-[#F5F5F3]">{p.label}</p>
                          <p className="text-xs text-[#9A9A95] mt-1 leading-relaxed">{p.description}</p>
                        </div>
                      </div>
                    </label>
                  )) : <p className="text-sm text-[#B8B8B3] border border-[#2A2A28] bg-[#181816] px-4 py-3">Online invoice request is currently unavailable. Please use &ldquo;Enquire About This Artwork&rdquo; and the studio will assist you.</p>}
                </div>

                <div>
                  <label className={label} htmlFor="purchase-currency">Preferred Invoice Currency</label>
                  <select id="purchase-currency" value={currency} onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP')} className={input}>
                    {(config?.currencies ?? ['USD']).map((c) => <option key={c} value={c}>{c === 'USD' ? 'USD — US Dollar' : c === 'EUR' ? 'EUR — Euro' : 'GBP — British Pound'}</option>)}
                  </select>
                  {config?.missingRateCurrencies?.length ? <p className="text-[11px] text-[#8E8E8A] mt-2">Estimated currency conversion for {config.missingRateCurrencies.join(', ')} will be confirmed by the studio before invoicing (no automatic conversion is applied).</p> : null}
                </div>

                <div className="border border-[#2A2A28] bg-[#181816] p-4 space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Estimated Total ({currency})</p>
                  <div className="space-y-1.5">
                    {lines.map((line) => (
                      <div key={line.artwork.id} className="flex justify-between gap-3 text-sm">
                        <span className="text-[#9A9A95] min-w-0 truncate">{line.artwork.title}{line.quantity > 1 ? ` x${line.quantity}` : ''}</span>
                        <span className="text-[#F5F5F3] tabular-nums shrink-0">{typeof line.unitUsd === 'number' && canConvert ? fmt(converted(line.unitUsd * line.quantity)!, currency) : 'To be confirmed'}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-sm border-t border-[#2A2A28] pt-2"><span className="text-[#9A9A95]">Artwork subtotal</span><span className="text-[#F5F5F3] tabular-nums">{artworkSubtotalUsd != null && canConvert ? fmt(converted(artworkSubtotalUsd)!, currency) : 'To be confirmed'}</span></div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm"><span className="text-[#9A9A95]">Shipping ({countryName(customer.country)})</span><span className="text-[#F5F5F3] tabular-nums">{shippingTotalUsd != null && canConvert ? fmt(converted(shippingTotalUsd)!, currency) : hasMissingProfile ? 'Shipping profile required' : 'To be confirmed'}</span></div>
                    {lines.length > 1 && lines.map((line) => (
                      <div key={`ship-${line.artwork.id}`} className="flex justify-between gap-3 text-[11px] text-[#8E8E8A]">
                        <span className="truncate">{line.artwork.title}{line.quantity > 1 ? ` x${line.quantity}` : ''}</span>
                        <span className="shrink-0">{!line.shippingProfile ? 'Profile required' : line.quote.status === 'fixed' && canConvert ? fmt(converted(line.shippingUsd! * line.quantity)!, currency) : line.quote.status === 'custom_quote' ? 'Custom quote' : 'To be confirmed'}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-sm border-t border-[#2A2A28] pt-2"><span className="text-[#9A9A95]">Estimated total</span><span className="text-[#F5F5F3] tabular-nums">{totalUsd != null && canConvert ? fmt(converted(totalUsd)!, currency) : 'Studio will confirm'}</span></div>
                  <p className="text-[11px] text-[#8E8E8A] leading-relaxed">{totalUsd != null && canConvert ? (currency === 'USD' ? 'Estimate based on current USD artwork and shipping rates. The studio confirms the final invoice before issuing it.' : `Estimate converted from USD using a studio-configured rate (1 USD = ${rate} ${currency}). The studio confirms the final converted amount before issuing the invoice.`) : (!canConvert ? `No automatic ${currency} conversion is applied because no studio rate is configured. The studio will confirm the final ${currency} amount before issuing the invoice.` : 'Shipping or final pricing requires studio confirmation before an invoice is issued.')}</p>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Shipping / Contact Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div><label className={label} htmlFor="inv-name">Full Name *</label><input id="inv-name" className={input} value={customer.fullName} onChange={(e) => updateCustomer({ fullName: e.target.value })} required /></div>
                    <div><label className={label} htmlFor="inv-email">Email Address *</label><input id="inv-email" type="email" className={input} value={customer.email} onChange={(e) => updateCustomer({ email: e.target.value })} required /></div>
                    <div><label className={label} htmlFor="inv-phone">Phone (with country code) *</label><input id="inv-phone" className={input} value={customer.phone} onChange={(e) => updateCustomer({ phone: e.target.value })} placeholder="+234..." required /></div>
                    <div><label className={label} htmlFor="inv-country">Country *</label><SearchableSelect id="inv-country" options={COUNTRY_OPTIONS} value={customer.country} onChange={(v) => updateCustomer({ country: v })} placeholder="Select country" /></div>
                    <div className="sm:col-span-2"><label className={label} htmlFor="inv-addr1">House / Building Number and Street Address *</label><input id="inv-addr1" className={input} value={customer.addressLine1} onChange={(e) => updateCustomer({ addressLine1: e.target.value })} required /></div>
                    <div className="sm:col-span-2"><label className={label} htmlFor="inv-addr2">Apartment / Suite / Unit (Optional)</label><input id="inv-addr2" className={input} value={customer.addressLine2} onChange={(e) => updateCustomer({ addressLine2: e.target.value })} /></div>
                    <div><label className={label} htmlFor="inv-city">City *</label><input id="inv-city" className={input} value={customer.city} onChange={(e) => updateCustomer({ city: e.target.value })} required /></div>
                    <div><label className={label} htmlFor="inv-region">State / Province / Region *</label><input id="inv-region" className={input} value={customer.region} onChange={(e) => updateCustomer({ region: e.target.value })} required /></div>
                    <div><label className={label} htmlFor="inv-postal">Postal / ZIP Code (where applicable)</label><input id="inv-postal" className={input} value={customer.postalCode} onChange={(e) => updateCustomer({ postalCode: e.target.value })} /></div>
                  </div>
                  <label className="flex items-start gap-2 text-sm text-[#D0D0CC]"><input type="checkbox" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} className="mt-1" /><span>Billing address is the same as shipping address</span></label>
                </div>

                {!billingSame && (
                  <div className="space-y-3 border-t border-[#2A2A28] pt-4">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Billing Address</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div><label className={label} htmlFor="bill-name">Full Name *</label><input id="bill-name" className={input} value={billing.fullName} onChange={(e) => updateBilling({ fullName: e.target.value })} /></div>
                      <div><label className={label} htmlFor="bill-email">Email Address *</label><input id="bill-email" type="email" className={input} value={billing.email} onChange={(e) => updateBilling({ email: e.target.value })} /></div>
                      <div><label className={label} htmlFor="bill-phone">Phone (with country code) *</label><input id="bill-phone" className={input} value={billing.phone} onChange={(e) => updateBilling({ phone: e.target.value })} /></div>
                      <div><label className={label} htmlFor="bill-country">Country *</label><SearchableSelect id="bill-country" options={COUNTRY_OPTIONS} value={billing.country} onChange={(v) => updateBilling({ country: v })} placeholder="Select country" /></div>
                      <div className="sm:col-span-2"><label className={label} htmlFor="bill-addr1">House / Building Number and Street Address *</label><input id="bill-addr1" className={input} value={billing.addressLine1} onChange={(e) => updateBilling({ addressLine1: e.target.value })} /></div>
                      <div className="sm:col-span-2"><label className={label} htmlFor="bill-addr2">Apartment / Suite / Unit (Optional)</label><input id="bill-addr2" className={input} value={billing.addressLine2} onChange={(e) => updateBilling({ addressLine2: e.target.value })} /></div>
                      <div><label className={label} htmlFor="bill-city">City *</label><input id="bill-city" className={input} value={billing.city} onChange={(e) => updateBilling({ city: e.target.value })} /></div>
                      <div><label className={label} htmlFor="bill-region">State / Province / Region *</label><input id="bill-region" className={input} value={billing.region} onChange={(e) => updateBilling({ region: e.target.value })} /></div>
                      <div><label className={label} htmlFor="bill-postal">Postal / ZIP Code (where applicable)</label><input id="bill-postal" className={input} value={billing.postalCode} onChange={(e) => updateBilling({ postalCode: e.target.value })} /></div>
                    </div>
                  </div>
                )}

                <div>
                  <label className={label} htmlFor="inv-note">Note to Studio (Optional)</label>
                  <textarea id="inv-note" rows={3} className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Any delivery or invoicing notes" />
                </div>

                <button type="submit" disabled={busy || !config || config.providers.length === 0 || hasMissingProfile} className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#F5F5F3] text-[#0F0F0E] px-5 py-3 text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-white transition-colors disabled:opacity-50">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {busy ? 'Submitting Request...' : `Submit Invoice Request${lines.length > 1 ? ` (${lines.length} artworks)` : ''}`}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
