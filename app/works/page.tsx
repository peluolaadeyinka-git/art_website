import type { Metadata } from 'next';
import { WorksGalleryClient } from '@/components/WorksGalleryClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Selected Works',
  description: `Explore selected works from the studio of ${ARTIST_PROFILE.artistName}.`,
};

export default function WorksPage() {
  return <WorksGalleryClient />;
}
