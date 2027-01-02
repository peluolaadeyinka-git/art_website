'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SHIPPING_COUNTRIES, SHIPPING_REGIONS, countryName } from '@/lib/shipping-countries';
import { calculateShippingQuote } from '@/lib/shipping-rates';
import type { DestinationRate, ProfileFormValues, ShippingProfile } from '@/lib/shipping-types';
import type { ShopArtwork } from '@/lib/managed-types';
import { SearchableSelect } from '@/components/manage/SearchableSelect';
import {
  DANGER_BUTTON,
  INPUT_CLASS,
  LABEL_CLASS,
  Notice,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  SectionHeading,
  CollapsibleSection,
} from '@/components/manage/ui';

interface ProfileManagerProps {
  shopArtworks: ShopArtwork[];
  profiles: ShippingProfile[];
  configured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
}

interface EditableRate {
  id: string;
  code: string;
  amountUsd: string;
  amountNgn?: string;
  customQuoteRequired: boolean;
}

function blankProfile(): ProfileFormValues {
  return {
    name: '',
    description: '',
    active: true,
    restOfWorldAmount: '',
    restOfWorldCustomQuote: true,
    regionalRates: [],
    countryRates: [],
  };
}

function profileToForm(profile: ShippingProfile): ProfileFormValues {
  const row = profile.rates.find((rate) => rate.scope === 'rest_of_world');
  return {
    id: profile.id,
    name: profile.name,
    description: profile.description,
    active: profile.active,
    restOfWorldAmount: row?.amountUsd != null ? String(row.amountUsd) : '',
    restOfWorldCustomQuote: row?.customQuoteRequired ?? true,
    regionalRates: profile.rates
      .filter((rate) => rate.scope === 'region')
      .map((rate) => ({
        id: rate.id,
        code: String(rate.code),
        amountUsd: rate.amountUsd != null ? String(rate.amountUsd) : '',
        customQuoteRequired: rate.customQuoteRequired,
      })),
    countryRates: profile.rates
      .filter((rate) => rate.scope === 'country')
      .map((rate) => ({
        id: rate.id,
        code: String(rate.code),
        amountUsd: rate.amountUsd != null ? String(rate.amountUsd) : '',
        amountNgn: rate.amountNgn != null ? String(rate.amountNgn) : '',
        customQuoteRequired: rate.customQuoteRequired,
      })),
  };
}

function formToPayload(form: ProfileFormValues) {
  const rates: DestinationRate[] = [
    {
      id: 'rate-row',
      scope: 'rest_of_world',
      code: 'ROW',
      amountUsd: form.restOfWorldCustomQuote || form.restOfWorldAmount === ''
        ? null
        : Number(form.restOfWorldAmount),
      customQuoteRequired:
        form.restOfWorldCustomQuote || form.restOfWorldAmount === '',
    },
    ...form.regionalRates.map((rate) => ({
      id: rate.id,
      scope: 'region' as const,
      code: rate.code,
      amountUsd: rate.customQuoteRequired || rate.amountUsd === '' ? null : Number(rate.amountUsd),
      customQuoteRequired: rate.customQuoteRequired || rate.amountUsd === '',
    })),
    ...form.countryRates.map((rate) => {
      const amountUsd = rate.customQuoteRequired || rate.amountUsd === '' ? null : Number(rate.amountUsd);
      const amountNgnRaw = (rate.amountNgn || '').trim();
      const amountNgn = amountNgnRaw === '' ? null : Number(amountNgnRaw);
      const isNigeria = rate.code === 'NG';
      // For Nigeria, a fixed NGN amount can satisfy the quote; USD remains the international base when provided.
      const customQuoteRequired = isNigeria
        ? rate.customQuoteRequired || (amountUsd === null && amountNgn === null)
        : rate.customQuoteRequired || amountUsd === null;
      return {
        id: rate.id,
        scope: 'country' as const,
        code: rate.code,
        amountUsd,
        ...(isNigeria && amountNgn !== null ? { amountNgn } : {}),
        customQuoteRequired,
      };
    }),
  ];
  return {
    name: form.name,
    description: form.description,
    active: form.active,
    rates,
  };
}

