'use client';

import React, { useRef, useState } from 'react';
import { Download, Loader2, Upload } from 'lucide-react';
import {
  DANGER_BUTTON,
  INPUT_CLASS,
  LABEL_CLASS,
  SECONDARY_BUTTON,
  SectionHeading,
} from '@/components/manage/ui';

const RESTORE_CONFIRMATION = 'RESTORE LIVE DATA';

interface ParsedBackup {
  format?: string;
  exportedAt?: string;
  data?: {
    catalogue?: unknown[];
    shopListings?: unknown[];
    profiles?: unknown[];
    invoiceRequests?: unknown[];
    inquiries?: unknown[];
  };
}

export function BackupManager({
  onNotify,
  onRefresh,
}: {
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
  onRefresh: () => Promise<void> | void;
}) {
  const [downloading, setDownloading] = useState(false);
  const [selected, setSelected] = useState<{
    filename: string;
    payload: unknown;
    summary: string;
  } | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [restoring, setRestoring] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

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

  const selectFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setSelected(null);
    setConfirmation('');
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text()) as ParsedBackup;
      if (
        payload?.format !== 'kpeluola-live-backup-v1' ||
        !Array.isArray(payload.data?.catalogue) ||
        !Array.isArray(payload.data?.shopListings) ||
        !Array.isArray(payload.data?.profiles)
      ) {
        throw new Error('This is not a valid Kpeluola Art live backup file.');
      }
      const ir = Array.isArray(payload.data?.invoiceRequests) ? payload.data?.invoiceRequests.length : 0;
      const iq = Array.isArray(payload.data?.inquiries) ? payload.data?.inquiries.length : 0;
      setSelected({
        filename: file.name,
        payload,
        summary: `${payload.data?.catalogue?.length ?? 0} works, ${payload.data?.shopListings?.length ?? 0} listings, ${payload.data?.profiles?.length ?? 0} profiles, ${ir} invoice requests, ${iq} inquiries`,
      });
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Unable to read backup file.');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const restore = async () => {
    if (!selected || confirmation !== RESTORE_CONFIRMATION) return;
    setRestoring(true);
    try {
      const statusResponse = await fetch('/api/manage/auth/status', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const status = (await statusResponse.json()) as { csrfToken: string | null };
      const response = await fetch('/api/manage/backup/restore', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(status.csrfToken ? { 'X-Manage-CSRF': status.csrfToken } : {}),
        },
        body: JSON.stringify({
          confirmed: true,
          confirmation,
          backup: selected.payload,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Restore was refused.');
      setSelected(null);
      setConfirmation('');
      await onRefresh();
      onNotify(
        'success',
        `Restored ${data.catalogueCount} catalogue works, ${data.shopListingCount} shop listings and ${data.profileCount} shipping profiles.`,
      );
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Restore was refused.');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="04 · Data Protection"
        title="Backup, Snapshot & Restore"
        description="The live Vercel Blob store is the source of truth for artworks, shop listings, prices, shipping profiles and uploaded images. Code deployments never reset or overwrite it. Download a recoverable backup or snapshot here; restoring over live data requires deliberate confirmation."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-[#2A2A28] bg-[#141413] p-5 space-y-4">
          <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#F5F5F3]">
            Export Live Backup / Local Snapshot
          </h3>
          <p className="text-xs text-[#9A9A95] leading-relaxed">
            Saves the current live catalogue, shop listings, shipping profiles and uploaded image
            pathnames as one JSON file. Keep the downloaded copy outside the GitHub project; it
            never contains authentication secrets or recovery codes.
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

        <div className="border border-[#2A2A28] bg-[#141413] p-5 space-y-4">
          <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#F5F5F3]">
            Restore From Backup
          </h3>
          <p className="text-xs text-[#9A9A95] leading-relaxed">
            Replaces only <code className="text-[#D0D0CC]">managed/store.json</code> with the
            selected backup. Uploaded image blobs are never deleted. Backups are never restored
            automatically.
          </p>
          <div>
            <label className={LABEL_CLASS} htmlFor="backup-file">
              Backup JSON File
            </label>
            <input
              id="backup-file"
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              onChange={selectFile}
              className={INPUT_CLASS}
            />
          </div>
          {selected && (
            <div className="border border-[#2A2A28] bg-[#0F0F0E] p-3 space-y-3">
              <p className="text-xs text-[#D0D0CC]">
                {selected.filename} · {selected.summary}
              </p>
              <div>
                <label className={LABEL_CLASS} htmlFor="restore-confirmation">
                  Type {RESTORE_CONFIRMATION} to confirm
                </label>
                <input
                  id="restore-confirmation"
                  type="text"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  placeholder={RESTORE_CONFIRMATION}
                  autoComplete="off"
                  className={INPUT_CLASS}
                />
              </div>
              <button
                type="button"
                onClick={restore}
                disabled={restoring || confirmation !== RESTORE_CONFIRMATION}
                className={DANGER_BUTTON}
              >
                {restoring ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Replace Live Data With Backup
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
