import { COUNTRY_BY_CODE, SHIPPING_REGIONS } from '@/lib/shipping-countries';
import { REST_OF_WORLD_CODE } from '@/lib/shipping-rates';
import type { DestinationRate, ProfileFormValues, ShippingProfile } from '@/lib/shipping-types';

const VALID_REGIONS = new Set<string>(SHIPPING_REGIONS.map((region) => region.id));

export function profileToFormValues(profile: ShippingProfile): ProfileFormValues {
  const row = profile.rates.find((rate) => rate.scope === 'rest_of_world');
  return {
    id: profile.id,
    name: profile.name,
    description: profile.description,
    active: profile.active,
    restOfWorldAmount: row?.amountUsd != null ? String(row.amountUsd) : '',
    restOfWorldCustomQuote: row?.customQuoteRequired ?? true,
    regionalRates: profile.rates
      .filter((rate) => rate.scope === 'region')
      .map((rate) => ({
        id: rate.id,
        code: String(rate.code),
        amountUsd: rate.amountUsd != null ? String(rate.amountUsd) : '',
        customQuoteRequired: rate.customQuoteRequired,
      })),
    countryRates: profile.rates
      .filter((rate) => rate.scope === 'country')
      .map((rate) => ({
        id: rate.id,
        code: String(rate.code),
        amountUsd: rate.amountUsd != null ? String(rate.amountUsd) : '',
        amountNgn: rate.amountNgn != null ? String(rate.amountNgn) : '',
        customQuoteRequired: rate.customQuoteRequired,
      })),
  };
}

function parseRateAmount(value: unknown, label: string): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${label} must be a valid non-negative USD amount.`);
  }
  return num;
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

/**
 * Validates the canonical profile payload sent by /manage:
 * { name, description, active, rates: DestinationRate[] }.
 * All amounts are USD; customQuoteRequired = true means no fixed fee.
 */
export function validateProfilePayload(
  raw: Record<string, unknown>,
): Omit<ShippingProfile, 'id' | 'createdAt' | 'updatedAt'> {
  const name = cleanText(raw.name, 120);
  if (!name) throw new Error('Shipping profile name is required.');

  const description = cleanText(raw.description, 500);
  const active = Boolean(raw.active);
  if (!Array.isArray(raw.rates)) {
    throw new Error('Shipping rates are required.');
  }

  const rates: DestinationRate[] = [];
  const seen = new Set<string>();

  for (const item of raw.rates) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    const scope = entry.scope;
    const code = typeof entry.code === 'string' ? entry.code.trim().toUpperCase() : '';
    const customQuoteRequired = Boolean(entry.customQuoteRequired);
    const amountUsd = parseRateAmount(entry.amountUsd, `${scope} rate`);

    if (scope === 'rest_of_world') {
      if (seen.has('rest_of_world:ROW')) {
        throw new Error('Duplicate Rest of World rate.');
      }
      seen.add('rest_of_world:ROW');
      rates.push({
        id: 'rate-row',
        scope: 'rest_of_world',
        code: REST_OF_WORLD_CODE,
        amountUsd: customQuoteRequired || amountUsd === null ? null : amountUsd,
        customQuoteRequired: customQuoteRequired || amountUsd === null,
      });
      continue;
    }

    if (scope === 'region') {
      if (!VALID_REGIONS.has(code)) {
        throw new Error(`Unknown shipping region: ${code || '(empty)'}.`);
      }
    } else if (scope === 'country') {
      if (!COUNTRY_BY_CODE[code]) {
        throw new Error(`Unknown destination country: ${code || '(empty)'}.`);
      }
    } else {
      throw new Error(`Unknown rate scope: ${String(scope || '(empty)')}.`);
    }

    const key = `${scope}:${code}`;
    if (seen.has(key)) {
      throw new Error(`Duplicate rate for ${code}. Remove the duplicate before saving.`);
    }
    seen.add(key);
    const amountNgn = parseRateAmount(entry.amountNgn, `${scope} rate NGN`);
    const isNigeria = scope === 'country' && code === 'NG';
    rates.push({
      id: typeof entry.id === 'string' && entry.id ? entry.id : `rate-${scope}-${code}-${Date.now()}`,
      scope,
      code,
      amountUsd: isNigeria ? (customQuoteRequired && amountNgn === null ? null : amountUsd) : (customQuoteRequired || amountUsd === null ? null : amountUsd),
      ...(isNigeria && amountNgn !== null ? { amountNgn } : {}),
      customQuoteRequired: isNigeria
        ? (customQuoteRequired || (amountUsd === null && amountNgn === null))
        : (customQuoteRequired || amountUsd === null),
    });
  }

  if (!seen.has('rest_of_world:ROW')) {
    rates.push({
      id: 'rate-row',
      scope: 'rest_of_world',
      code: REST_OF_WORLD_CODE,
      amountUsd: null,
      customQuoteRequired: true,
    });
  }

  return { name, description, active, rates };
}

