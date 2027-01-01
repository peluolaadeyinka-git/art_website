import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { apiError, handleManageApiError } from '@/lib/api-helpers';
import { createInquiryRecord, updateInquiryTelegramOutcome } from '@/lib/managed-store';
import { getManageDashboardUrl, sendTelegramNotification } from '@/lib/telegram';
import type { InquiryType } from '@/lib/managed-types';

export const dynamic = 'force-dynamic';

function clean(value: unknown, max = 2000): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const type: InquiryType | null =
      body.type === 'commission' ? 'commission' : body.type === 'general' ? 'general' : body.type === 'purchase' ? 'purchase' : null;
    if (!type) return apiError('Invalid inquiry type.', 400);

    const fullName = clean(body.fullName, 120);
    const email = clean(body.email, 200).toLowerCase();
    const phone = clean(body.phone, 60);
    const subject = clean(body.subject, 200);
    const message = clean(body.message, 5000);
    const artworkTitle = clean(body.artworkTitle, 200) || null;
    const catalogueReference = clean(body.catalogueReference, 120) || null;

    if (!fullName) return apiError('Full name is required.', 400);
    if (!email || !isEmail(email)) return apiError('A valid email address is required.', 400);
    if (!subject) return apiError('Subject is required.', 400);
    if (!message) return apiError('Message is required.', 400);

    const commissionDetails = type === 'commission'
      ? {
          medium: clean(body.medium, 120) || undefined,
          dimensions: clean(body.dimensions, 120) || undefined,
          setting: clean(body.setting, 120) || undefined,
          timeline: clean(body.timeline, 120) || undefined,
        }
      : null;

    const purchaseDetails = type === 'purchase'
      ? {
          destinationCountry: clean(body.destinationCountry, 120) || undefined,
          itemCount: Array.isArray(body.items) ? body.items.length : undefined,
          totalUsd: typeof body.totalUsd === 'number' && Number.isFinite(body.totalUsd) ? body.totalUsd : null,
          items: Array.isArray(body.items)
            ? body.items.slice(0, 50).map((item) => {
                const it = (item && typeof item === 'object') ? (item as Record<string, unknown>) : {};
                return {
                  title: clean(it.title, 200),
                  catalogCode: clean(it.catalogCode, 120) || null,
                  quantity: Math.max(1, Math.min(99, Number(it.quantity) || 1)),
                };
              }).filter((i) => i.title)
            : undefined,
        }
      : null;

    // Exact public-facing labels used on the website.
    const typeLabel = type === 'commission'
      ? 'Commission Enquiry'
      : type === 'purchase'
        ? 'Purchase Request'
        : 'General Studio Enquiry';

    const duplicateSubmissionKey = createHash('sha256')
      .update(JSON.stringify({ type, email, fullName: fullName.toLowerCase(), subject: subject.toLowerCase(), message: message.slice(0, 500) }))
      .digest('hex');

    const { record, duplicate } = await createInquiryRecord({
      type,
      typeLabel,
      fullName,
      email,
      phone,
      subject,
      message,
      artworkTitle,
      catalogueReference,
      commissionDetails,
      purchaseDetails,
      duplicateSubmissionKey,
      telegramNotificationStatus: 'not_configured',
      telegramNotificationDetail: null,
    });

    let telegram = { status: record.telegramNotificationStatus, detail: record.telegramNotificationDetail } as {
      status: 'not_configured' | 'sent' | 'failed' | 'skipped_duplicate';
      detail: string | null;
    };
    if (duplicate) {
      telegram = { status: 'skipped_duplicate', detail: 'Duplicate submission detected; notification not resent.' };
    } else {
      telegram = await sendTelegramNotification({
        kind: typeLabel,
        customerName: record.fullName,
        subjectOrArtwork: record.artworkTitle || record.subject,
        submittedAtIso: record.createdAt,
        manageUrl: getManageDashboardUrl(request),
        referenceId: record.id,
      });
      try {
        await updateInquiryTelegramOutcome(record.id, telegram.status, telegram.detail);
      } catch {
        // Submission is already safely stored; telegram outcome update is best-effort.
      }
    }

    return NextResponse.json({
      ok: true,
      inquiryId: record.id,
      duplicate,
      telegramStatus: telegram.status,
      message: duplicate
        ? 'Your inquiry has already been received. The studio will review it and respond.'
        : 'Your inquiry has been received. The studio will review it and respond.',
    }, { status: duplicate ? 200 : 201 });
  } catch (error) {
    return handleManageApiError(error);
  }
}
