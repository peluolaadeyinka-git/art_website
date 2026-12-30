import type { Artwork, ArtworkAvailability, ArtworkCategory } from '@/data/artworks';
import type { ShippingProfile } from '@/lib/shipping-types';

/**
 * The Artwork Catalogue documents the artist's complete body of work.
 * It carries presentation/documentation fields only — no shop prices,
 * shipping profiles or publication controls are required.
 */
export interface CatalogueArtwork extends Artwork {
  /** Structured dimensions used by the catalogue form. */
  dimensionUnit?: 'in' | 'cm';
  height?: number | null;
  width?: number | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * A Shop Listing is a sales record that references a catalogue artwork by ID.
 * It holds exclusively commercial information used by the public /shop page,
 * the collector bag and acquisition requests.
 */
export interface ShopListing {
  id: string;
  /** Foreign key to CatalogueArtwork.id — artwork details are never duplicated here. */
  catalogueId: string;
  /** Controls visibility in the public /shop only. */
  published: boolean;
  /** Shop-specific availability, independent of catalogue availability. */
  availability: ArtworkAvailability;
  /** Base sale price in USD; nullable when awaiting a quotation. */
  priceUsd: number | null;
  /** Optional Nigeria-specific local price (NGN). */
  priceNgn?: number | null;
  priceDisplayNote: string;
  editionInfo: string;
  framingNote: string;
  shippingNote: string;
  shippingProfileId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Persisted shape of `managed/store.json`. */
export interface ManagedData {
  catalogue: CatalogueArtwork[];
  shopListings: ShopListing[];
  profiles: ShippingProfile[];
}

export interface ManageState extends ManagedData {
  configured: boolean;
  storageMessage: string | null;
}

/**
 * Read-only view consumed by /shop and the collector bag: a shop listing's
 * commercial fields merged onto its referenced catalogue artwork.
 */
export interface ShopArtwork extends Artwork {
  listingId: string;
  catalogueId: string;
  published: boolean;
  shippingProfileId: string | null;
}

export interface CatalogueFormValues {
  id?: string;
  catalogCode: string;
  title: string;
  description: string;
  category: ArtworkCategory;
  medium: string;
  height: string;
  width: string;
  dimensionUnit: 'in' | 'cm';
  dimensionsText: string;
  year: string;
  availability: ArtworkAvailability;
  isUniqueOriginal: boolean;
  aspect: 'portrait' | 'landscape';
  imageAlt: string;
  image?: string;
}

export interface ListingFormValues {
  id?: string;
  catalogueId: string;
  published: boolean;
  availability: ArtworkAvailability;
  priceUsd: string;
  priceNgn: string;
  priceDisplayNote: string;
  editionInfo: string;
  framingNote: string;
  shippingNote: string;
  shippingProfileId: string;
}
