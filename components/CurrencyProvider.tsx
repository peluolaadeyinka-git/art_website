'use client';

import React, { createContext, useContext, useMemo } from 'react';

export type DisplayCurrency = 'USD' | 'NGN';

type CurrencyConfig = {
  currency: DisplayCurrency;
  locale: string;
};

const CURRENCY_CONFIG: Record<DisplayCurrency, CurrencyConfig> = {
  USD: { currency: 'USD', locale: 'en-US' },
  NGN: { currency: 'NGN', locale: 'en-NG' },
};

type CurrencyContextValue = {
  countryCode: string | null;
  isNigeria: boolean;
  currency: DisplayCurrency;
  formatAmount: (amount: number, currency?: DisplayCurrency) => string;
  formatArtworkPrice: (artwork: { priceUsd: number | null; priceNgn?: number | null }) => string;
};

const CurrencyContext = createContext<CurrencyContextValue>({
  countryCode: null,
  isNigeria: false,
  currency: 'USD',
  formatAmount: (amount, currency = 'USD') =>
    new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount),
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
  const normalizedCountry = (countryCode || '').trim().toUpperCase() || null;
  const isNigeria = normalizedCountry === 'NG';
  const currency: DisplayCurrency = isNigeria ? 'NGN' : 'USD';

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

    return {
      countryCode: normalizedCountry,
      isNigeria,
      currency,
      formatAmount,
      formatArtworkPrice: (artwork) => {
        if (isNigeria && typeof artwork.priceNgn === 'number') {
          return formatAmount(artwork.priceNgn, 'NGN');
        }
        if (typeof artwork.priceUsd === 'number') {
          return formatAmount(artwork.priceUsd, 'USD');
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
