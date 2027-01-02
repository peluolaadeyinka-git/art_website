'use client';

import React, { useId, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export const INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3] disabled:opacity-50';

export const LABEL_CLASS =
  'block text-[10px] uppercase tracking-[0.14em] text-[#9A9A95] mb-1.5';

export const PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-2 min-h-[40px] px-5 py-2.5 bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export const SECONDARY_BUTTON =
  'inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2.5 border border-[#383835] text-[#F5F5F3] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#1E1E1C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export const DANGER_BUTTON =
  'inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2.5 border border-[#7F1D1D] bg-[#450A0A] text-[#FCA5A5] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#5C0F0F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export function Notice({
  tone,
  children,
}: {
  tone: 'success' | 'error' | 'info' | 'warning';
  children: React.ReactNode;
}) {
  const styles = {
    success: 'border-[#2F5D3A] bg-[#122117] text-[#BBF7D0]',
    error: 'border-[#7F1D1D] bg-[#450A0A] text-[#FCA5A5]',
    info: 'border-[#2A2A28] bg-[#181816] text-[#B8B8B3]',
    warning: 'border-[#78551B] bg-[#2A1F0E] text-[#FDE68A]',
  };
  return (
    <div className={`border px-4 py-3 text-xs leading-relaxed ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-2 max-w-2xl">
      <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">{eyebrow}</p>
      <h2 className="text-2xl md:text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
        {title}
      </h2>
      <p className="text-sm text-[#9A9A95] leading-relaxed">{description}</p>
    </div>
  );
}

export function CollapsibleSection({
  title,
  count,
  defaultOpen = true,
  children,
  className = '',
  titleClassName = 'text-lg font-light uppercase tracking-wide text-[#F5F5F3]',
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
  titleClassName?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  const label = typeof count === 'number' ? `${title} (${count})` : title;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={contentId}
        className="w-full flex items-center justify-between gap-3 text-left group"
      >
        <span className={titleClassName}>{label}</span>
        <span className="shrink-0 text-[#9A9A95] group-hover:text-[#F5F5F3] transition-colors" aria-hidden="true">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
      </button>
      {open && (
        <div id={contentId} className="mt-5">
          {children}
        </div>
      )}
    </div>
  );
}




