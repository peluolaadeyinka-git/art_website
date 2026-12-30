import type { ShippingRegionId } from '@/lib/shipping-countries';

export type DestinationScope = 'country' | 'region' | 'rest_of_world';

/**
 * One destination rate, always in USD. A rate with customQuoteRequired = true
 * (or amountUsd = null) tells the shop to request an individual quotation.
 */
export interface DestinationRate {
  id: string;
  scope: DestinationScope;
  /** ISO2 country code, ShippingRegionId, or 'ROW' for Rest of World. */
  code: string | ShippingRegionId;
  amountUsd: number | null;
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
    customQuoteRequired: boolean;
  }>;
}
