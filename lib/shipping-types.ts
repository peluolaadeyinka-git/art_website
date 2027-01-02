import type { ShippingRegionId } from '@/lib/shipping-countries';

export type DestinationScope = 'country' | 'region' | 'rest_of_world';

/**
 * Destination shipping rate.
 * - International destinations use `amountUsd` (USD base, converted for display via existing currency system).
 * - Nigeria-specific destinations may also set `amountNgn` (studio-entered NGN); when present it is used
 *   for Nigeria checkout/display alongside Nigeria NGN artwork pricing.
 * A rate with customQuoteRequired = true (or no applicable amount) requires an individual quotation.
 */
export interface DestinationRate {
  id: string;
  scope: DestinationScope;
  /** ISO2 country code, ShippingRegionId, or 'ROW' for Rest of World. */
  code: string | ShippingRegionId;
  amountUsd: number | null;
  /** Optional Nigeria-local shipping amount (NGN). Used when destination is Nigeria (NG). */
  amountNgn?: number | null;
  customQuoteRequired: boolean;
}

export interface ShippingProfile {
  id: string;
  name: string;
  description: string;
  active: boolean;
  rates: DestinationRate[];
  createdAt: string;
  updatedAt: string;
}

export interface ProfileFormValues {
  id?: string;
  name: string;
  description: string;
  active: boolean;
  restOfWorldAmount: string;
  restOfWorldCustomQuote: boolean;
  regionalRates: Array<{
    id: string;
    code: string;
    amountUsd: string;
    customQuoteRequired: boolean;
  }>;
  countryRates: Array<{
    id: string;
    code: string;
    amountUsd: string;
    /** Nigeria-local shipping amount (NGN), used for NG destination. */
    amountNgn: string;
    customQuoteRequired: boolean;
  }>;
}
