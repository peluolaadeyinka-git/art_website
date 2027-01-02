import { countryName, regionForCountry } from '@/lib/shipping-countries';
import type { DestinationRate, ShippingProfile } from '@/lib/shipping-types';

export const REST_OF_WORLD_CODE = 'ROW';

export type ShippingQuote =
  | {
      status: 'fixed';
      /** International/base shipping amount in USD (always preserved when provided). */
      amountUsd: number | null;
      /**
       * Nigeria-local shipping amount (NGN) when the destination is Nigeria and the matched
       * rate provides a studio-entered NGN amount. Used alongside Nigeria NGN artwork pricing.
       */
      amountNgn: number | null;
      /** Amount in the destination's local checkout currency (NGN for NG, otherwise USD base). */
      amountLocal: number;
      localCurrency: 'USD' | 'NGN';
      profileId: string;
      profileName: string;
      scope: DestinationRate['scope'];
      matchedLabel: string;
    }
  | {
      status: 'custom_quote';
      profileId: string;
      profileName: string;
      scope: DestinationRate['scope'];
      matchedLabel: string;
    }
  | {
      status: 'unavailable';
      reason: 'no_profile' | 'inactive_profile';
    };

export function getRestOfWorldRate(profile: ShippingProfile): DestinationRate | null {
  return profile.rates.find((rate) => rate.scope === 'rest_of_world') ?? null;
}

/** A profile is usable for purchasable works when active and it defines at least one rate. */
export function isActiveShippingProfile(profile: ShippingProfile | null | undefined): boolean {
  return Boolean(profile && profile.active && profile.rates.length > 0);
}

export function findProfileById(
  profiles: ShippingProfile[],
  profileId: string | null | undefined,
): ShippingProfile | null {
  if (!profileId) return null;
  return profiles.find((profile) => profile.id === profileId) ?? null;
}

export function getArtworkShippingProfile(
  artwork: object | null | undefined,
  profiles: ShippingProfile[],
): ShippingProfile | null {
  const profileId =
    artwork && 'shippingProfileId' in artwork
      ? (artwork as { shippingProfileId?: string | null }).shippingProfileId
      : null;
  const profile = findProfileById(profiles, profileId);
  return isActiveShippingProfile(profile) ? profile : null;
}

const REGION_LABELS: Record<string, string> = {
  EU: 'European Union',
  UK: 'United Kingdom',
  EUROPE_OTHER: 'Rest of Europe',
  NORTH_AMERICA: 'North America',
  LATIN_AMERICA: 'Latin America & Caribbean',
  AFRICA: 'Africa',
  MIDDLE_EAST: 'Middle East',
  ASIA: 'Asia',
  OCEANIA: 'Oceania',
};

function rateLabel(rate: DestinationRate): string {
  if (rate.scope === 'country') return countryName(rate.code);
  if (rate.scope === 'region') return REGION_LABELS[rate.code] ?? String(rate.code);
  return 'Rest of World';
}

/**
 * Destination rate priority:
 * 1. Specific country rate
 * 2. Applicable regional rate
 * 3. Rest of World rate
 * 4. Custom quote when the matched rate requires one (or has no fixed amount)
 */
export function calculateShippingQuote(
  profile: ShippingProfile | null | undefined,
  countryCode: string | null | undefined,
): ShippingQuote {
  if (!profile) {
    return { status: 'unavailable', reason: 'no_profile' };
  }
  if (!profile.active) {
    return { status: 'unavailable', reason: 'inactive_profile' };
  }

  const code = (countryCode || '').trim().toUpperCase();
  const countryRate = code
    ? profile.rates.find((rate) => rate.scope === 'country' && rate.code === code)
    : undefined;

  const regionCode = regionForCountry(code);
  const regionRate = !countryRate && regionCode
    ? profile.rates.find((rate) => rate.scope === 'region' && rate.code === regionCode)
    : undefined;

  const restOfWorldRate = getRestOfWorldRate(profile);
  const matched = countryRate ?? regionRate ?? restOfWorldRate ?? undefined;

  if (!matched) {
    return {
      status: 'custom_quote',
      profileId: profile.id,
      profileName: profile.name,
      scope: 'rest_of_world',
      matchedLabel: 'Rest of World',
    };
  }

  const matchedLabel = rateLabel(matched);
  const amountUsd =
    typeof matched.amountUsd === 'number' && Number.isFinite(matched.amountUsd)
      ? matched.amountUsd
      : null;
  const amountNgn =
    typeof matched.amountNgn === 'number' && Number.isFinite(matched.amountNgn)
      ? matched.amountNgn
      : null;
  const isNigeriaDestination = code === 'NG';

  // Nigeria destination: prefer studio-entered NGN shipping when provided (kept alongside NGN artwork pricing).
  // Fallback to USD base amount when no NGN shipping is set.
  if (isNigeriaDestination && amountNgn !== null) {
    return {
      status: 'fixed',
      amountUsd,
      amountNgn,
      amountLocal: amountNgn,
      localCurrency: 'NGN',
      profileId: profile.id,
      profileName: profile.name,
      scope: matched.scope,
      matchedLabel,
    };
  }

  // International (or Nigeria without NGN amount): use USD base and convert for display via existing currency system.
  const requiresQuote = matched.customQuoteRequired || amountUsd === null;
  if (requiresQuote) {
    return {
      status: 'custom_quote',
      profileId: profile.id,
      profileName: profile.name,
      scope: matched.scope,
      matchedLabel,
    };
  }

  return {
    status: 'fixed',
    amountUsd,
    amountNgn,
    amountLocal: amountUsd,
    localCurrency: 'USD',
    profileId: profile.id,
    profileName: profile.name,
    scope: matched.scope,
    matchedLabel,
  };
}

export function describeShippingQuote(quote: ShippingQuote): string {
  if (quote.status === 'fixed') {
    return `${quote.matchedLabel} rate applied`;
  }
  if (quote.status === 'custom_quote') {
    return `Custom shipping quotation required (${quote.matchedLabel})`;
  }
  return quote.reason === 'inactive_profile'
    ? 'Shipping profile is inactive'
    : 'No shipping profile assigned';
}
