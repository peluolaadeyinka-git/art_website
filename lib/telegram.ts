import 'server-only';

export type TelegramNotifyResult = {
  status: 'not_configured' | 'sent' | 'failed' | 'skipped_duplicate';
  detail: string | null;
};

export type TelegramInquiryKind = 'Purchase Request' | 'Commission Enquiry' | 'General Studio Enquiry';

function getTelegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim() || '';
  return { token, chatId, configured: Boolean(token && chatId) };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function getManageDashboardUrl(request?: Request): string {
  const configured =
    process.env.MANAGE_DASHBOARD_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    '';
  if (configured) {
    return new URL('/manage', configured).toString();
  }
  if (request) {
    const origin = new URL(request.url).origin;
    return new URL('/manage', origin).toString();
  }
  return '/manage';
}

export async function sendTelegramNotification(input: {
  kind: TelegramInquiryKind;
  customerName: string;
  subjectOrArtwork: string;
  submittedAtIso: string;
  manageUrl: string;
  referenceId?: string;
}): Promise<TelegramNotifyResult> {
  const { token, chatId, configured } = getTelegramConfig();
  if (!configured) {
    return {
      status: 'not_configured',
      detail: 'TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID not configured.',
    };
  }

  const submittedAt = new Date(input.submittedAtIso);
  const when = Number.isNaN(submittedAt.getTime())
    ? input.submittedAtIso
    : submittedAt.toUTCString();

  const lines = [
    `<b>New ${escapeHtml(input.kind)}</b>`,
    `<b>Name:</b> ${escapeHtml(truncate(input.customerName || 'Unknown', 120))}`,
    `<b>${input.kind === 'Purchase Request' ? 'Artwork' : 'Subject'}:</b> ${escapeHtml(truncate(input.subjectOrArtwork || 'Not provided', 160))}`,
    `<b>Submitted:</b> ${escapeHtml(when)}`,
    input.referenceId ? `<b>Ref:</b> ${escapeHtml(truncate(input.referenceId, 80))}` : '',
    `<b>Manage:</b> ${escapeHtml(input.manageUrl)}`,
  ].filter(Boolean);

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      cache: 'no-store',
    });

    const data = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
    if (!response.ok || !data?.ok) {
      const detail = data?.description || `Telegram API error (${response.status}).`;
      return { status: 'failed', detail: truncate(detail, 300) };
    }
    return { status: 'sent', detail: null };
  } catch (error) {
    return {
      status: 'failed',
      detail: truncate(error instanceof Error ? error.message : 'Telegram notification failed.', 300),
    };
  }
}
