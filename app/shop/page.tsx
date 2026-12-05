import type { Metadata } from 'next';
import { ShopClient } from '@/components/ShopClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Shop Available Works',
  description: `Acquire demonstration paintings, works on paper, and signed limited editions from ${ARTIST_PROFILE.artistName}.`,
};

export default function ShopPage() {
  return <ShopClient />;
}
