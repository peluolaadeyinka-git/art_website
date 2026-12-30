import type { Metadata } from 'next';
import { ManageWorkspace } from '@/components/manage/ManageWorkspace';
import { requireManageAccess } from '@/lib/manage-auth';
import { getManagedState } from '@/lib/managed-store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Studio Management Workspace',
  description: 'Private artwork listing and shipping profile workspace.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function ManagePage() {
  const auth = await requireManageAccess();
  if (!auth.ok) return null;

  const initialState = await getManagedState();
  return <ManageWorkspace initialState={initialState} />;
}
