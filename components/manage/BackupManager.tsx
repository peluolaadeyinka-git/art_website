'use client';

import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { SECONDARY_BUTTON, SectionHeading } from '@/components/manage/ui';

export function BackupManager({
  onNotify,
}: {
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
}) {
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      const response = await fetch('/api/manage/backup', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Unable to export live data.');
      }
      const blob = await response.blob();
      const disposition = response.headers.get('Content-Disposition') ?? '';
      const match = /filename="([^"]+)"/.exec(disposition);
      const filename = match?.[1] ?? 'kpeluola-live-backup.json';
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      onNotify('success', `Live backup saved as ${filename}.`);
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Unable to export live data.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="04 · Data Protection"
        title="Backup & Local Snapshot"
        description="Export the current live Blob store and uploaded image references as a single recoverable JSON file. Deployments never overwrite this data; keep the downloaded copy somewhere safe."
      />
      <div className="border border-[#2A2A28] bg-[#141413] p-5 space-y-4">
        <p className="text-xs text-[#9A9A95] leading-relaxed max-w-2xl">
          The exported file contains the live artwork catalogue, shop listings, shipping profiles
          and the list of uploaded image pathnames. It can be kept as a backup or used as a
          snapshot for local development. It never contains authentication secrets or recovery
          codes.
        </p>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className={SECONDARY_BUTTON}
        >
          {downloading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          Download Live Backup
        </button>
      </div>
    </div>
  );
}
