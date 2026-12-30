import type { Metadata } from 'next';
import { WorksGalleryClient } from '@/components/WorksGalleryClient';
import { ARTIST_PROFILE } from '@/data/artist';
import { getManagedState } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Selected Works',
  description: `Explore selected works from the studio of ${ARTIST_PROFILE.artistName}.`,
};

export default async function WorksPage() {
  const { catalogue } = await getManagedState();
  return <WorksGalleryClient artworks={catalogue} />;
}
