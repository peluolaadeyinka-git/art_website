import { NextResponse } from 'next/server';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { requireManageAccess, verifyAuthRequest } from '@/lib/manage-auth';
import { archiveInvoiceRequestRecord, deleteArchivedInvoiceRequestRecord, restoreInvoiceRequestRecord, updateInvoiceRequestInquiryStatus, updateInvoiceRequestStatus } from '@/lib/managed-store';
import type { InquiryStatus, InvoiceRequestStatus } from '@/lib/managed-types';

export const dynamic = 'force-dynamic';

const VALID: InvoiceRequestStatus[] = ['new', 'reviewing', 'invoice_sent', 'paid', 'cancelled'];
const VALID_INQUIRY: InquiryStatus[] = ['new', 'in_progress', 'replied', 'closed'];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireManageAccess();
  if (!auth.ok) return auth.response;
  const csrf = await verifyAuthRequest(request);
  if (!csrf.ok) return csrf.response;
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { status?: InvoiceRequestStatus; inquiryStatus?: InquiryStatus; action?: 'archive' | 'restore' };
    if (body.action === 'archive') {
      const updated = await archiveInvoiceRequestRecord(id);
      return NextResponse.json({ ok: true, request: updated }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (body.action === 'restore') {
      const updated = await restoreInvoiceRequestRecord(id);
      return NextResponse.json({ ok: true, request: updated }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (body.status) {
      if (!VALID.includes(body.status)) return apiError('Invalid status.', 400);
      const updated = await updateInvoiceRequestStatus(id, body.status);
      return NextResponse.json({ ok: true, request: updated }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (body.inquiryStatus) {
      if (!VALID_INQUIRY.includes(body.inquiryStatus)) return apiError('Invalid inquiry status.', 400);
      const updated = await updateInvoiceRequestInquiryStatus(id, body.inquiryStatus);
      return NextResponse.json({ ok: true, request: updated }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return apiError('No valid update provided.', 400);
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
    await deleteArchivedInvoiceRequestRecord(id);
    return NextResponse.json({ ok: true, deleted: true, id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleManageApiError(error);
  }
}
