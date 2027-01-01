import type { InvoiceProvider, InvoiceRequest } from '@/lib/managed-types';

export type InvoiceIssueResult =
  | { ok: true; providerInvoiceReference: string }
  | { ok: false; reason: 'manual_mode' | 'not_configured' | 'unsupported' | 'unsafe'; message: string };

export interface InvoiceProviderAdapter {
  provider: InvoiceProvider;
  mode: 'manual';
  /** Future API integrations plug in here. Manual mode never issues invoices automatically. */
  issueInvoice(request: InvoiceRequest): Promise<InvoiceIssueResult>;
}

class ManualInvoiceProviderAdapter implements InvoiceProviderAdapter {
  constructor(public provider: InvoiceProvider) {}

  mode = 'manual' as const;

  async issueInvoice(): Promise<InvoiceIssueResult> {
    return {
      ok: false,
      reason: 'manual_mode',
      message: 'Manual invoicing is active. Studio must review and issue the invoice manually.',
    };
  }
}

const MANUAL_ADAPTERS: Record<InvoiceProvider, InvoiceProviderAdapter> = {
  paypal: new ManualInvoiceProviderAdapter('paypal'),
  raenest: new ManualInvoiceProviderAdapter('raenest'),
};

export function getInvoiceProviderAdapter(provider: InvoiceProvider): InvoiceProviderAdapter {
  // Future: select API adapter only when explicitly configured AND enabled AND safe.
  // Default/fallback is always manual.
  return MANUAL_ADAPTERS[provider];
}

export function canAutoIssueInvoice(request: InvoiceRequest): { ok: boolean; reason: string } {
  // Hard safety gates for any future automatic mode.
  if (request.invoiceMode !== 'automatic') return { ok: false, reason: 'Automatic invoicing is not enabled.' };
  if (request.manualReviewRequired) return { ok: false, reason: 'Manual studio review is required.' };
  if (!request.items.length) return { ok: false, reason: 'No items.' };
  if (request.items.some((i) => i.availability === 'Sold' || i.unitPriceUsd == null)) {
    return { ok: false, reason: 'Artwork availability or pricing is uncertain.' };
  }
  if (request.items.some((i) => i.shippingQuoteStatus !== 'fixed' || i.shippingAmountUsd == null)) {
    return { ok: false, reason: 'Shipping is uncertain.' };
  }
  if (request.estimatedTotalUsd == null || request.currencyRateFromUsd == null) {
    return { ok: false, reason: 'Final amount/currency conversion is uncertain.' };
  }
  if (request.providerInvoiceReference) return { ok: false, reason: 'Provider invoice reference already exists (duplicate prevention).' };
  return { ok: false, reason: 'Automatic provider API integration is not configured.' };
}
