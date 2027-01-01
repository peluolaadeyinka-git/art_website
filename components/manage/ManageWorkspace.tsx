'use client';

import React, { useCallback, useState } from 'react';
import { Loader2, LogOut, RefreshCw } from 'lucide-react';
import type { ManageState } from '@/lib/managed-types';
import { shopArtworksFromState } from '@/lib/shop-view';
import { CatalogueManager } from '@/components/manage/CatalogueManager';
import { ShopListingManager } from '@/components/manage/ShopListingManager';
import { ProfileManager } from '@/components/manage/ProfileManager';
import { BackupManager } from '@/components/manage/BackupManager';
import { InvoiceRequestsManager } from '@/components/manage/InvoiceRequestsManager';
import { InquiriesManager } from '@/components/manage/InquiriesManager';
import { Notice, SECONDARY_BUTTON } from '@/components/manage/ui';

interface Feedback {
  tone: 'success' | 'error' | 'info';
  message: string;
}

export function ManageWorkspace({ initialState }: { initialState: ManageState }) {
  const [state, setState] = useState<ManageState>(initialState);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await fetch('/api/manage/state', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to reload management data.');
      setState(data as ManageState);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reload data.';
      setFeedback({ tone: 'error', message });
    } finally {
      setRefreshing(false);
    }
  }, []);

  const notify = useCallback((tone: Feedback['tone'], message: string) => {
    setFeedback({ tone, message });
  }, []);

  const logout = useCallback(async () => {
    setRefreshing(true);
    try {
      const statusResponse = await fetch('/api/manage/auth/status', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const status = (await statusResponse.json()) as { csrfToken: string | null };
      const response = await fetch('/api/manage/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(status.csrfToken ? { 'X-Manage-CSRF': status.csrfToken } : {}),
        },
        body: '{}',
      });
      if (!response.ok) throw new Error('Unable to end your session.');
      window.location.replace('/manage');
    } catch (error) {
      setFeedback({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Unable to end your session.',
      });
      setRefreshing(false);
    }
  }, []);

  const shopArtworks = shopArtworksFromState(state);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-12 md:py-16 space-y-12">
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Private Studio Workspace · Noindex · Google Authenticator Protected
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
              Catalogue &amp; Shop Management
            </h1>
            <p className="text-sm text-[#9A9A95] max-w-2xl leading-relaxed">
              The Artwork Catalogue documents the complete collection shown across the website.
              Shop Management separately controls the selected subset displayed in the public shop,
              including sale prices, availability and shipping profiles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className={SECONDARY_BUTTON}
            >
              {refreshing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Reload Data
            </button>
            <button type="button" onClick={logout} className={SECONDARY_BUTTON}>
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <nav
          aria-label="Management sections"
          className="flex flex-wrap items-center gap-2 pt-2"
        >
          {[
            { href: '#artwork-catalogue', label: '01 - Artwork Catalogue' },
            { href: '#shop-management', label: '02 - Shop Management' },
            { href: '#shipping-profiles', label: '03 - Shipping Profiles' },
            { href: '#backup-restore', label: '04 - Backup & Snapshot' },
            { href: '#inquiries', label: '05 - Inquiries & Messages' },
            { href: '#invoice-requests', label: '06 - Purchase / Invoice Requests' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3 py-2 text-[10px] uppercase tracking-[0.14em] border border-[#2A2A28] bg-[#141413] text-[#B8B8B3] hover:text-[#F5F5F3] hover:border-[#555552] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <p className="text-[11px] text-[#8E8E8A] max-w-2xl leading-relaxed">
          Access is protected server-side with Google Authenticator. Sign out when finished; no
          authentication credentials are stored in the browser.
        </p>
      </div>

      {state.storageMessage && <Notice tone="warning">{state.storageMessage}</Notice>}

      {feedback && (
        <Notice tone={feedback.tone}>
          <div className="flex items-start justify-between gap-4">
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[11px] uppercase tracking-[0.12em] underline underline-offset-4 shrink-0"
            >
              Dismiss
            </button>
          </div>
        </Notice>
      )}

      <CatalogueManager
        catalogue={state.catalogue}
        shopArtworks={shopArtworks}
        configured={state.configured}
        onRefresh={refresh}
        onNotify={notify}
      />

      <div className="border-t border-[#2A2A28] pt-12">
        <ShopListingManager
          catalogue={state.catalogue}
          listings={state.shopListings}
          shopArtworks={shopArtworks}
          profiles={state.profiles}
          configured={state.configured}
          onRefresh={refresh}
          onNotify={notify}
        />
      </div>

      <div className="border-t border-[#2A2A28] pt-12">
        <ProfileManager
          shopArtworks={shopArtworks}
          profiles={state.profiles}
          configured={state.configured}
          onRefresh={refresh}
          onNotify={notify}
        />
      </div>

      <div id="backup-restore" className="border-t border-[#2A2A28] pt-12">
        <BackupManager onNotify={notify} onRefresh={refresh} />
      </div>

      <div className="border-t border-[#2A2A28] pt-12">
        <InquiriesManager
          inquiries={state.inquiries ?? []}
          invoiceRequests={state.invoiceRequests ?? []}
          configured={state.configured}
          onRefresh={refresh}
          onNotify={notify}
        />
      </div>

      <div id="invoice-requests" className="border-t border-[#2A2A28] pt-12 scroll-mt-24">
        <InvoiceRequestsManager
          requests={state.invoiceRequests ?? []}
          configured={state.configured}
          onRefresh={refresh}
          onNotify={notify}
        />
      </div>
    </div>
  );
}
