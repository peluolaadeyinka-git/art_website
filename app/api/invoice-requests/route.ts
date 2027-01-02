import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { ARTIST_PROFILE } from '@/data/artist';
import { getEnabledInvoiceProviders, getInvoiceCurrencyRates } from '@/lib/invoice';
import { sendInvoiceRequestConfirmation } from '@/lib/invoice-email';
import { createInvoiceRequestRecord, getManagedState, updateInvoiceRequestTelegramOutcome } from '@/lib/managed-store';
import { getManageDashboardUrl, sendTelegramNotification } from '@/lib/telegram';
import { calculateShippingQuote, getArtworkShippingProfile } from '@/lib/shipping-rates';
import type { InvoiceCurrency, InvoiceProvider, InvoiceRequestAddress, InvoiceRequestItemSnapshot } from '@/lib/managed-types';

export const dynamic = 'force-dynamic';

type Body = {
  provider?: InvoiceProvider;
  currency?: InvoiceCurrency;
  customer?: Partial<InvoiceRequestAddress>;
  billingSameAsShipping?: boolean;
  billingAddress?: Partial<InvoiceRequestAddress> | null;
  note?: string;
  items?: Array<{ artworkId?: string; quantity?: number }>;
};

function clean(value: unknown, max = 200): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function requireField(label: string, value: string): string {
  if (!value) throw new Error(`${label} is required.`);
  return value;
}

