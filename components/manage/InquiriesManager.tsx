"use client";

import React, { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import type { InquiryRecord, InquiryStatus, InvoiceRequest } from "@/lib/managed-types";
import { INPUT_CLASS, Notice, SECONDARY_BUTTON, SectionHeading } from "@/components/manage/ui";

type Category = "all" | "purchase" | "commission" | "general";

type Row = {
  key: string;
  source: "inquiry" | "invoice_request";
  id: string;
  createdAt: string;
  updatedAt: string;
  category: Exclude<Category, "all">;
  typeLabel: "Purchase Request" | "Commission Enquiry" | "General Studio Enquiry";
  status: InquiryStatus;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  artworkTitle: string | null;
  catalogueReference: string | null;
  provider?: string | null;
  currency?: string | null;
  telegramNotificationStatus?: string | null;
  telegramNotificationDetail?: string | null;
  commissionDetails?: InquiryRecord["commissionDetails"];
  purchaseDetails?: InquiryRecord["purchaseDetails"];
  invoiceItems?: InvoiceRequest["items"];
  totalsNote?: string | null;
};

const STATUS_OPTIONS: Array<{ value: InquiryStatus; label: string }> = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "replied", label: "Replied" },
  { value: "closed", label: "Closed" },
];

function fmtDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

function badgeClass(status: InquiryStatus) {
  switch (status) {
    case "new": return "border-[#7C5A12] bg-[#2A1F08] text-[#FCD34D]";
    case "in_progress": return "border-[#1E3A5F] bg-[#0F1E33] text-[#93C5FD]";
    case "replied": return "border-[#14532D] bg-[#052E16] text-[#86EFAC]";
    case "closed": return "border-[#3A3A37] bg-[#1A1A18] text-[#B8B8B3]";
  }
}

