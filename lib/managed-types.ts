import type { Artwork, ArtworkAvailability, ArtworkCategory } from '@/data/artworks';
import type { ShippingProfile } from '@/lib/shipping-types';

/**
 * The Artwork Catalogue documents the artist's complete body of work.
 * It carries presentation/documentation fields only â€” no shop prices,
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
  /** Foreign key to CatalogueArtwork.id â€” artwork details are never duplicated here. */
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

export type InvoiceProvider = 'paypal' | 'raenest';
export type InvoiceCurrency = 'USD' | 'EUR' | 'GBP';
export type InvoiceRequestStatus =
  | 'new'
  | 'reviewing'
  | 'invoice_sent'
  | 'paid'
  | 'cancelled';

/** Current operating mode. Manual is the default/live mode; automatic is future-only. */
export type InvoiceMode = 'manual' | 'automatic';
export type InvoiceProviderPaymentStatus =
  | 'not_invoiced'
  | 'invoice_drafted'
  | 'invoice_sent'
  | 'paid'
  | 'failed'
  | 'cancelled';

export interface InvoiceRequestAddress {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
}

export interface InvoiceRequestItemSnapshot {
  catalogueId: string;
  listingId: string;
  catalogCode: string;
  title: string;
  artistName: string;
  image: string;
  imageAlt: string;
  medium: string;
  category: string;
  dimensions: string;
  year: string;
  editionInfo: string;
  isUniqueOriginal: boolean;
  description: string;
  availability: ArtworkAvailability;
  quantity: number;
  unitPriceUsd: number | null;
  shippingProfileId: string | null;
  shippingProfileName: string | null;
  shippingQuoteStatus: 'fixed' | 'custom_quote' | 'unavailable';
  shippingQuoteLabel: string;
  shippingAmountUsd: number | null;
  /** Nigeria-local shipping amount (NGN) when applicable; preserves NGN base. */
  shippingAmountNgn?: number | null;
}

export interface InvoiceRequest {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: InvoiceRequestStatus;
  /** Studio inbox handling status (separate from manual invoicing/payment workflow). */
  inquiryStatus: InquiryStatus;
  provider: InvoiceProvider;
  currency: InvoiceCurrency;
  customer: InvoiceRequestAddress;
  billingSameAsShipping: boolean;
  billingAddress: InvoiceRequestAddress | null;
  note: string;
  items: InvoiceRequestItemSnapshot[];
  artworkSubtotalUsd: number | null;
  shippingTotalUsd: number | null;
  estimatedTotalUsd: number | null;
  currencyRateFromUsd: number | null;
  artworkSubtotalSelectedCurrency: number | null;
  shippingTotalSelectedCurrency: number | null;
  estimatedTotalSelectedCurrency: number | null;
  totalsNote: string;
  confirmationEmailStatus: 'not_configured' | 'sent' | 'failed';
  confirmationEmailDetail: string | null;
  telegramNotificationStatus: 'not_configured' | 'sent' | 'failed' | 'skipped_duplicate';
  telegramNotificationDetail: string | null;
  /** Manual by default. Automatic API invoicing is future-only and must remain inactive unless deliberately enabled. */
  invoiceMode: InvoiceMode;
  /** Manual studio review is required before any invoice is issued. */
  manualReviewRequired: boolean;
  /** Provider-side invoice/reference ID when a manual or future automated invoice exists. */
  providerInvoiceReference: string | null;
  providerPaymentStatus: InvoiceProviderPaymentStatus;
  /** Idempotency/duplicate-submission guard key (best-effort). */
  duplicateSubmissionKey: string | null;
  /** When set, the record is archived (hidden from active inbox) but not deleted. */
  archivedAt?: string | null;
}

export type InquiryType = 'purchase' | 'commission' | 'general';
export type InquiryStatus = 'new' | 'in_progress' | 'replied' | 'closed';

export interface InquiryRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  type: InquiryType;
  /** Exact public-facing label used on the website / inbox category. */
  typeLabel: 'Purchase Request' | 'Commission Enquiry' | 'General Studio Enquiry';
  status: InquiryStatus;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  /** Optional artwork context (e.g. enquiry from artwork modal). */
  artworkTitle: string | null;
  catalogueReference: string | null;
  /** Commission-specific fields (kept as submitted). */
  commissionDetails?: {
    medium?: string;
    dimensions?: string;
    setting?: string;
    timeline?: string;
  } | null;
  /** Purchase-request context (cart/acquisition submissions). */
  purchaseDetails?: {
    destinationCountry?: string;
    itemCount?: number;
    totalUsd?: number | null;
    items?: Array<{ title: string; catalogCode?: string | null; quantity: number }>;
  } | null;
  telegramNotificationStatus: 'not_configured' | 'sent' | 'failed' | 'skipped_duplicate';
  telegramNotificationDetail: string | null;
  duplicateSubmissionKey: string | null;
  /** When set, the record is archived (hidden from active inbox) but not deleted. */
  archivedAt?: string | null;
}

/** Persisted shape of `managed/store.json`. */
export interface ManagedData {
  catalogue: CatalogueArtwork[];
  shopListings: ShopListing[];
  profiles: ShippingProfile[];
  invoiceRequests: InvoiceRequest[];
  inquiries: InquiryRecord[];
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


