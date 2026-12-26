'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { TERMS_CONSENT_COOKIE, TERMS_CONSENT_STORAGE_KEY, TERMS_VERSION, hasAcceptedTerms } from '@/lib/consent';

interface TermsConsentContextValue {
  hasAccepted: boolean;
  termsVersion: string;
  acceptTerms: () => void;
}

const TermsConsentContext = createContext<TermsConsentContextValue | undefined>(undefined);

function readStoredConsent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const localValue = window.localStorage.getItem(TERMS_CONSENT_STORAGE_KEY);
    if (hasAcceptedTerms(localValue)) return true;
  } catch {
    // Ignore storage read failures and fall back to cookie.
  }

  const cookieMatch = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${TERMS_CONSENT_COOKIE}=`));
  const cookieValue = cookieMatch ? decodeURIComponent(cookieMatch.split('=').slice(1).join('=')) : null;
  return hasAcceptedTerms(cookieValue);
}

function persistConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TERMS_CONSENT_STORAGE_KEY, TERMS_VERSION);
  } catch {
    // Ignore storage write failures; cookie still records acceptance.
  }

  const oneYearSeconds = 60 * 60 * 24 * 365;
  document.cookie = `${TERMS_CONSENT_COOKIE}=${encodeURIComponent(TERMS_VERSION)}; Max-Age=${oneYearSeconds}; Path=/; SameSite=Lax`;
}

export function TermsConsentProvider({
  children,
  initialAccepted = false,
}: {
  children: React.ReactNode;
  initialAccepted?: boolean;
}) {
  // 'checking' avoids flashing the banner for returning visitors whose consent
  // lives in localStorage but whose request did not include a matching cookie.
  const [consentState, setConsentState] = useState<'checking' | 'accepted' | 'required'>(
    initialAccepted ? 'accepted' : 'checking'
  );

  useEffect(() => {
    if (initialAccepted) {
      // Keep storage/cookie in sync when server saw a valid cookie.
      persistConsent();
      return;
    }
    setConsentState(readStoredConsent() ? 'accepted' : 'required');
  }, [initialAccepted]);

  const acceptTerms = useCallback(() => {
    persistConsent();
    setConsentState('accepted');
  }, []);

  const hasAccepted = consentState === 'accepted';
  const showBanner = consentState === 'required';

  const value = useMemo(
    () => ({
      hasAccepted,
      termsVersion: TERMS_VERSION,
      acceptTerms,
    }),
    [hasAccepted, acceptTerms]
  );

  return (
    <TermsConsentContext.Provider value={value}>
      <div className={`flex flex-col flex-1${showBanner ? ' pb-[180px] sm:pb-[140px] lg:pb-[112px]' : ''}`}>
        {children}
      </div>
      {showBanner && <TermsConsentBanner onAccept={acceptTerms} />}
    </TermsConsentContext.Provider>
  );
}

function TermsConsentBanner({ onAccept }: { onAccept: () => void }) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[45] border-t border-[#2A2A28] bg-[#0F0F0E]/96 text-[#F5F5F3] backdrop-blur-sm"
      role="dialog"
      aria-modal="false"
      aria-live="polite"
      aria-label="Website terms and copyright notice"
    >
      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-6 py-4 md:px-10 md:py-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-4xl space-y-2">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
            WEBSITE TERMS &amp; COPYRIGHT NOTICE
          </p>
          <p className="text-sm leading-relaxed text-[#D8D8D3]">
            Welcome to Kpeluola Art. Before exploring our website, please review our Terms &amp; Conditions and Copyright Notice.
          </p>
          <p className="text-sm leading-relaxed text-[#D8D8D3]">
            By selecting &quot;I Agree&quot;, you acknowledge that you have read and accepted these terms.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
          <Link
            href="/terms-and-conditions"
            className="inline-flex min-h-[44px] items-center justify-center border border-[#3A3A37] px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-[#F5F5F3] transition-colors hover:border-[#F5F5F3] hover:bg-[#1A1A18] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5F5F3]"
          >
            Read Full Terms &amp; Conditions
          </Link>
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex min-h-[44px] items-center justify-center bg-[#F5F5F3] px-5 py-2 text-[11px] uppercase tracking-[0.14em] text-[#0F0F0E] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5F5F3]"
          >
            I AGREE
          </button>
        </div>
      </div>
    </div>
  );
}

export function useTermsConsent() {
  const context = useContext(TermsConsentContext);
  if (!context) {
    throw new Error('useTermsConsent must be used within TermsConsentProvider');
  }
  return context;
}