export function InquiriesManager({
  inquiries,
  invoiceRequests,
  configured,
  onRefresh,
  onNotify,
}: {
  inquiries: InquiryRecord[];
  invoiceRequests: InvoiceRequest[];
  configured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (tone: "success" | "error" | "info", message: string) => void;
}) {
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const rows = useMemo<Row[]>(() => {
    const inquiryRows: Row[] = (inquiries ?? []).map((r) => ({
      key: `inq:${r.id}`,
      source: "inquiry",
      id: r.id,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      category: r.type,
      typeLabel: r.typeLabel,
      status: r.status,
      fullName: r.fullName,
      email: r.email,
      phone: r.phone || "",
      subject: r.subject,
      message: r.message,
      artworkTitle: r.artworkTitle ?? null,
      catalogueReference: r.catalogueReference ?? null,
      telegramNotificationStatus: r.telegramNotificationStatus,
      telegramNotificationDetail: r.telegramNotificationDetail,
      commissionDetails: r.commissionDetails,
      purchaseDetails: r.purchaseDetails,
    }));

    const purchaseRows: Row[] = (invoiceRequests ?? []).map((r) => ({
      key: `invreq:${r.id}`,
      source: "invoice_request",
      id: r.id,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      category: "purchase",
      typeLabel: "Purchase Request",
      status: r.inquiryStatus || "new",
      fullName: r.customer.fullName,
      email: r.customer.email,
      phone: r.customer.phone,
      subject: r.items.length === 1 ? r.items[0].title : `Purchase request (${r.items.length} artworks)`,
      message: r.note || "",
      artworkTitle: r.items.length === 1 ? r.items[0].title : r.items.map((i) => i.title).join(", "),
      catalogueReference: r.items.map((i) => i.catalogCode).filter(Boolean).join(", ") || null,
      provider: r.provider,
      currency: r.currency,
      telegramNotificationStatus: r.telegramNotificationStatus,
      telegramNotificationDetail: r.telegramNotificationDetail,
      invoiceItems: r.items,
      totalsNote: r.totalsNote,
    }));

    return [...inquiryRows, ...purchaseRows].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [inquiries, invoiceRequests]);

  const counts = useMemo(() => ({
    all: rows.length,
    purchase: rows.filter((r) => r.category === "purchase").length,
    commission: rows.filter((r) => r.category === "commission").length,
    general: rows.filter((r) => r.category === "general").length,
    new: rows.filter((r) => r.status === "new").length,
  }), [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (category !== "all" && r.category !== category) return false;
      if (!q) return true;
      const hay = [r.fullName, r.email, r.phone, r.subject, r.message, r.artworkTitle || "", r.catalogueReference || "", r.typeLabel, r.id].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [rows, category, query]);

  const setStatus = async (row: Row, status: InquiryStatus) => {
    setBusyKey(row.key);
    try {
      const statusRes = await fetch("/api/manage/auth/status", { cache: "no-store", credentials: "same-origin" });
      const statusData = (await statusRes.json()) as { csrfToken: string | null };
      const url = row.source === "invoice_request"
        ? `/api/manage/invoice-requests/${encodeURIComponent(row.id)}`
        : `/api/manage/inquiries/${encodeURIComponent(row.id)}`;
      const res = await fetch(url, {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          ...(statusData.csrfToken ? { "X-Manage-CSRF": statusData.csrfToken } : {}),
        },
        body: JSON.stringify({ inquiryStatus: status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || "Unable to update inquiry status.");
      await onRefresh();
      onNotify("success", "Inquiry status updated.");
    } catch (error) {
      onNotify("error", error instanceof Error ? error.message : "Unable to update inquiry status.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div id="inquiries" className="space-y-6 scroll-mt-24">
      <SectionHeading
        eyebrow="05 — Inquiries & Messages"
        title="Inquiries & Messages"
        description="Central inbox for customer submissions. Purchase requests, commission enquiries, and general studio enquiries are saved here for review. Telegram notifies you on new submissions; saving never depends on Telegram delivery."
      />

      {!configured && <Notice tone="warning">Connect persistent storage before reviewing live inquiries.</Notice>}

      <div className="flex flex-col lg:flex-row gap-3 lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {([
            ["all", `All (${counts.all})`],
            ["purchase", `Purchase Requests (${counts.purchase})`],
            ["commission", `Commission Enquiries (${counts.commission})`],
            ["general", `General Studio Enquiries (${counts.general})`],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              className={`px-3 py-2 text-[10px] uppercase tracking-[0.14em] border transition-colors ${category === value ? "bg-[#F5F5F3] text-[#0F0F0E] border-[#F5F5F3]" : "border-[#2A2A28] bg-[#141413] text-[#B8B8B3] hover:text-[#F5F5F3]"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="w-full lg:max-w-sm">
          <label className="block text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A] mb-1.5" htmlFor="inquiry-search">Search</label>
          <input id="inquiry-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email, subject, artwork..." className={INPUT_CLASS} />
        </div>
      </div>

      <p className="text-[11px] text-[#8E8E8A]">{counts.new} new / unread by status. Showing {filtered.length} of {rows.length}.</p>

      {filtered.length === 0 ? (
        <div className="border border-[#2A2A28] bg-[#141413] p-6 text-sm text-[#9A9A95]">No inquiries found for this view.</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => {
            const open = openKey === row.key;
            return (
              <article key={row.key} className="border border-[#2A2A28] bg-[#141413]">
                <div className="p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex px-2 py-1 text-[10px] uppercase tracking-[0.12em] border ${badgeClass(row.status)}`}>{row.status.replace("_", " ")}</span>
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">{row.typeLabel}</span>
                      <span className="text-[10px] text-[#7A7A76]">{fmtDate(row.createdAt)}</span>
                    </div>
                    <h3 className="text-sm text-[#F5F5F3] font-medium truncate">{row.fullName} — {row.subject}</h3>
                    <p className="text-xs text-[#9A9A95] truncate">{row.email}{row.phone ? ` · ${row.phone}` : ""}{row.artworkTitle ? ` · ${row.artworkTitle}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]" htmlFor={`inq-status-${row.key}`}>Status</label>
                    <select id={`inq-status-${row.key}`} value={row.status} disabled={busyKey === row.key || !configured} onChange={(e) => setStatus(row, e.target.value as InquiryStatus)} className={`${INPUT_CLASS} max-w-[160px]`}>
                      {STATUS_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                    {busyKey === row.key && <Loader2 className="w-4 h-4 animate-spin text-[#9A9A95]" />}
                    <button type="button" onClick={() => setOpenKey(open ? null : row.key)} className={SECONDARY_BUTTON}>{open ? "Hide" : "Open"}</button>
                  </div>
                </div>
                {open && (
                  <div className="border-t border-[#2A2A28] p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 text-sm">
                    <div className="space-y-2 lg:col-span-1">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Contact</p>
                      <div className="text-[#D0D0CC] space-y-1">
                        <p>{row.fullName}</p>
                        <p><a className="underline underline-offset-4" href={`mailto:${row.email}`}>{row.email}</a></p>
                        <p>{row.phone || "No phone provided"}</p>
                        <p className="text-[#8E8E8A]">Submitted: {fmtDate(row.createdAt)}</p>
                        <p className="text-[#8E8E8A]">Ref: {row.id}</p>
                      </div>
                    </div>
                    <div className="space-y-2 lg:col-span-2">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">Message</p>
                      <p className="text-[#F5F5F3] font-medium">{row.subject}</p>
                      {row.artworkTitle && <p className="text-xs text-[#9A9A95]">Artwork: {row.artworkTitle}{row.catalogueReference ? ` (${row.catalogueReference})` : ""}</p>}
                      {row.provider && <p className="text-xs text-[#9A9A95]">Payment provider: {row.provider === "paypal" ? "PayPal Invoice" : "Raenest Invoice"}{row.currency ? ` · ${row.currency}` : ""}</p>}
                      {row.message && <p className="text-[#D0D0CC] whitespace-pre-wrap leading-relaxed">{row.message}</p>}
                      {row.commissionDetails && (
                        <div className="text-xs text-[#9A9A95] space-y-1">
                          {row.commissionDetails.medium && <p>Medium: {row.commissionDetails.medium}</p>}
                          {row.commissionDetails.dimensions && <p>Dimensions: {row.commissionDetails.dimensions}</p>}
                          {row.commissionDetails.setting && <p>Setting: {row.commissionDetails.setting}</p>}
                          {row.commissionDetails.timeline && <p>Timeline: {row.commissionDetails.timeline}</p>}
                        </div>
                      )}
                      {row.purchaseDetails?.items?.length ? (
                        <div className="text-xs text-[#9A9A95] space-y-1">
                          {row.purchaseDetails.destinationCountry && <p>Destination: {row.purchaseDetails.destinationCountry}</p>}
                          {row.purchaseDetails.totalUsd != null && <p>Estimated total (USD): ${row.purchaseDetails.totalUsd}</p>}
                          <p>Items: {row.purchaseDetails.items.map((i) => `${i.title}${i.catalogCode ? ` (${i.catalogCode})` : ""} x${i.quantity}`).join("; ")}</p>
                        </div>
                      ) : null}
                      {row.invoiceItems?.length ? (
                        <div className="text-xs text-[#9A9A95] space-y-1">
                          <p>Items: {row.invoiceItems.map((i) => `${i.title}${i.catalogCode ? ` (${i.catalogCode})` : ""} x${i.quantity}`).join("; ")}</p>
                          {row.totalsNote && <p>{row.totalsNote}</p>}
                        </div>
                      ) : null}
                      <p className="text-[11px] text-[#8E8E8A]">Telegram: {row.telegramNotificationStatus || "not_configured"}{row.telegramNotificationDetail ? ` (${row.telegramNotificationDetail})` : ""}</p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
