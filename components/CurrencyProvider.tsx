'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type DisplayCurrency = 'USD' | 'EUR' | 'CAD' | 'AUD' | 'NZD' | 'NGN';

type CurrencyConfig = {
  currency: DisplayCurrency;
  locale: string;
  rateFromUsd: number;
  label: string;
};

const CURRENCY_CONFIG: Record<DisplayCurrency, CurrencyConfig> = {
  USD: { currency: 'USD', locale: 'en-US', rateFromUsd: 1, label: 'USD' },
  EUR: { currency: 'EUR', locale: 'en-IE', rateFromUsd: 0.92, label: 'EUR' },
  CAD: { currency: 'CAD', locale: 'en-CA', rateFromUsd: 1.36, label: 'CAD' },
  AUD: { currency: 'AUD', locale: 'en-AU', rateFromUsd: 1.53, label: 'AUD' },
  NZD: { currency: 'NZD', locale: 'en-NZ', rateFromUsd: 1.67, label: 'NZD' },
  // Explicit mapping requested by studio:  -> ?1,000,000
  NGN: { currency: 'NGN', locale: 'en-NG', rateFromUsd: 1000000 / 1500, label: 'NGN' },
};

const EURO_COUNTRY_CODES = new Set([
  'AT','BE','CY','DE','EE','ES','FI','FR','GR','HR','IE','IT','LT','LU','LV','MT','NL','PT','SI','SK',
  // Common Euro-use/non-EU euro contexts (display convenience)
  'AD','MC','SM','VA','ME','XK',
]);

function currencyForCountry(countryCode: string | null | undefined): DisplayCurrency {
  const code = (countryCode || '').toUpperCase();
  if (code === 'NG') return 'NGN';
  if (code === 'CA') return 'CAD';
  if (code === 'AU') return 'AUD';
  if (code === 'NZ') return 'NZD';
  if (EURO_COUNTRY_CODES.has(code)) return 'EUR';
  return 'USD';
}

function detectCurrencyFromLocale(): DisplayCurrency {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale || '';
    // Examples: en-NG, en-US, en-IE
    const match = locale.match(/-([A-Z]{2})\b/i);
    return currencyForCountry(match?.[1] ?? null);
  } catch {
    return 'USD';
  }
}

type CurrencyContextValue = {
  currency: DisplayCurrency;
  formatPriceFromUsd: (amountUsd: number | null | undefined) => string;
};

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: 'USD',
  formatPriceFromUsd: (amountUsd) => {
    if (amountUsd === null || amountUsd === undefined) return 'Enquiry';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amountUsd);
  },
});

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrency] = useState<DisplayCurrency>('USD');

  useEffect(() => {
    let cancelled = false;

    const applyLocaleFallback = () => {
      if (!cancelled) setCurrency(detectCurrencyFromLocale());
    };

    // Locale fallback first (no network dependency)
    applyLocaleFallback();

    const detect = async () => {
      try {
        // Lightweight geo lookup; fallback to locale on failure/block.
        const res = await fetch('https://ipapi.co/json/', { cache: 'force-cache' });
        if (!res.ok) throw new Error('geo lookup failed');
        const data = (await res.json()) as { country_code?: string };
        if (!cancelled) setCurrency(currencyForCountry(data.country_code));
      } catch {
        // Keep locale fallback
      }
    };

    detect();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<CurrencyContextValue>(() => {
    const config = CURRENCY_CONFIG[currency];
    return {
      currency,
      formatPriceFromUsd: (amountUsd) => {
        if (amountUsd === null || amountUsd === undefined) return 'Enquiry';
        const converted = amountUsd * config.rateFromUsd;
        return new Intl.NumberFormat(config.locale, {
          style: 'currency',
          currency: config.currency,
          maximumFractionDigits: 0,
        }).format(converted);
      },
    };
  }, [currency]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
