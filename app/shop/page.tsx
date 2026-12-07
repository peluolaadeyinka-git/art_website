import type { Metadata } from 'next';
import { ShopClient } from '@/components/ShopClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Shop Available Works',
  description: `Selected works, original paintings and editions from ${ARTIST_PROFILE.artistName}.`,
};

export default function ShopPage() {
  return <ShopClient />;
}
