import type {
  CatalogueArtwork,
  ManageState,
  ManagedData,
  ShopArtwork,
  ShopListing,
} from '@/lib/managed-types';

/**
 * Builds the public shop view by merging each Shop Listing's commercial fields
 * onto its referenced catalogue artwork. Catalogue records are the sole source
 * of titles, descriptions, images, medium, dimensions and year.
 */
export function buildShopArtworks(
  shopListings: ShopListing[],
  catalogue: CatalogueArtwork[],
): ShopArtwork[] {
  const byId = new Map(catalogue.map((work) => [work.id, work]));
  const views: ShopArtwork[] = [];

  for (const listing of shopListings) {
    const work = byId.get(listing.catalogueId);
    if (!work) continue;
    views.push({
      ...work,
      // Sales fields override the catalogue's legacy presentation fields only in /shop.
      forSale: listing.published,
      availability: listing.availability,
      priceUsd: listing.priceUsd,
      priceNgn: listing.priceNgn ?? null,
      priceDisplayNote: listing.priceDisplayNote,
      editionInfo: listing.editionInfo,
      framingNote: listing.framingNote,
      shippingNote: listing.shippingNote,
      listingId: listing.id,
      catalogueId: work.id,
      published: listing.published,
      shippingProfileId: listing.shippingProfileId,
    });
  }
  return views;
}

export function shopArtworksFromState(state: ManageState | ManagedData): ShopArtwork[] {
  return buildShopArtworks(state.shopListings, state.catalogue);
}

/** Shop listings visible in the public shop (explicitly selected and published). */
export function publishedShopArtworks(shopArtworks: ShopArtwork[]): ShopArtwork[] {
  return shopArtworks.filter((work) => work.published);
}
