import type { Artwork } from '@/data/artworks';
import type { ShippingRegionId } from '@/lib/shipping-countries';

/**
 * Managed artwork records extend the existing public Artwork shape so the shop,
 * cart, gallery and management page all use the same fields and conventions.
 */
export interface ManagedArtwork extends Artwork {
  /** ID of the shipping profile assigned to this artwork (one profile per artwork). */
  shippingProfileId: string | null;
  /** When false, the work is hidden from the public shop. */
  published: boolean;
  /** Structured dimension fields used by the management form. */
  dimensionUnit?: 'in' | 'cm';
  height?: number | null;
  width?: number | null;
  createdAt: string;
  updatedAt: string;
}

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

export interface ManagedData {
  artworks: ManagedArtwork[];
  profiles: ShippingProfile[];
}

export interface ManageState extends ManagedData {
  configured: boolean;
  storageMessage: string | null;
}

export interface ArtworkFormValues {
  id?: string;
  catalogCode: string;
  title: string;
  description: string;
  category: Artwork['category'];
  medium: string;
  height: string;
  width: string;
  dimensionUnit: 'in' | 'cm';
  dimensionsText: string;
  year: string;
  availability: Artwork['availability'];
  forSale: boolean;
  published: boolean;
  isUniqueOriginal: boolean;
  priceUsd: string;
  priceNgn: string;
  priceDisplayNote: string;
  editionInfo: string;
  framingNote: string;
  shippingNote: string;
  imageAlt: string;
  aspect: 'portrait' | 'landscape';
  shippingProfileId: string;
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
