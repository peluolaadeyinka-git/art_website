import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { requireManageAccess, verifyAuthRequest } from '@/lib/manage-auth';
import { archiveInquiryRecord, deleteArchivedInquiryRecord, restoreInquiryRecord, updateInquiryStatus } from '@/lib/managed-store';
import type { InquiryStatus } from '@/lib/managed-types';

export const dynamic = 'force-dynamic';
const VALID: InquiryStatus[] = ['new', 'in_progress', 'replied', 'closed'];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { status?: InquiryStatus; action?: 'archive' | 'restore' };
    if (body.action === 'archive') {
      const updated = await archiveInquiryRecord(id);
      return NextResponse.json({ ok: true, inquiry: updated }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (body.action === 'restore') {
      const updated = await restoreInquiryRecord(id);
      return NextResponse.json({ ok: true, inquiry: updated }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const status = body.status;
    if (!status || !VALID.includes(status)) return apiError('Invalid status.', 400);
    const updated = await updateInquiryStatus(id, status);
    return NextResponse.json({ ok: true, inquiry: updated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleManageApiError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  try {
    const { id } = await context.params;
    await deleteArchivedInquiryRecord(id);
    return NextResponse.json({ ok: true, deleted: true, id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleManageApiError(error);
  }
}
