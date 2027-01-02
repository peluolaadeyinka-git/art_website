'use client';

import React, { useMemo, useState } from 'react';
import { Check, ImageOff, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ARTWORK_AVAILABILITIES } from '@/lib/artwork-form';
import { blankListingForm, formValuesFromListing } from '@/lib/listing-form';
import { isActiveShippingProfile } from '@/lib/shipping-rates';
import type {
  CatalogueArtwork,
  ListingFormValues,
  ShopArtwork,
  ShopListing,
} from '@/lib/managed-types';
import type { ShippingProfile } from '@/lib/shipping-types';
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

interface ShopListingManagerProps {
  catalogue: CatalogueArtwork[];
  listings: ShopListing[];
  shopArtworks: ShopArtwork[];
  profiles: ShippingProfile[];
  configured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
}

function formToPayload(form: ListingFormValues) {
  return {
    published: form.published,
    availability: form.availability,
    priceUsd: form.priceUsd === '' ? null : Number(form.priceUsd),
    priceNgn: form.priceNgn === '' ? null : Number(form.priceNgn),
    priceDisplayNote: form.priceDisplayNote,
    editionInfo: form.editionInfo,
    framingNote: form.framingNote,
    shippingNote: form.shippingNote,
    shippingProfileId: form.shippingProfileId || null,
  };
}

