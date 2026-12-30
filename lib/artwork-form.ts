import type { Artwork, ArtworkAvailability, ArtworkCategory } from '@/data/artworks';
import type { ArtworkFormValues, ManagedArtwork } from '@/lib/shipping-types';

export const ARTWORK_CATEGORIES: ArtworkCategory[] = [
  'Painting',
  'Sculpture',
  'Works on Paper',
  'Editions',
];

export const ARTWORK_AVAILABILITIES: ArtworkAvailability[] = [
  'Available',
  'Edition Available',
  'Reserved',
  'Sold',
  'Archive',
];

export function parseDimensions(text: string): {
  height: number | null;
  width: number | null;
  unit: 'in' | 'cm';
} {
  // Handles existing catalogue styles such as "W 19.5 x H 41 in" or "60 x 90 cm".
  const match = text.match(
    /(?:W\s*)?(\d+(?:\.\d+)?)\s*[x×]\s*(?:H\s*)?(\d+(?:\.\d+)?)\s*(in(?:ches)?|cm|centimet(?:er|re)s?)?/i,
  );
  if (!match) return { height: null, width: null, unit: 'in' };
  const unit = /cm|centimet/i.test(match[3] ?? '') ? 'cm' : 'in';
  const first = Number(match[1]);
  const second = Number(match[2]);
  const hasWidthFirst = /^\s*W\s*/i.test(text);
  return {
    width: hasWidthFirst ? first : second,
    height: hasWidthFirst ? second : first,
    unit,
  };
}

export function formatDimensions(
  height: number | null,
  width: number | null,
  unit: 'in' | 'cm',
): string {
  if (height === null && width === null) return '';
  if (height !== null && width !== null) {
    return `H ${height} x W ${width} ${unit}`;
  }
  if (height !== null) return `H ${height} ${unit}`;
  return `W ${width} ${unit}`;
}

export function formValuesFromArtwork(work: ManagedArtwork): ArtworkFormValues {
  const parsed = parseDimensions(work.dimensions || '');
  const structuredDimensions =
    work.height != null || work.width != null
      ? {
          height: work.height,
          width: work.width,
          unit: work.dimensionUnit ?? parsed.unit,
        }
      : parsed;

  return {
    id: work.id,
    catalogCode: work.catalogCode,
    title: work.title,
    description: work.description,
    category: work.category,
    medium: work.medium,
    height: structuredDimensions.height != null ? String(structuredDimensions.height) : '',
    width: structuredDimensions.width != null ? String(structuredDimensions.width) : '',
    dimensionUnit: structuredDimensions.unit,
    dimensionsText: work.dimensions || '',
    year: work.year,
    availability: work.availability,
    forSale: work.forSale,
    published: work.published,
    isUniqueOriginal: work.isUniqueOriginal,
    priceUsd: work.priceUsd != null ? String(work.priceUsd) : '',
    priceNgn: work.priceNgn != null ? String(work.priceNgn) : '',
    priceDisplayNote: work.priceDisplayNote,
    editionInfo: work.editionInfo,
    framingNote: work.framingNote,
    shippingNote: work.shippingNote,
    imageAlt: work.imageAlt,
    aspect: work.aspect,
    shippingProfileId: work.shippingProfileId ?? '',
  };
}

function optionalNumber(value: unknown, field: string): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${field} must be a valid non-negative number.`);
  }
  return num;
}

function cleanText(value: unknown, maxLength = 4000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

/**
 * Validates and converts submitted form values into a ManagedArtwork-compatible
 * payload. The shop's USD base price, optional NGN local price and dimension
 * string conventions are preserved exactly.
 */
export function validateArtworkPayload(raw: Record<string, unknown>): Omit<
  ManagedArtwork,
  'id' | 'image' | 'createdAt' | 'updatedAt'
> & { id?: string; image?: string } {
  const title = cleanText(raw.title, 200);
  if (!title) throw new Error('Artwork title is required.');

  const category = raw.category as ArtworkCategory;
  if (!ARTWORK_CATEGORIES.includes(category)) {
    throw new Error('Select a valid artwork category.');
  }

  const availability = (raw.availability || 'Archive') as ArtworkAvailability;
  if (!ARTWORK_AVAILABILITIES.includes(availability)) {
    throw new Error('Select a valid availability status.');
  }

  const priceUsd = optionalNumber(raw.priceUsd, 'Price (USD)');
  const priceNgn = optionalNumber(raw.priceNgn, 'Nigeria price (NGN)');
  const forSale = Boolean(raw.forSale);
  const published = Boolean(raw.published);
  const shippingProfileId = cleanText(raw.shippingProfileId, 100) || null;

  if (forSale && published && priceUsd === null) {
    throw new Error('A USD price is required to list an artwork for sale.');
  }
  if (forSale && published && !shippingProfileId) {
    throw new Error(
      'Assign a valid active shipping profile before publishing an artwork for sale. Create one in the Shipping Profile Management section below if needed.',
    );
  }

  const height = optionalNumber(raw.height, 'Height');
  const width = optionalNumber(raw.width, 'Width');
  const dimensionUnit: 'in' | 'cm' = raw.dimensionUnit === 'cm' ? 'cm' : 'in';
  const dimensionsText = cleanText(raw.dimensionsText, 120);
  const dimensions = height !== null || width !== null
    ? formatDimensions(height, width, dimensionUnit)
    : dimensionsText;

  const aspect: 'portrait' | 'landscape' = raw.aspect === 'landscape' ? 'landscape' : 'portrait';

  return {
    ...(typeof raw.id === 'string' && raw.id ? { id: raw.id } : {}),
    ...(typeof raw.image === 'string' && raw.image ? { image: raw.image } : {}),
    catalogCode: cleanText(raw.catalogCode, 40),
    title,
    category,
    medium: cleanText(raw.medium, 200),
    dimensions,
    height,
    width,
    dimensionUnit,
    year: cleanText(raw.year, 20),
    availability,
    forSale,
    published,
    isUniqueOriginal: raw.isUniqueOriginal !== false,
    priceUsd,
    priceNgn,
    priceDisplayNote: cleanText(raw.priceDisplayNote, 200),
    editionInfo: cleanText(raw.editionInfo, 300),
    framingNote: cleanText(raw.framingNote, 300),
    shippingNote: cleanText(raw.shippingNote, 300),
    description: cleanText(raw.description, 4000),
    imageAlt: cleanText(raw.imageAlt, 300) || `${title}, artwork by Peluola Akinkunmi Paul`,
    aspect,
    shippingProfileId,
  };
}

export function nextCatalogCode(artworks: Artwork[]): string {
  const used = new Set(artworks.map((work) => work.catalogCode));
  let next = 1;
  while (used.has(`KA-${String(next).padStart(2, '0')}`)) next += 1;
  return `KA-${String(next).padStart(2, '0')}`;
}
