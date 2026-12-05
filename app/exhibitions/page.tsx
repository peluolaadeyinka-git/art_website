import type { Metadata } from 'next';
import { ExhibitionsClient } from '@/components/ExhibitionsClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Exhibitions',
  description: `Upcoming, current, and archival solo and group exhibitions by ${ARTIST_PROFILE.artistName}.`,
};

export default function ExhibitionsPage() {
  return <ExhibitionsClient />;
}