function parseAddress(raw: Partial<InvoiceRequestAddress> | null | undefined, label: string): InvoiceRequestAddress {
  const address = {
    fullName: requireField(`${label} full name`, clean(raw?.fullName, 120)),
    email: requireField(`${label} email`, clean(raw?.email, 200)).toLowerCase(),
    phone: requireField(`${label} phone (with country code)`, clean(raw?.phone, 60)),
    country: requireField(`${label} country`, clean(raw?.country, 120)),
    addressLine1: requireField(`${label} house/building number and street address`, clean(raw?.addressLine1, 200)),
    addressLine2: clean(raw?.addressLine2, 200),
    city: requireField(`${label} city`, clean(raw?.city, 120)),
    region: requireField(`${label} state/province/region`, clean(raw?.region, 120)),
    postalCode: clean(raw?.postalCode, 40),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) {
    throw new Error(`${label} email must be valid.`);
  }
  if (!/^\+?[0-9\s().-]{7,20}$/.test(address.phone)) {
    throw new Error(`${label} phone must include a valid country code.`);
  }
  return address;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const providers = getEnabledInvoiceProviders().filter((p) => p.enabled);
    const provider = providers.find((p) => p.provider === body.provider)?.provider;
    if (!provider) {
      return apiError('Selected payment provider is not available. Please choose an available option.', 400);
    }

    const { rates, missing } = getInvoiceCurrencyRates();
    const currency = body.currency;
    if (currency !== 'USD' && currency !== 'EUR' && currency !== 'GBP') {
      return apiError('Select a valid invoice currency.', 400);
    }
    // Manual mode: USD/EUR/GBP are selectable. If a conversion rate is not configured,
    // we accept the request but do not auto-calculate converted totals.
    const rate = rates[currency];
    const canAutoConvert = currency === 'USD' || (rate > 0 && !missing.includes(currency));

    const customer = parseAddress(body.customer, 'Shipping');
    const billingSameAsShipping = body.billingSameAsShipping !== false;
    const billingAddress = billingSameAsShipping ? null : parseAddress(body.billingAddress, 'Billing');
    const note = clean(body.note, 2000);

    const requestedItems = Array.isArray(body.items) ? body.items : [];
    if (requestedItems.length === 0) return apiError('Select at least one artwork to request an invoice for.', 400);

    const state = await getManagedState({ strict: true });
    if (state.storageMessage) {
      return apiError(state.storageMessage, 503);
    }

    const items: InvoiceRequestItemSnapshot[] = [];
    for (const raw of requestedItems.slice(0, 20)) {
      const artworkId = clean(raw?.artworkId, 120);
      const quantity = Math.max(1, Math.min(10, Math.floor(Number(raw?.quantity ?? 1) || 1)));
      const work = state.catalogue.find((c) => c.id === artworkId);
      const listing = state.shopListings.find((l) => l.catalogueId === artworkId && l.published);
      if (!work || !listing) {
        return apiError('One or more selected artworks are no longer available for purchase.', 400);
      }
      if (listing.priceUsd === null || listing.availability === 'Sold') {
        return apiError(`"${work.title}" is not currently available for purchase.`, 400);
      }
      const shippingProfile = getArtworkShippingProfile({ shippingProfileId: listing.shippingProfileId }, state.profiles);
      if (!shippingProfile) {
        return apiError(`"${work.title}" does not have a valid shipping profile and cannot be invoiced yet.`, 400);
      }
      const quote = calculateShippingQuote(shippingProfile, customer.country);
      const qty = work.isUniqueOriginal ? 1 : quantity;
      items.push({
        catalogueId: work.id,
        listingId: listing.id,
        catalogCode: work.catalogCode,
        title: work.title,
        artistName: ARTIST_PROFILE.artistName,
        image: work.image,
        imageAlt: work.imageAlt,
        medium: work.medium,
        category: work.category,
        dimensions: work.dimensions,
        year: work.year,
        editionInfo: listing.editionInfo || '',
        isUniqueOriginal: work.isUniqueOriginal,
        description: work.description,
        availability: listing.availability,
        quantity: qty,
        unitPriceUsd: listing.priceUsd,
        shippingProfileId: shippingProfile.id,
        shippingProfileName: shippingProfile.name,
        shippingQuoteStatus: quote.status === 'unavailable' ? 'unavailable' : quote.status,
        shippingQuoteLabel:
          quote.status === 'fixed'
            ? quote.matchedLabel
            : quote.status === 'custom_quote'
              ? `Custom quote required (${quote.matchedLabel})`
              : 'Unavailable',
        shippingAmountUsd: quote.status === 'fixed' ? quote.amountUsd : null,
        shippingAmountNgn: quote.status === 'fixed' ? (quote.amountNgn ?? null) : null,
      });
    }

    const hasUnknown = items.some((i) => i.unitPriceUsd == null || i.shippingQuoteStatus !== 'fixed' || i.shippingAmountUsd == null);
    const artworkSubtotalUsd = hasUnknown ? null : items.reduce((s, i) => s + (i.unitPriceUsd ?? 0) * i.quantity, 0);
    const shippingTotalUsd = hasUnknown ? null : items.reduce((s, i) => s + (i.shippingAmountUsd ?? 0) * i.quantity, 0);
    const estimatedTotalUsd = artworkSubtotalUsd != null && shippingTotalUsd != null ? artworkSubtotalUsd + shippingTotalUsd : null;
    // Preserve Nigeria-local NGN shipping snapshot (and NGN artwork pricing already stored on catalogue/listing).
    // No currency conversion is invented; USD totals remain USD-only when known.
    const toSelected = (usd: number | null) => (usd == null || !canAutoConvert ? null : Number((usd * rate).toFixed(2)));

    const duplicateSubmissionKey = createHash('sha256')
      .update(
        JSON.stringify({
          provider,
          currency,
          email: customer.email.toLowerCase(),
          name: customer.fullName.toLowerCase(),
          country: customer.country,
          address1: customer.addressLine1.toLowerCase(),
          items: items.map((i) => ({ id: i.catalogueId, q: i.quantity, p: i.unitPriceUsd })),
        }),
      )
      .digest('hex');

    const { record, duplicate } = await createInvoiceRequestRecord({
      provider,
      currency,
      customer,
      billingSameAsShipping,
      billingAddress,
      note,
      items,
      artworkSubtotalUsd,
      shippingTotalUsd,
      estimatedTotalUsd,
      currencyRateFromUsd: canAutoConvert ? (currency === 'USD' ? 1 : rate) : null,
      artworkSubtotalSelectedCurrency: toSelected(artworkSubtotalUsd),
      shippingTotalSelectedCurrency: toSelected(shippingTotalUsd),
      estimatedTotalSelectedCurrency: toSelected(estimatedTotalUsd),
      totalsNote: hasUnknown
        ? 'Shipping or pricing requires studio confirmation before a final invoice is issued.'
        : !canAutoConvert
          ? `The studio will confirm the final ${currency} total before issuing a manual invoice. No automatic currency conversion was applied.`
          : currency === 'USD'
            ? 'Estimated total based on current artwork and shipping rates. Final invoice is confirmed by the studio before manual invoicing.'
            : `Estimated total converted from USD using a studio-configured rate (1 USD = ${rate} ${currency}). Final converted amount is confirmed by the studio before manual invoicing.`,
      confirmationEmailStatus: 'not_configured',
      confirmationEmailDetail: null,
      // Manual-first operating mode. No automatic invoice generation/sending/collection.
      invoiceMode: 'manual',
      manualReviewRequired: true,
      providerInvoiceReference: null,
      providerPaymentStatus: 'not_invoiced',
      duplicateSubmissionKey,
    });

    const email = duplicate
      ? { status: record.confirmationEmailStatus, detail: record.confirmationEmailDetail }
      : await sendInvoiceRequestConfirmation(record);
    if (!duplicate && (email.status !== record.confirmationEmailStatus || email.detail !== record.confirmationEmailDetail)) {
      try {
        const { updateInvoiceRequestEmailOutcome } = await import('@/lib/managed-store');
        await updateInvoiceRequestEmailOutcome(record.id, email.status, email.detail);
      } catch {
        // The request itself is already safely stored; email outcome is best-effort.
      }
    }

    let telegram = { status: record.telegramNotificationStatus, detail: record.telegramNotificationDetail } as {
      status: 'not_configured' | 'sent' | 'failed' | 'skipped_duplicate';
      detail: string | null;
    };
    if (duplicate) {
      telegram = { status: 'skipped_duplicate', detail: 'Duplicate submission detected; notification not resent.' };
    } else {
      const subjectOrArtwork = record.items.length === 1
        ? record.items[0].title
        : `${record.items[0]?.title || 'Artwork'} + ${record.items.length - 1} more`;
      telegram = await sendTelegramNotification({
        kind: 'Purchase Request',
        customerName: record.customer.fullName,
        subjectOrArtwork,
        submittedAtIso: record.createdAt,
        manageUrl: getManageDashboardUrl(request),
        referenceId: record.id,
      });
      try {
        await updateInvoiceRequestTelegramOutcome(record.id, telegram.status, telegram.detail);
      } catch {
        // Request is already safely stored; telegram outcome update is best-effort.
      }
    }

    return NextResponse.json({
      ok: true,
      requestId: record.id,
      status: record.status,
      invoiceMode: record.invoiceMode,
      manualReviewRequired: record.manualReviewRequired,
      confirmationEmailStatus: email.status,
      confirmationEmailDetail: email.detail,
      telegramNotificationStatus: telegram.status,
      totalsNote: record.totalsNote,
      estimatedTotalSelectedCurrency: record.estimatedTotalSelectedCurrency,
      currency: record.currency,
      message: duplicate
        ? 'Your invoice request has already been received and is awaiting studio review. No duplicate request was created.'
        : 'Your invoice request has been received and is awaiting studio review. The studio will confirm availability, shipping and the final amount, then manually issue your invoice. No payment has been taken.',
    }, { status: duplicate ? 200 : 201 });
  } catch (error) {
    return handleManageApiError(error);
  }
}

