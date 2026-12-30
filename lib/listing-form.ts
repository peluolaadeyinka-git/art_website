import { ARTWORK_AVAILABILITIES } from '@/lib/artwork-form';
import type { ArtworkAvailability } from '@/data/artworks';
import type { ListingFormValues, ShopListing } from '@/lib/managed-types';

function cleanText(value: unknown, maxLength = 1000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function optionalNumber(value: unknown, field: string): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${field} must be a valid non-negative number.`);
  }
  return num;
}

export function formValuesFromListing(listing: ShopListing): ListingFormValues {
  return {
    id: listing.id,
    catalogueId: listing.catalogueId,
    published: listing.published,
    availability: listing.availability,
    priceUsd: listing.priceUsd != null ? String(listing.priceUsd) : '',
    priceNgn: listing.priceNgn != null ? String(listing.priceNgn) : '',
    priceDisplayNote: listing.priceDisplayNote,
    editionInfo: listing.editionInfo,
    framingNote: listing.framingNote,
    shippingNote: listing.shippingNote,
    shippingProfileId: listing.shippingProfileId ?? '',
  };
}

export function blankListingForm(catalogueId: string): ListingFormValues {
  return {
    catalogueId,
    published: false,
    availability: 'Available',
    priceUsd: '',
    priceNgn: '',
    priceDisplayNote: '',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    shippingProfileId: '',
  };
}

/** Shop-specific fields only; artwork title, images and dimensions are never submitted here. */
export type ListingPayload = Omit<ShopListing, 'id' | 'catalogueId' | 'createdAt' | 'updatedAt'>;

export function validateListingPayload(raw: Record<string, unknown>): ListingPayload {
  const availability = (raw.availability || 'Available') as ArtworkAvailability;
  if (!ARTWORK_AVAILABILITIES.includes(availability)) {
    throw new Error('Select a valid shop availability status.');
  }

  const priceUsd = optionalNumber(raw.priceUsd, 'Price (USD)');
  const priceNgn = optionalNumber(raw.priceNgn, 'Nigeria price (NGN)');
  const published = Boolean(raw.published);
  const shippingProfileId = cleanText(raw.shippingProfileId, 100) || null;

  if (published && priceUsd === null) {
    throw new Error('A USD sale price is required before publishing a shop listing.');
  }
  if (published && !shippingProfileId) {
    throw new Error(
      'Assign an active shipping profile before publishing a shop listing. Create one in the Shipping Profile Management section below if needed.',
    );
  }

  return {
    published,
    availability,
    priceUsd,
    priceNgn,
    priceDisplayNote: cleanText(raw.priceDisplayNote, 200),
    editionInfo: cleanText(raw.editionInfo, 300),
    framingNote: cleanText(raw.framingNote, 300),
    shippingNote: cleanText(raw.shippingNote, 300),
    shippingProfileId,
  };
}