export function ProfileManager({
  shopArtworks,
  profiles,
  configured,
  onRefresh,
  onNotify,
}: ProfileManagerProps) {
  const [form, setForm] = useState<ProfileFormValues>(blankProfile);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewCountry, setPreviewCountry] = useState('US');
  const [viewingAssignedId, setViewingAssignedId] = useState<string | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState<{
    profileName: string;
    listings: Array<{ id: string; title: string; catalogCode: string }>;
  } | null>(null);

  const countryOptions = useMemo(
    () =>
      SHIPPING_COUNTRIES.map((country) => ({
        value: country.code,
        label: country.name,
        sublabel: country.code,
      })),
    [],
  );
  const regionOptions = useMemo(
    () => SHIPPING_REGIONS.map((region) => ({ value: region.id, label: region.label })),
    [],
  );
  const usedCountryCodes = useMemo(
    () => new Set(form.countryRates.map((rate) => rate.code)),
    [form.countryRates],
  );
  const usedRegionCodes = useMemo(
    () => new Set(form.regionalRates.map((rate) => rate.code)),
    [form.regionalRates],
  );

  const assignedByProfile = useMemo(() => {
    const map = new Map<string, ShopArtwork[]>();
    for (const work of shopArtworks) {
      if (!work.shippingProfileId) continue;
      const list = map.get(work.shippingProfileId) ?? [];
      list.push(work);
      map.set(work.shippingProfileId, list);
    }
    return map;
  }, [shopArtworks]);

  const previewProfile = useMemo<ShippingProfile>(
    () => ({
      id: form.id ?? 'preview',
      ...formToPayload(form),
      createdAt: '',
      updatedAt: '',
    }),
    [form],
  );
  const previewQuote = calculateShippingQuote(previewProfile, previewCountry);

  const update = <K extends keyof ProfileFormValues>(
    key: K,
    value: ProfileFormValues[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateRate = (
    group: 'regionalRates' | 'countryRates',
    id: string,
    patch: Partial<EditableRate>,
  ) => {
    setForm((prev) => ({
      ...prev,
      [group]: prev[group].map((rate) => (rate.id === id ? { ...rate, ...patch } : rate)),
    }));
  };

  const addRate = (group: 'regionalRates' | 'countryRates') => {
    const used = group === 'regionalRates' ? usedRegionCodes : usedCountryCodes;
    const firstAvailable = (group === 'regionalRates'
      ? SHIPPING_REGIONS.map((r) => r.id)
      : SHIPPING_COUNTRIES.map((c) => c.code)
    ).find((code) => !used.has(code));
    if (!firstAvailable) {
      setError('All available destinations already have rates in this profile.');
      return;
    }
    setError(null);
    setForm((prev) => ({
      ...prev,
      [group]: [
        ...prev[group],
        group === 'countryRates'
          ? {
              id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              code: firstAvailable,
              amountUsd: '',
              amountNgn: '',
              customQuoteRequired: true,
            }
          : {
              id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              code: firstAvailable,
              amountUsd: '',
              customQuoteRequired: true,
            },
      ] as ProfileFormValues[typeof group],
    }));
  };

  const startEdit = (profile: ShippingProfile) => {
    setForm(profileToForm(profile));
    setEditingId(profile.id);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setForm(blankProfile());
    setEditingId(null);
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!configured) {
      setError('Persistent storage is not connected yet. See the setup notice above.');
      return;
    }
    if (!form.name.trim()) {
      setError('Profile name is required.');
      return;
    }
    setBusy(true);
    try {
      const url = editingId
        ? `/api/manage/profiles/${encodeURIComponent(editingId)}`
        : '/api/manage/profiles';
      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formToPayload(form)),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save shipping profile.');
      await onRefresh();
      resetForm();
      onNotify('success', editingId ? 'Shipping profile updated for all assigned shop listings.' : 'Shipping profile created.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save shipping profile.';
      setError(message);
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (profile: ShippingProfile) => {
    setBusy(true);
    try {
      const response = await fetch(`/api/manage/profiles/${encodeURIComponent(profile.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          formToPayload({ ...profileToForm(profile), active: !profile.active }),
        ),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update profile status.');
      await onRefresh();
      onNotify('success', `${profile.name} is now ${!profile.active ? 'active' : 'inactive'}.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to update profile.';
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async (profile: ShippingProfile) => {
    setBusy(true);
    try {
      const response = await fetch(
        `/api/manage/profiles/${encodeURIComponent(profile.id)}/duplicate`,
        { method: 'POST' },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to duplicate profile.');
      await onRefresh();
      onNotify('success', `Duplicated as "${result.profile.name}" (inactive).`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to duplicate profile.';
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (profile: ShippingProfile) => {
    setBusy(true);
    try {
      const response = await fetch(`/api/manage/profiles/${encodeURIComponent(profile.id)}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (response.status === 409) {
        setDeleteBlocked({
          profileName: profile.name,
          listings: (result.assignedListings ?? []) as Array<{
            id: string;
            title: string;
            catalogCode: string;
          }>,
        });
        return;
      }
      if (!response.ok) throw new Error(result.error || 'Unable to delete profile.');
      if (editingId === profile.id) resetForm();
      setDeleteBlocked(null);
      await onRefresh();
      onNotify('success', `Deleted "${profile.name}".`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to delete profile.';
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="shipping-profiles" className="space-y-10 scroll-mt-20">
      <SectionHeading
        eyebrow="Section 03 Â· Shipping"
        title="Shipping Profile Management"
        description="Create reusable shipping profiles with independent USD rates for specific countries, regions and the Rest of World, or mark destinations as requiring a custom quotation. Profiles are assigned to shop listings only; rates are shared live by every assigned listing."
      />

      <Notice tone="info">
        <strong>Rate priority:</strong> Specific Country rate â†’ Regional rate â†’ Rest of World rate.
        If the matched destination requires a custom quote, the public shop displays that instead of
        inventing a price. All rates are stored in USD and converted for display using the existing
        website currency system.
      </Notice>

      {/* Create / Edit Form */}
      <div className="border border-[#2A2A28] bg-[#141413] p-6 md:p-8 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2A28] pb-5">
          <div>
            <h3 className="text-lg font-light uppercase tracking-wide text-[#F5F5F3]">
              {editingId ? `Edit Profile: ${form.name}` : 'Create Shipping Profile'}
            </h3>
            <p className="text-xs text-[#8E8E8A] mt-1">
              Examples: Hard Envelope Shipping, Standard Rolled Tube, Small Box Shipping, Large Crate Shipping â€” create as many as you need.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className={SECONDARY_BUTTON}>
              <X className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="profile-name" className={LABEL_CLASS}>Profile Name *</label>
              <input
                id="profile-name"
                className={INPUT_CLASS}
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="e.g. Hard Envelope Shipping"
                required
              />
            </div>
            <div>
              <label htmlFor="profile-description" className={LABEL_CLASS}>
                Short Description
              </label>
              <input
                id="profile-description"
                className={INPUT_CLASS}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Packaging and handling notes"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 text-xs text-[#B8B8B3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => update('active', e.target.checked)}
                  className="accent-[#F5F5F3]"
                />
                Active profile (can be assigned to shop listings)
              </label>
            </div>
          </div>

          {/* Rest of World */}
          <div className="border-t border-[#2A2A28] pt-6 space-y-4">
            <div>
              <h4 className="text-sm uppercase tracking-[0.12em] text-[#F5F5F3]">
                Rest of World Rate
              </h4>
              <p className="text-xs text-[#8E8E8A] mt-1">
                Default rate for destinations without a country or regional rate.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
              <div>
                <label htmlFor="row-amount" className={LABEL_CLASS}>Rate (USD)</label>
                <input
                  id="row-amount"
                  type="number"
                  min="0"
                  step="any"
                  disabled={form.restOfWorldCustomQuote}
                  className={INPUT_CLASS}
                  value={form.restOfWorldAmount}
                  onChange={(e) => update('restOfWorldAmount', e.target.value)}
                  placeholder="e.g. 45"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#B8B8B3] self-end pb-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.restOfWorldCustomQuote}
                  onChange={(e) => update('restOfWorldCustomQuote', e.target.checked)}
                  className="accent-[#F5F5F3]"
                />
                Custom shipping quote required
              </label>
            </div>
          </div>

          {/* Regional Rates */}
          <div className="border-t border-[#2A2A28] pt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm uppercase tracking-[0.12em] text-[#F5F5F3]">
                  Regional Rates (USD)
                </h4>
                <p className="text-xs text-[#8E8E8A] mt-1">
                  Applied only when no specific country rate exists for the destination.
                </p>
              </div>
              <button type="button" onClick={() => addRate('regionalRates')} className={SECONDARY_BUTTON}>
                <Plus className="w-3.5 h-3.5" />
                Add Region
              </button>
            </div>
            {form.regionalRates.length === 0 ? (
              <p className="text-xs text-[#7A7A76]">No regional rates configured.</p>
            ) : (
              <div className="space-y-3">
                {form.regionalRates.map((rate) => (
                  <div
                    key={rate.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end border border-[#2A2A28] bg-[#0F0F0E] p-3"
                  >
                    <div className="sm:col-span-5">
                      <label className={LABEL_CLASS}>Region</label>
                      <select
                        className={INPUT_CLASS}
                        value={rate.code}
                        onChange={(e) => updateRate('regionalRates', rate.id, { code: e.target.value })}
                      >
                        {SHIPPING_REGIONS.map((region) => (
                          <option
                            key={region.id}
                            value={region.id}
                            disabled={
                              region.id !== rate.code && usedRegionCodes.has(region.id)
                            }
                          >
                            {region.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className={LABEL_CLASS}>Rate (USD)</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        disabled={rate.customQuoteRequired}
                        className={INPUT_CLASS}
                        value={rate.amountUsd}
                        onChange={(e) =>
                          updateRate('regionalRates', rate.id, { amountUsd: e.target.value })
                        }
                        placeholder="Amount"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="flex items-center gap-2 text-xs text-[#B8B8B3] pb-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rate.customQuoteRequired}
                          onChange={(e) =>
                            updateRate('regionalRates', rate.id, {
                              customQuoteRequired: e.target.checked,
                            })
                          }
                          className="accent-[#F5F5F3]"
                        />
                        Custom quote
                      </label>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        aria-label="Remove regional rate"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            regionalRates: prev.regionalRates.filter((item) => item.id !== rate.id),
                          }))
                        }
                        className="p-2 text-[#8E8E8A] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Country Rates */}
          <div className="border-t border-[#2A2A28] pt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm uppercase tracking-[0.12em] text-[#F5F5F3]">
                  Specific Country Rates
                </h4>
                <p className="text-xs text-[#8E8E8A] mt-1">
                  Highest priority. International rates are USD (converted for display). Nigeria (NG) can also have a separate NGN shipping amount.
                </p>
              </div>
              <button type="button" onClick={() => addRate('countryRates')} className={SECONDARY_BUTTON}>
                <Plus className="w-3.5 h-3.5" />
                Add Country
              </button>
            </div>
            {form.countryRates.length === 0 ? (
              <p className="text-xs text-[#7A7A76]">No country-specific rates configured.</p>
            ) : (
              <div className="space-y-3">
                {form.countryRates.map((rate) => (
                  <div
                    key={rate.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end border border-[#2A2A28] bg-[#0F0F0E] p-3"
                  >
                    <div className="sm:col-span-5">
                      <label className={LABEL_CLASS}>Country</label>
                      <SearchableSelect
                        id={`country-rate-${rate.id}`}
                        options={countryOptions.filter(
                          (option) =>
                            option.value === rate.code || !usedCountryCodes.has(option.value),
                        )}
                        value={rate.code}
                        onChange={(value) => updateRate('countryRates', rate.id, { code: value })}
                        placeholder="Search countriesâ€¦"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={LABEL_CLASS}>Rate (USD)</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        disabled={rate.customQuoteRequired}
                        className={INPUT_CLASS}
                        value={rate.amountUsd}
                        onChange={(e) =>
                          updateRate('countryRates', rate.id, { amountUsd: e.target.value })
                        }
                        placeholder="USD"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={LABEL_CLASS}>Nigeria (NGN){rate.code === 'NG' ? '' : ' - NG only'}</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        disabled={rate.customQuoteRequired || rate.code !== 'NG'}
                        className={INPUT_CLASS}
                        value={rate.amountNgn ?? ''}
                        onChange={(e) =>
                          updateRate('countryRates', rate.id, { amountNgn: e.target.value })
                        }
                        placeholder={rate.code === 'NG' ? 'NGN' : 'â€”'}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-2 text-xs text-[#B8B8B3] pb-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rate.customQuoteRequired}
                          onChange={(e) =>
                            updateRate('countryRates', rate.id, {
                              customQuoteRequired: e.target.checked,
                            })
                          }
                          className="accent-[#F5F5F3]"
                        />
                        Custom quote
                      </label>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        aria-label="Remove country rate"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            countryRates: prev.countryRates.filter((item) => item.id !== rate.id),
                          }))
                        }
                        className="p-2 text-[#8E8E8A] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Rate Preview */}
          <div className="border border-[#2A2A28] bg-[#0F0F0E] p-4 md:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-[11px] uppercase tracking-[0.14em] text-[#8E8E8A]">
                  Rate Priority Preview
                </h4>
                <p className="text-xs text-[#9A9A95] mt-1">
                  Check which rate applies to a destination before saving.
                </p>
              </div>
              <div className="w-full sm:w-64">
                <SearchableSelect
                  id="rate-preview-country"
                  options={countryOptions}
                  value={previewCountry}
                  onChange={setPreviewCountry}
                  placeholder="Select a destinationâ€¦"
                />
              </div>
            </div>
            <p className="text-sm text-[#F5F5F3]">
              {countryName(previewCountry)}:{' '}
              {previewQuote.status === 'fixed' ? (
                <span className="tabular-nums">${previewQuote.amountUsd} USD</span>
              ) : previewQuote.status === 'custom_quote' ? (
                <span className="text-[#FDE68A]">Custom shipping quotation required</span>
              ) : (
                <span className="text-[#FCA5A5]">Profile unavailable</span>
              )}
              {previewQuote.status !== 'unavailable' && (
                <span className="text-xs text-[#8E8E8A]">
                  {' '}
                  Â· {previewQuote.scope === 'country'
                    ? 'Country rate'
                    : previewQuote.scope === 'region'
                      ? 'Regional rate'
                      : 'Rest of World rate'}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#2A2A28] pt-6">
            <button type="submit" disabled={busy || !configured} className={PRIMARY_BUTTON}>
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {editingId ? 'Save Profile Changes' : 'Create Shipping Profile'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className={SECONDARY_BUTTON}>
                Cancel
              </button>
            )}
            {!configured && (
              <span className="text-xs text-[#FDE68A]">
                Connect persistent storage to enable saving.
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Existing Profiles */}
      <CollapsibleSection title="Existing Shipping Profiles" count={profiles.length} className="space-y-0" defaultOpen>
        <div className="space-y-5">

        {deleteBlocked && (
          <Notice tone="error">
            <div className="space-y-2">
              <p>
                &ldquo;{deleteBlocked.profileName}&rdquo; cannot be deleted because it is assigned
                to {deleteBlocked.listings.length} shop listing(s). Reassign these listings to
                another shipping profile first:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                {deleteBlocked.listings.map((listing) => (
                  <li key={listing.id}>
                    {listing.catalogCode} â€” {listing.title}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setDeleteBlocked(null)}
                className="underline underline-offset-4"
              >
                Dismiss
              </button>
            </div>
          </Notice>
        )}

        {profiles.length === 0 ? (
          <Notice tone="info">No shipping profiles yet. Create one above.</Notice>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {profiles.map((profile) => {
              const assigned = assignedByProfile.get(profile.id) ?? [];
              const countryCount = profile.rates.filter((r) => r.scope === 'country').length;
              const regionCount = profile.rates.filter((r) => r.scope === 'region').length;
              const row = profile.rates.find((r) => r.scope === 'rest_of_world');
              return (
                <article
                  key={profile.id}
                  className="border border-[#2A2A28] bg-[#141413] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-normal uppercase tracking-wide text-[#F5F5F3]">
                          {profile.name}
                        </h4>
                        <span
                          className={`text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border ${
                            profile.active
                              ? 'border-[#2F5D3A] text-[#BBF7D0]'
                              : 'border-[#3A3A37] text-[#8E8E8A]'
                          }`}
                        >
                          {profile.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      {profile.description && (
                        <p className="text-xs text-[#9A9A95] leading-relaxed">
                          {profile.description}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] text-[#8E8E8A] tabular-nums whitespace-nowrap">
                      {assigned.length} shop listing{assigned.length === 1 ? '' : 's'} assigned
                    </span>
                  </div>

                  <div className="text-[11px] text-[#8E8E8A] leading-relaxed border-t border-[#262624] pt-3">
                    {countryCount} country rate{countryCount === 1 ? '' : 's'} Â·{' '}
                    {regionCount} regional rate{regionCount === 1 ? '' : 's'} Â· Rest of World:{' '}
                    {row?.customQuoteRequired || row?.amountUsd == null
                      ? 'Custom quote required'
                      : `$${row.amountUsd} USD`}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => startEdit(profile)} className={SECONDARY_BUTTON}>
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Rates
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleActive(profile)}
                      className={SECONDARY_BUTTON}
                    >
                      {profile.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDuplicate(profile)}
                      className={SECONDARY_BUTTON}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setViewingAssignedId((prev) =>
                          prev === profile.id ? null : profile.id,
                        )
                      }
                      className={SECONDARY_BUTTON}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Assigned Works
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(profile)}
                      className={DANGER_BUTTON}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>

                  {viewingAssignedId === profile.id && (
                    <div className="border-t border-[#262624] pt-3">
                      {assigned.length === 0 ? (
                        <p className="text-xs text-[#8E8E8A]">
                          No shop listings assigned to this profile.
                        </p>
                      ) : (
                        <ul className="space-y-1 text-xs text-[#B8B8B3]">
                          {assigned.map((work) => (
                            <li key={work.id} className="flex items-center justify-between gap-2">
                              <span className="truncate">
                                {work.catalogCode} â€” {work.title}
                              </span>
                              <span className="text-[10px] uppercase tracking-[0.1em] text-[#8E8E8A] shrink-0">
                                {work.published ? 'Published' : 'Hidden'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        </div>
      </CollapsibleSection>
    </section>
  );
}



