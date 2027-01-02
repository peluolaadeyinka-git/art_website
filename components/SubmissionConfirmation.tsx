'use client';

import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

export function SubmissionConfirmation({
  eyebrow = 'Submission Received',
  title,
  reference,
  message,
  details = [],
  closeLabel = 'Close',
  onClose,
}: {
  eyebrow?: string | null;
  title: string;
  reference?: string | null;
  message: string;
  details?: string[];
  closeLabel?: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#121211] border border-[#2A2A28] p-6 md:p-8 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 shrink-0 inline-flex items-center justify-center border border-[#3A3A37] bg-[#181816] text-[#F5F5F3]">
              <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
            </span>
            <div className="space-y-1">
              {eyebrow ? (
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
                  {eyebrow}
                </p>
              ) : null}
              <h2 className="text-xl md:text-2xl font-light uppercase tracking-wide text-[#F5F5F3] leading-tight">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation"
            className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center border border-[#2E2E2B] text-[#F5F5F3] hover:bg-[#1E1E1C] transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <p className="text-sm text-[#B8B8B3] leading-relaxed">{message}</p>

        {reference && (
          <div className="border border-[#2A2A28] bg-[#181816] px-4 py-3 text-xs text-[#8E8E8A]">
            Reference: <span className="text-[#F5F5F3] font-mono break-all">{reference}</span>
          </div>
        )}

        {details.length > 0 && (
          <ul className="space-y-2 border-t border-[#2A2A28] pt-4 text-xs text-[#9A9A95] leading-relaxed">
            {details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full sm:w-auto min-h-[44px] px-7 py-3 text-[11px] uppercase tracking-[0.14em] font-medium bg-[#F5F5F3] text-[#0F0F0E] hover:bg-white transition-colors"
        >
          {closeLabel}
        </button>
      </div>
    </div>
  );
}

