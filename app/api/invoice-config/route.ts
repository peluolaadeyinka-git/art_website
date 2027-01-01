import { NextResponse } from 'next/server';
import { getPublicInvoiceConfig } from '@/lib/invoice';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getPublicInvoiceConfig(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