export function ShopListingManager({
  catalogue,
  listings,
  shopArtworks,
  profiles,
  configured,
  onRefresh,
  onNotify,
}: ShopListingManagerProps) {
  const [form, setForm] = useState<ListingFormValues>(() => blankListingForm(''));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const catalogueById = useMemo(
    () => new Map(catalogue.map((work) => [work.id, work])),
    [catalogue],
  );
  const profileById = useMemo(
    () => new Map(profiles.map((profile) => [profile.id, profile])),
    [profiles],
  );
  const activeProfiles = useMemo(() => profiles.filter(isActiveShippingProfile), [profiles]);
  const profileOptions = useMemo(
    () =>
      activeProfiles.map((profile) => ({
        value: profile.id,
        label: profile.name,
        sublabel: profile.description || undefined,
      })),
    [activeProfiles],
  );
  const shopArtworkById = useMemo(
    () => new Map(shopArtworks.map((work) => [work.listingId, work])),
    [shopArtworks],
  );
  const availableCatalogueOptions = useMemo(() => {
    const listed = new Set(listings.map((listing) => listing.catalogueId));
    return catalogue
      .filter((work) => !listed.has(work.id))
      .map((work) => ({
        value: work.id,
        label: `${work.catalogCode} — ${work.title}`,
        sublabel: [work.category, work.medium, work.year].filter(Boolean).join(' · '),
      }));
  }, [catalogue, listings]);

  const update = <K extends keyof ListingFormValues>(key: K, value: ListingFormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const startCreate = (catalogueId?: string) => {
    setEditingId(null);
    setForm(blankListingForm(catalogueId ?? ''));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startEdit = (listing: ShopListing) => {
    setEditingId(listing.id);
    setForm(formValuesFromListing(listing));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(blankListingForm(''));
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!configured) {
      setError('Persistent storage is not connected yet. See the setup notice above.');
      return;
    }
    if (!editingId && !form.catalogueId) {
      setError('Select an existing artwork from the catalogue to list in the shop.');
      return;
    }
    if (form.published && !form.shippingProfileId) {
      setError('Assign an active shipping profile before publishing a shop listing.');
      return;
    }

    setBusy(true);
    try {
      const url = editingId
        ? `/api/manage/listings/${encodeURIComponent(editingId)}`
        : '/api/manage/listings';
      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formToPayload(form), catalogueId: form.catalogueId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save shop listing.');
      await onRefresh();
      resetForm();
      onNotify(
        'success',
        editingId
          ? 'Shop listing updated. Catalogue details were not changed.'
          : 'Artwork added to Shop Management. Publish it to show it in the public shop.',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save shop listing.';
      setError(message);
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (listing: ShopListing) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/manage/listings/${encodeURIComponent(listing.id)}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to remove shop listing.');
      if (editingId === listing.id) resetForm();
      setConfirmRemoveId(null);
      await onRefresh();
      onNotify('success', 'Shop listing removed. The original catalogue artwork remains intact.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to remove shop listing.';
      setError(message);
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const selectedWork = form.catalogueId ? catalogueById.get(form.catalogueId) : null;

  return (
    <section id="shop-management" className="space-y-10 scroll-mt-20">
      <SectionHeading
        eyebrow="Section 02 · Shop Management"
        title="Shop Management"
        description="Administrative control for the public /shop section only. Select existing catalogue artworks to create shop listings, set sale prices and shipping profiles, control shop publication and availability, or remove listings without deleting the original artwork from the catalogue."
      />

      <Notice tone="info">
        Only artworks explicitly listed here can appear in the public shop. Currently{' '}
        <strong>
          {listings.length} of {catalogue.length}
        </strong>{' '}
        catalogue artworks are selected for sale. Titles, descriptions, images and dimensions are
        always read from the catalogue record, never duplicated into shop listings.
      </Notice>

      {/* Create / Edit Shop Listing Form */}
      <div className="border border-[#2A2A28] bg-[#141413] p-6 md:p-8 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2A28] pb-5">
          <div>
            <h3 className="text-lg font-light uppercase tracking-wide text-[#F5F5F3]">
              {editingId ? 'Edit Shop Listing' : 'Add Catalogue Artwork to Shop'}
            </h3>
            <p className="text-xs text-[#8E8E8A] mt-1">
              {editingId
                ? 'Commercial settings only — editing here never changes the general catalogue.'
                : 'Choose an existing catalogue artwork; its details are reused automatically.'}
            </p>
          </div>
          {(editingId || form.catalogueId) && (
            <button type="button" onClick={resetForm} className={SECONDARY_BUTTON}>
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
          )}
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Catalogue Selection */}
            <div className="lg:col-span-5 space-y-3">
              <span className={LABEL_CLASS}>Catalogue Artwork</span>
              {editingId ? (
                <div className="border border-[#2A2A28] bg-[#0F0F0E] p-4 flex gap-4">
                  {selectedWork?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedWork.image}
                      alt={selectedWork.imageAlt}
                      className="w-20 h-24 shrink-0 object-cover border border-[#2A2A28]"
                    />
                  ) : (
                    <ImageOff className="w-5 h-5 text-[#8E8E8A]" />
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#8E8E8A]">
                      {selectedWork?.catalogCode}
                    </p>
                    <p className="text-sm uppercase tracking-wide text-[#F5F5F3] truncate">
                      {selectedWork?.title}
                    </p>
                    <p className="text-xs text-[#9A9A95] truncate">{selectedWork?.medium}</p>
                    <p className="text-[11px] text-[#7A7A76]">
                      Edit catalogue details in Section 01.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <SearchableSelect
                    id="listing-catalogue"
                    options={availableCatalogueOptions}
                    value={form.catalogueId}
                    onChange={(value) => update('catalogueId', value)}
                    placeholder="Search catalogue artworks…"
                    emptyMessage={
                      catalogue.length === 0
                        ? 'No catalogue artworks yet — add one in Section 01'
                        : 'All catalogue artworks already have shop listings'
                    }
                  />
                  {selectedWork && (
                    <div className="border border-[#2A2A28] bg-[#0F0F0E] p-4 flex gap-4">
                      {selectedWork.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedWork.image}
                          alt={selectedWork.imageAlt}
                          className="w-20 h-24 shrink-0 object-cover border border-[#2A2A28]"
                        />
                      ) : (
                        <ImageOff className="w-5 h-5 text-[#8E8E8A]" />
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[#8E8E8A]">
                          {selectedWork.catalogCode} · {selectedWork.category}
                        </p>
                        <p className="text-sm uppercase tracking-wide text-[#F5F5F3] truncate">
                          {selectedWork.title}
                        </p>
                        <p className="text-xs text-[#9A9A95] truncate">{selectedWork.medium}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Commercial Fields */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 content-start">
              <div>
                <label htmlFor="listing-price-usd" className={LABEL_CLASS}>Sale Price (USD)</label>
                <input
                  id="listing-price-usd"
                  type="number"
                  min="0"
                  step="any"
                  className={INPUT_CLASS}
                  value={form.priceUsd}
                  onChange={(e) => update('priceUsd', e.target.value)}
                  placeholder="Base price in USD"
                />
              </div>
              <div>
                <label htmlFor="listing-price-ngn" className={LABEL_CLASS}>
                  Nigeria Price (NGN, optional)
                </label>
                <input
                  id="listing-price-ngn"
                  type="number"
                  min="0"
                  step="any"
                  className={INPUT_CLASS}
                  value={form.priceNgn}
                  onChange={(e) => update('priceNgn', e.target.value)}
                  placeholder="Shown to visitors in Nigeria"
                />
              </div>

              <div>
                <label htmlFor="listing-availability" className={LABEL_CLASS}>
                  Shop Availability
                </label>
                <select
                  id="listing-availability"
                  className={INPUT_CLASS}
                  value={form.availability}
                  onChange={(e) =>
                    update(
                      'availability',
                      e.target.value as ListingFormValues['availability'],
                    )
                  }
                >
                  {ARTWORK_AVAILABILITIES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <span className={LABEL_CLASS}>Shop Visibility</span>
                <label className="flex items-center gap-2 text-xs text-[#B8B8B3] cursor-pointer pt-2">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => update('published', e.target.checked)}
                    className="accent-[#F5F5F3]"
                  />
                  Published (visible in /shop)
                </label>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="listing-shipping-profile" className={LABEL_CLASS}>
                  Shipping Profile Assignment {form.published ? '*' : '(optional)'}
                </label>
                {activeProfiles.length === 0 ? (
                  <Notice tone="warning">
                    No active shipping profiles exist yet. Create one in the{' '}
                    <a href="#shipping-profiles" className="underline underline-offset-4">
                      Shipping Profile Management
                    </a>{' '}
                    section below before publishing a shop listing.
                  </Notice>
                ) : (
                  <SearchableSelect
                    id="listing-shipping-profile"
                    options={profileOptions}
                    value={form.shippingProfileId}
                    onChange={(value) => update('shippingProfileId', value)}
                    placeholder="Search shipping profiles…"
                    emptyMessage="No matching shipping profile"
                  />
                )}
                <p className="text-[11px] text-[#7A7A76] mt-2">
                  Published listings require an active profile. Rate edits on the profile immediately
                  update every assigned shop listing.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-[#2A2A28] pt-7">
            <div>
              <label htmlFor="listing-edition" className={LABEL_CLASS}>Shop Edition Info</label>
              <input
                id="listing-edition"
                className={INPUT_CLASS}
                value={form.editionInfo}
                onChange={(e) => update('editionInfo', e.target.value)}
                placeholder="e.g. Edition of 25, signed"
              />
            </div>
            <div>
              <label htmlFor="listing-price-note" className={LABEL_CLASS}>Price Display Note</label>
              <input
                id="listing-price-note"
                className={INPUT_CLASS}
                value={form.priceDisplayNote}
                onChange={(e) => update('priceDisplayNote', e.target.value)}
                placeholder="Shown under the price in the detail view"
              />
            </div>
            <div>
              <label htmlFor="listing-framing" className={LABEL_CLASS}>Framing Note</label>
              <input
                id="listing-framing"
                className={INPUT_CLASS}
                value={form.framingNote}
                onChange={(e) => update('framingNote', e.target.value)}
                placeholder="Shown to visitors in Nigeria"
              />
            </div>
            <div>
              <label htmlFor="listing-shipping-note" className={LABEL_CLASS}>Shipping Note</label>
              <input
                id="listing-shipping-note"
                className={INPUT_CLASS}
                value={form.shippingNote}
                onChange={(e) => update('shippingNote', e.target.value)}
                placeholder="Shown to international visitors"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#2A2A28] pt-6">
            <button type="submit" disabled={busy || !configured} className={PRIMARY_BUTTON}>
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {editingId ? 'Update Shop Listing' : 'Create Shop Listing'}
            </button>
            {(editingId || form.catalogueId) && (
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

      {/* Existing Shop Listings */}
      <CollapsibleSection title="Shop Listings" count={listings.length} className="space-y-0" defaultOpen>
        <div className="space-y-5">

        {listings.length === 0 ? (
          <Notice tone="info">
            No artworks are selected for the public shop yet. Choose an existing catalogue artwork
            above to create the first shop listing.
          </Notice>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {listings.map((listing) => {
              const work = shopArtworkById.get(listing.id);
              const profile = profileById.get(listing.shippingProfileId ?? '');
              const validProfile = isActiveShippingProfile(profile);
              const missingRequiredProfile = listing.published && !validProfile;
              return (
                <article
                  key={listing.id}
                  className="border border-[#2A2A28] bg-[#141413] p-4 flex gap-4"
                >
                  <div className="w-20 h-24 shrink-0 border border-[#2A2A28] bg-[#181816] overflow-hidden">
                    {work?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={work.image}
                        alt={work.imageAlt}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageOff className="w-5 h-5 m-auto mt-8 text-[#8E8E8A]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[#8E8E8A]">
                      <span>{work?.catalogCode ?? 'No code'}</span>
                      <span>·</span>
                      <span className={listing.published ? 'text-[#BBF7D0]' : 'text-[#FDE68A]'}>
                        {listing.published ? 'Published in /shop' : 'Hidden from /shop'}
                      </span>
                      <span>·</span>
                      <span>{listing.availability}</span>
                    </div>
                    <h4 className="text-sm font-normal uppercase tracking-wide text-[#F5F5F3] truncate">
                      {work?.title ?? 'Missing catalogue artwork'}
                    </h4>
                    <p className="text-xs text-[#9A9A95] tabular-nums">
                      {listing.priceUsd != null ? `$${listing.priceUsd} USD` : 'Price on enquiry'}
                      {listing.priceNgn != null ? ` · ₦${listing.priceNgn}` : ''}
                    </p>
                    <p className="text-[11px] text-[#8E8E8A]">
                      Shipping profile:{' '}
                      {validProfile ? (
                        <span className="text-[#F5F5F3]">{profile!.name}</span>
                      ) : missingRequiredProfile ? (
                        <span className="text-[#FCA5A5]">
                          Required — assign an active profile
                        </span>
                      ) : (
                        <span>None</span>
                      )}
                    </p>

                    {confirmRemoveId === listing.id ? (
                      <div className="pt-2 border-t border-[#2A2A28] space-y-2">
                        <p className="text-xs text-[#FCA5A5]">
                          Remove &ldquo;{work?.title}&rdquo; from the shop? The original artwork stays
                          in the general catalogue.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemove(listing)}
                            className={DANGER_BUTTON}
                          >
                            Confirm Removal
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            className={SECONDARY_BUTTON}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => startEdit(listing)}
                          className={SECONDARY_BUTTON}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit Sales Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(listing.id)}
                          className={SECONDARY_BUTTON}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove from Shop
                        </button>
                        {availableCatalogueOptions.length > 0 && !editingId && (
                          <button
                            type="button"
                            onClick={() => startCreate()}
                            className={SECONDARY_BUTTON}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add Another
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {!configured && (
          <p className="text-[11px] text-[#FDE68A]">
            <Plus className="w-3 h-3 inline mr-1" />
            These are starter shop listings loaded from the website source. Connect persistent
            storage to persist edits.
          </p>
        )}
        </div>
      </CollapsibleSection>
    </section>
  );
}

