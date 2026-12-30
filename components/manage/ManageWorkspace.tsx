'use client';

import React, { useCallback, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type { ManageState } from '@/lib/shipping-types';
import { ArtworkManager } from '@/components/manage/ArtworkManager';
import { ProfileManager } from '@/components/manage/ProfileManager';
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

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-12 md:py-16 space-y-12">
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Private Studio Workspace · Noindex · Stage 1 (No Authentication)
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
              Artwork &amp; Shipping Management
            </h1>
            <p className="text-sm text-[#9A9A95] max-w-2xl leading-relaxed">
              Manage shop artwork listings, uploaded images and reusable destination-based shipping
              profiles in one place. Changes are saved to the same persistent store used by the
              public shop.
            </p>
          </div>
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
        </div>
        <p className="text-[11px] text-[#FDE68A] max-w-2xl leading-relaxed">
          This page is not authenticated or protected. Its obscure URL and noindex metadata only
          discourage search indexing — they do not prevent access by anyone who knows the address.
        </p>
      </div>

      {!state.configured && state.storageMessage && (
        <Notice tone="warning">{state.storageMessage}</Notice>
      )}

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

      <ArtworkManager
        artworks={state.artworks}
        profiles={state.profiles}
        configured={state.configured}
        onRefresh={refresh}
        onNotify={notify}
      />

      <div className="border-t border-[#2A2A28] pt-12">
        <ProfileManager
          artworks={state.artworks}
          profiles={state.profiles}
          configured={state.configured}
          onRefresh={refresh}
          onNotify={notify}
        />
      </div>
    </div>
  );
}
