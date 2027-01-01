import type { InvoiceCurrency, InvoiceProvider } from '@/lib/managed-types';

export const INVOICE_CURRENCIES: InvoiceCurrency[] = ['USD', 'EUR', 'GBP'];

export const INVOICE_CURRENCY_LOCALES: Record<InvoiceCurrency, string> = {
  USD: 'en-US',
  EUR: 'en-IE',
  GBP: 'en-GB',
};

export function parseUsdRate(value: string | undefined, fallback: number): number | null {
  if (!value || !value.trim()) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

export function getInvoiceCurrencyRates(): { rates: Record<InvoiceCurrency, number>; missing: InvoiceCurrency[] } {
  // Rates are USD-base multipliers configured by studio. No silent invented rates.
  // USD is always available. EUR/GBP can be selected for manual invoicing; when a rate
  // is not configured we do not compute converted totals automatically.
  const eur = parseUsdRate(process.env.INVOICE_RATE_USD_EUR, NaN);
  const gbp = parseUsdRate(process.env.INVOICE_RATE_USD_GBP, NaN);
  const rates: Record<InvoiceCurrency, number> = {
    USD: 1,
    EUR: eur && eur > 0 ? eur : 0,
    GBP: gbp && gbp > 0 ? gbp : 0,
  };
  const missing: InvoiceCurrency[] = [];
  if (!(rates.EUR > 0)) missing.push('EUR');
  if (!(rates.GBP > 0)) missing.push('GBP');
  return { rates, missing };
}

export function formatInvoiceAmount(amount: number, currency: InvoiceCurrency): string {
  return new Intl.NumberFormat(INVOICE_CURRENCY_LOCALES[currency], {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export type ProviderConfig = {
  provider: InvoiceProvider;
  label: string;
  description: string;
  enabled: boolean;
  mode: 'manual';
  automaticAvailable: false;
};

export function getEnabledInvoiceProviders(): ProviderConfig[] {
  // Manual mode is the live default and must work with no API credentials/config.
  // Provider selection is captured for studio manual invoicing. Future API automation
  // remains separate and inactive until deliberately configured in code/env.
  const paypalEnabled = process.env.PAYPAL_INVOICING_DISABLED === 'true' ? false : true;
  const raenestEnabled = process.env.RAENEST_INVOICING_DISABLED === 'true' ? false : true;
  return [
    {
      provider: 'paypal',
      label: 'PayPal Invoice',
      description: 'Pay using your PayPal account, debit card or credit card.',
      enabled: paypalEnabled,
      mode: 'manual',
      automaticAvailable: false,
    },
    {
      provider: 'raenest',
      label: 'Raenest Invoice',
      description:
        'Pay by debit card, credit card or bank transfer through our secure international payment service.',
      enabled: raenestEnabled,
      mode: 'manual',
      automaticAvailable: false,
    },
  ];
}

export function getPublicInvoiceConfig() {
  const { rates, missing } = getInvoiceCurrencyRates();
  const providers = getEnabledInvoiceProviders().filter((p) => p.enabled);
  return {
    mode: 'manual' as const,
    // Manual invoicing workflow: studio reviews and issues invoice manually.
    // No provider API credentials or automatic invoice sending are used.
    providers: providers.map(({ provider, label, description, mode, automaticAvailable }) => ({
      provider,
      label,
      description,
      mode,
      automaticAvailable,
    })),
    // USD/EUR/GBP selectable in manual mode. Converted totals are only auto-estimated when a studio rate exists.
    currencies: INVOICE_CURRENCIES,
    missingRateCurrencies: missing,
    rates,
  };
}
