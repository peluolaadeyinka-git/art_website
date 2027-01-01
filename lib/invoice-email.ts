import type { InvoiceRequest } from '@/lib/managed-types';

export type EmailResult = { status: 'not_configured' | 'sent' | 'failed'; detail: string | null };

export async function sendInvoiceRequestConfirmation(request: InvoiceRequest): Promise<EmailResult> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.INVOICE_FROM_EMAIL || user;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  if (!host || !from) {
    return { status: 'not_configured', detail: 'SMTP_HOST/INVOICE_FROM_EMAIL not configured.' };
  }

  try {
    const nodemailer = await import('nodemailer');
    const nm: any = (nodemailer as any).default ?? nodemailer;
    const transporter = nm.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });

    const items = request.items
      .map(
        (item) =>
          `- ${item.title}${item.catalogCode ? ` (${item.catalogCode})` : ''} x${item.quantity}${item.unitPriceUsd != null ? ` — USD ${item.unitPriceUsd}` : ''}`,
      )
      .join('\n');

    const subject = `Invoice request received — ${request.id}`;
    const text = [
      `Dear ${request.customer.fullName},`,
      '',
      `Thank you for your purchase request with K Peluola Art. We have received your invoice request (${request.id}).`,
      '',
      `Status: Awaiting studio review`,
      `Selected payment provider: ${request.provider === 'paypal' ? 'PayPal Invoice' : 'Raenest Invoice'}`,
      `Preferred invoice currency: ${request.currency}`,
      '',
      'Requested artwork(s):',
      items || '- (no items)',
      '',
      request.estimatedTotalSelectedCurrency != null
        ? `Estimated total (${request.currency}): ${request.estimatedTotalSelectedCurrency.toFixed(2)}`
        : request.estimatedTotalUsd != null
          ? `Estimated total (USD): ${request.estimatedTotalUsd.toFixed(2)}`
          : 'Estimated total: To be confirmed by the studio',
      request.totalsNote ? `Note: ${request.totalsNote}` : '',
      '',
      'This confirms we received your request only. The studio will review availability, shipping and final pricing, then manually issue your invoice through the selected provider. No payment has been taken, no invoice has been sent automatically, and the artwork is not marked sold until payment is confirmed by the studio.',
      '',
      'K Peluola Art',
    ]
      .filter(Boolean)
      .join('\n');

    await transporter.sendMail({
      from,
      to: request.customer.email,
      replyTo: process.env.INVOICE_REPLY_TO_EMAIL || from,
      subject,
      text,
    });
    return { status: 'sent', detail: null };
  } catch (error) {
    return { status: 'failed', detail: error instanceof Error ? error.message.slice(0, 300) : 'Email send failed.' };
  }
}
