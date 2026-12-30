import type { Metadata } from 'next';
import { ShopClient } from '@/components/ShopClient';
import { ARTIST_PROFILE } from '@/data/artist';
import { getManagedState } from '@/lib/managed-store';
import { shopArtworksFromState } from '@/lib/shop-view';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop Available Works',
  description: `Selected works, original paintings and editions from ${ARTIST_PROFILE.artistName}.`,
};

export default async function ShopPage() {
  const state = await getManagedState();
  return <ShopClient artworks={shopArtworksFromState(state)} />;
}
