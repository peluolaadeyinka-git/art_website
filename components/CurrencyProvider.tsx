'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type DisplayCurrency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'NZD' | 'NGN';

type CurrencyConfig = {
  currency: DisplayCurrency;
  locale: string;
  rateFromUsd: number;
};

export const CURRENCY_CONFIG: Record<DisplayCurrency, CurrencyConfig> = {
  USD: { currency: 'USD', locale: 'en-US', rateFromUsd: 1 },
  EUR: { currency: 'EUR', locale: 'en-IE', rateFromUsd: 0.92 },
  GBP: { currency: 'GBP', locale: 'en-GB', rateFromUsd: 0.79 },
  CAD: { currency: 'CAD', locale: 'en-CA', rateFromUsd: 1.36 },
  AUD: { currency: 'AUD', locale: 'en-AU', rateFromUsd: 1.53 },
  NZD: { currency: 'NZD', locale: 'en-NZ', rateFromUsd: 1.67 },
  // Nigeria uses a studio-set local price (priceNgn) when available.
  NGN: { currency: 'NGN', locale: 'en-NG', rateFromUsd: 1 },
};

// Invoice conversion rates are studio-configured server-side (INVOICE_RATE_USD_EUR/GBP).
// Do not invent rates here; the purchase UI receives configured rates from the server.

// Europe display currency is EUR (per studio display configuration).
// Includes EU/EEA and other European countries so visitors in Europe see EUR.
const EUROPE_COUNTRY_CODES = new Set([
  // Euro-area / EU
  'AT', 'BE', 'HR', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT',
  'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES',
  // Other European countries/territories (displayed in EUR by site config)
  'SE', 'DK', 'NO', 'IS', 'CH', 'LI', 'PL', 'CZ', 'HU', 'RO', 'BG',
  'AL', 'BA', 'BY', 'MD', 'MK', 'RS', 'UA', 'TR', 'FO', 'GI', 'GG',
  'JE', 'IM', 'AX', 'MC', 'SM', 'VA', 'ME', 'XK', 'AD',
]);

function currencyForCountry(countryCode: string | null | undefined): DisplayCurrency {
  const code = (countryCode || '').trim().toUpperCase();
  if (code === 'NG') return 'NGN';
  if (code === 'GB' || code === 'UK') return 'GBP';
  if (code === 'CA') return 'CAD';
  if (code === 'AU') return 'AUD';
  if (code === 'NZ') return 'NZD';
  if (code === 'US') return 'USD';
  if (EUROPE_COUNTRY_CODES.has(code)) return 'EUR';
  // Rest of world defaults to USD.
  return 'USD';
}

type CurrencyContextValue = {
  countryCode: string | null;
  isNigeria: boolean;
  currency: DisplayCurrency;
  formatAmount: (amount: number, currency?: DisplayCurrency) => string;
  formatUsdAmount: (amountUsd: number) => string;
  formatArtworkPrice: (artwork: { priceUsd: number | null; priceNgn?: number | null }) => string;
};

const CurrencyContext = createContext<CurrencyContextValue>({
  countryCode: null,
  isNigeria: false,
  currency: 'USD',
  formatAmount: (amount, currency = 'USD') => {
    const config = CURRENCY_CONFIG[currency];
    return new Intl.NumberFormat(config.locale, {
      style: 'currency',
      currency: config.currency,
      maximumFractionDigits: 0,
    }).format(amount);
  },
  formatUsdAmount: (amountUsd) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amountUsd),
  formatArtworkPrice: (artwork) => {
    if (artwork.priceUsd === null || artwork.priceUsd === undefined) return 'Enquiry';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(artwork.priceUsd);
  },
});

export function CurrencyProvider({
  children,
  countryCode,
}: {
  children: React.ReactNode;
  countryCode?: string | null;
}) {
  const headerCountry = (countryCode || '').trim().toUpperCase() || null;
  const [localeCountry, setLocaleCountry] = useState<string | null>(null);

  // Host geo header is authoritative. Browser locale is only a fallback for
  // local/test environments where those headers are not present.
  useEffect(() => {
    if (headerCountry) return;
    try {
      const locale =
        navigator.language || Intl.DateTimeFormat().resolvedOptions().locale || '';
      const match = locale.match(/-([A-Z]{2})\b/i);
      setLocaleCountry(match?.[1]?.toUpperCase() ?? null);
    } catch {
      setLocaleCountry(null);
    }
  }, [headerCountry]);

  const normalizedCountry = headerCountry ?? localeCountry;
  const currency = currencyForCountry(normalizedCountry);
  const isNigeria = currency === 'NGN';

  const value = useMemo<CurrencyContextValue>(() => {
    const formatAmount = (amount: number, currencyOverride?: DisplayCurrency) => {
      const active = currencyOverride ?? currency;
      const config = CURRENCY_CONFIG[active];
      return new Intl.NumberFormat(config.locale, {
        style: 'currency',
        currency: config.currency,
        maximumFractionDigits: 0,
      }).format(amount);
    };

    const formatUsdAmount = (amountUsd: number) => {
      if (currency === 'USD' || currency === 'NGN') {
        return formatAmount(amountUsd, 'USD');
      }
      const config = CURRENCY_CONFIG[currency];
      return formatAmount(amountUsd * config.rateFromUsd, currency);
    };

    return {
      countryCode: normalizedCountry,
      isNigeria,
      currency,
      formatAmount,
      formatUsdAmount,
      formatArtworkPrice: (artwork) => {
        // Nigeria: use explicit local NGN price when provided.
        if (isNigeria && typeof artwork.priceNgn === 'number') {
          return formatAmount(artwork.priceNgn, 'NGN');
        }

        if (typeof artwork.priceUsd === 'number') {
          return formatUsdAmount(artwork.priceUsd);
        }

        return 'Enquiry';
      },
    };
  }, [currency, isNigeria, normalizedCountry]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

