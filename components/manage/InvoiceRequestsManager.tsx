'use client';

import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { InvoiceRequest, InvoiceRequestStatus } from '@/lib/managed-types';
import { INPUT_CLASS, Notice, SECONDARY_BUTTON, SectionHeading } from '@/components/manage/ui';

const STATUS_OPTIONS: Array<{ value: InvoiceRequestStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'invoice_sent', label: 'Invoice Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

function fmtUsd(value: number | null): string {
  if (value == null) return 'To confirm';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);
}

function fmtSelected(value: number | null, currency: string): string {
  if (value == null) return 'To confirm';
  const locale = currency === 'EUR' ? 'en-IE' : currency === 'GBP' ? 'en-GB' : 'en-US';
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
}

export function InvoiceRequestsManager({
  requests,
  configured,
  onRefresh,
  onNotify,
}: {
  requests: InvoiceRequest[];
  configured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const setStatus = async (id: string, status: InvoiceRequestStatus) => {
    setBusyId(id);
    try {
      const statusRes = await fetch('/api/manage/auth/status', { cache: 'no-store', credentials: 'same-origin' });
      const statusData = (await statusRes.json()) as { csrfToken: string | null };
      const res = await fetch(`/api/manage/invoice-requests/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(statusData.csrfToken ? { 'X-Manage-CSRF': statusData.csrfToken } : {}),
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Unable to update request status.');
      await onRefresh();
      onNotify('success', 'Invoice request status updated.');
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Unable to update request status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="06 — Purchase / Invoice Requests"
        title="Invoice Requests"
        description="Manual mode: review collector requests, confirm availability/shipping/final amount, then manually create and send the invoice in PayPal or Raenest. Requests do not mark artworks sold and no payment/invoice is sent automatically."
      />

      {!configured && (
        <Notice tone="warning">Connect persistent storage before reviewing live invoice requests.</Notice>
      )}

      {requests.length === 0 ? (
        <div className="border border-[#2A2A28] bg-[#141413] p-6 text-sm text-[#9A9A95]">
          No invoice requests yet.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <article key={req.id} className="border border-[#2A2A28] bg-[#141413] p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">
                    {new Date(req.createdAt).toLocaleString()} · {req.id}
                  </p>
                  <h3 className="text-base text-[#F5F5F3] font-light uppercase tracking-wide">
                    {req.customer.fullName} — {req.provider === 'paypal' ? 'PayPal Invoice' : 'Raenest Invoice'} ({req.currency})
                  </h3>
                  <p className="text-xs text-[#9A9A95]">
                    {req.customer.email} · {req.customer.phone}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]" htmlFor={`status-${req.id}`}>Status</label>
                  <select
                    id={`status-${req.id}`}
                    value={req.status}
                    disabled={busyId === req.id || !configured}
                    onChange={(e) => setStatus(req.id, e.target.value as InvoiceRequestStatus)}
                    className={`${INPUT_CLASS} max-w-[180px]`}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  {busyId === req.id && <Loader2 className="w-4 h-4 animate-spin text-[#9A9A95]" />}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-sm">
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Shipping Address</p>
                  <div className="text-[#D0D0CC] leading-relaxed">
                    <p>{req.customer.fullName}</p>
                    <p>{req.customer.addressLine1}</p>
                    {req.customer.addressLine2 && <p>{req.customer.addressLine2}</p>}
                    <p>{[req.customer.city, req.customer.region, req.customer.postalCode].filter(Boolean).join(', ')}</p>
                    <p>{req.customer.country}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Billing Address</p>
                  <div className="text-[#D0D0CC] leading-relaxed">
                    {req.billingSameAsShipping || !req.billingAddress ? (
                      <p>Same as shipping address.</p>
                    ) : (
                      <>
                        <p>{req.billingAddress.fullName}</p>
                        <p>{req.billingAddress.addressLine1}</p>
                        {req.billingAddress.addressLine2 && <p>{req.billingAddress.addressLine2}</p>}
                        <p>{[req.billingAddress.city, req.billingAddress.region, req.billingAddress.postalCode].filter(Boolean).join(', ')}</p>
                        <p>{req.billingAddress.country}</p>
                        <p className="text-[#9A9A95]">{req.billingAddress.email} · {req.billingAddress.phone}</p>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Totals / Manual Invoicing</p>
                  <div className="text-[#D0D0CC] space-y-1">
                    <p>Artwork: {fmtSelected(req.artworkSubtotalSelectedCurrency, req.currency)} <span className="text-[#8E8E8A]">({fmtUsd(req.artworkSubtotalUsd)} USD)</span></p>
                    <p>Shipping: {fmtSelected(req.shippingTotalSelectedCurrency, req.currency)} <span className="text-[#8E8E8A]">({fmtUsd(req.shippingTotalUsd)} USD)</span></p>
                    <p className="text-[#F5F5F3]">Estimated total: {fmtSelected(req.estimatedTotalSelectedCurrency, req.currency)}</p>
                    <p className="text-[11px] text-[#8E8E8A] leading-relaxed">{req.totalsNote}</p>
                    <p className="text-[11px] text-[#8E8E8A]">Mode: {req.invoiceMode === 'automatic' ? 'Automatic (disabled)' : 'Manual review required'}</p>
                    <p className="text-[11px] text-[#8E8E8A]">Provider reference: {req.providerInvoiceReference || 'Not issued (manual)'}</p>
                    <p className="text-[11px] text-[#8E8E8A]">Payment status: {req.providerPaymentStatus || 'not_invoiced'}</p>
                    <p className="text-[11px] text-[#8E8E8A]">Confirmation email: {req.confirmationEmailStatus}{req.confirmationEmailDetail ? ` (${req.confirmationEmailDetail})` : ''}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Requested Artwork(s)</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#2A2A28] text-[#8E8E8A] uppercase tracking-[0.12em]">
                        <th className="py-2 pr-3 font-medium">Work</th>
                        <th className="py-2 pr-3 font-medium">Ref</th>
                        <th className="py-2 pr-3 font-medium">Qty</th>
                        <th className="py-2 pr-3 font-medium">USD Price</th>
                        <th className="py-2 pr-3 font-medium">Shipping</th>
                        <th className="py-2 font-medium">Availability</th>
                      </tr>
                    </thead>
                    <tbody>
                      {req.items.map((item, idx) => (
                        <tr key={`${req.id}-${idx}`} className="border-b border-[#1F1F1D] text-[#D0D0CC] align-top">
                          <td className="py-2 pr-3">
                            <p className="text-[#F5F5F3]">{item.title}</p>
                            <p className="text-[#8E8E8A]">{[item.medium, item.dimensions, item.year].filter(Boolean).join(' · ')}</p>
                            {item.editionInfo ? <p className="text-[#8E8E8A]">Edition: {item.editionInfo}</p> : null}
                          </td>
                          <td className="py-2 pr-3">{item.catalogCode || '—'}</td>
                          <td className="py-2 pr-3">{item.quantity}</td>
                          <td className="py-2 pr-3">{fmtUsd(item.unitPriceUsd)}</td>
                          <td className="py-2 pr-3">
                            <p>{item.shippingQuoteStatus === 'fixed' ? fmtUsd(item.shippingAmountUsd) : item.shippingQuoteStatus === 'custom_quote' ? 'Custom quote' : 'Unavailable'}</p>
                            <p className="text-[#8E8E8A]">{item.shippingProfileName || item.shippingQuoteLabel || '—'}</p>
                          </td>
                          <td className="py-2">{item.availability}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {req.note && (
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Customer Note</p>
                  <p className="text-sm text-[#D0D0CC] whitespace-pre-wrap">{req.note}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
