import type { Metadata } from 'next';
import { ExhibitionsClient } from '@/components/ExhibitionsClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Exhibitions',
  description: `Documented solo and group exhibitions by ${ARTIST_PROFILE.artistName} in Nigeria and Ghana, 1987–2004.`,
};

export default function ExhibitionsPage() {
  return <ExhibitionsClient />;
}
