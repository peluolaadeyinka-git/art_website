import type { Metadata } from 'next';
import { ContactClient } from '@/components/ContactClient';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Contact',
  description: `Studio contact information, social channels, representation, and general enquiries for ${ARTIST_PROFILE.artistName}.`,
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; artwork?: string; catalogCode?: string }>;
}) {
  const params = await searchParams;
  return (
    <ContactClient
      initialSubject={params.subject}
      initialArtwork={params.artwork}
      initialCatalogCode={params.catalogCode}
    />
  );
}
