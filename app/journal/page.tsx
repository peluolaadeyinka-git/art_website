import type { Metadata } from 'next';
import { JournalClient } from '@/components/JournalClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Journal & Updates',
  description: `Exhibition announcements, interviews, media appearances, and studio notes from ${ARTIST_PROFILE.artistName}.`,
};

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ post?: string }>;
}) {
  const params = await searchParams;
  return <JournalClient initialSlug={params.post} />;
}
