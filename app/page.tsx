import React from 'react';
import { HomeClient } from '@/components/HomeClient';
import { getManagedState } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { catalogue } = await getManagedState();
  return <HomeClient artworks={catalogue} />;
}
