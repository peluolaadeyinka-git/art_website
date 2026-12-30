import type { Metadata } from 'next';
import { AuthScreen } from '@/components/manage/AuthScreen';
import { ManageWorkspace } from '@/components/manage/ManageWorkspace';
import { getAuthStatus, requireManageAccess } from '@/lib/manage-auth';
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
  if (!auth.ok) {
    // Server-side gate: no workspace data, catalogue or shipping state is loaded
    // or sent to the browser until a valid authenticated session exists.
    const { status } = await getAuthStatus();
    return <AuthScreen initialStatus={{ ...status, csrfToken: null }} />;
  }

  const initialState = await getManagedState({ strict: true });
  return <ManageWorkspace initialState={initialState} />;
}
