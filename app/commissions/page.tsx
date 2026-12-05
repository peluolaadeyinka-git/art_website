import type { Metadata } from 'next';
import { CommissionsClient } from '@/components/CommissionsClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Commissions',
  description: `Request a personalised or site-specific commissioned artwork from ${ARTIST_PROFILE.artistName}.`,
};

export default function CommissionsPage() {
  return <CommissionsClient />;
}
