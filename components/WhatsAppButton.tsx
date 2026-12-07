'use client';

import React from 'react';
import { getWhatsAppUrl } from '@/lib/contact';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { useCart } from '@/components/CartProvider';

export function WhatsAppButton() {
  const { isOpen } = useCart();
  const whatsappUrl = getWhatsAppUrl();

  if (!whatsappUrl || isOpen) return null;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Kpeluola Art on WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 inline-flex items-center gap-2.5 min-h-[44px] pl-2 pr-3.5 py-1.5 bg-[#141413] border border-[#2E2E2B] text-[#F5F5F3] shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:border-[#25D366]/60 hover:bg-[#181816] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
    >
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366]">
        <WhatsAppIcon className="h-4 w-4 text-[#0F0F0E]" />
      </span>
      <span className="text-[10px] uppercase tracking-[0.16em]">WhatsApp</span>
    </a>
  );
}
