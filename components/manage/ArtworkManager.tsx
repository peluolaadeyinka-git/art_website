'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, ImageOff, Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { nextCatalogCode } from '@/lib/artwork-form';
import {
  ARTWORK_AVAILABILITIES,
  ARTWORK_CATEGORIES,
} from '@/lib/artwork-form';
import { isActiveShippingProfile } from '@/lib/shipping-rates';
import type { ArtworkFormValues, ManagedArtwork, ShippingProfile } from '@/lib/shipping-types';
import { SearchableSelect } from '@/components/manage/SearchableSelect';
import {
  DANGER_BUTTON,
  INPUT_CLASS,
  LABEL_CLASS,
  Notice,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  SectionHeading,
} from '@/components/manage/ui';

interface ArtworkManagerProps {
  artworks: ManagedArtwork[];
  profiles: ShippingProfile[];
  configured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_BYTES = 10 * 1024 * 1024;

function blankForm(artworks: ManagedArtwork[]): ArtworkFormValues {
  return {
    catalogCode: nextCatalogCode(artworks),
    title: '',
    description: '',
    category: 'Painting',
    medium: '',
    height: '',
    width: '',
    dimensionUnit: 'in',
    dimensionsText: '',
    year: '',
    availability: 'Available',
    forSale: true,
    published: true,
    isUniqueOriginal: true,
    priceUsd: '',
    priceNgn: '',
    priceDisplayNote: '',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    imageAlt: '',
    aspect: 'portrait',
    shippingProfileId: '',
  };
}

function formToPayload(form: ArtworkFormValues, image: string) {
  return {
    ...form,
    height: form.height === '' ? null : Number(form.height),
    width: form.width === '' ? null : Number(form.width),
    priceUsd: form.priceUsd === '' ? null : Number(form.priceUsd),
    priceNgn: form.priceNgn === '' ? null : Number(form.priceNgn),
    image,
  };
}

export function ArtworkManager({
  artworks,
  profiles,
  configured,
  onRefresh,
  onNotify,
}: ArtworkManagerProps) {
  const [form, setForm] = useState<ArtworkFormValues>(() => blankForm(artworks));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingImage, setExistingImage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const activeProfiles = useMemo(
    () => profiles.filter(isActiveShippingProfile),
    [profiles],
  );
  const profileOptions = useMemo(
    () =>
      activeProfiles.map((profile) => ({
        value: profile.id,
        label: profile.name,
        sublabel: profile.description || undefined,
      })),
    [activeProfiles],
  );
  const profileById = useMemo(
    () => new Map(profiles.map((profile) => [profile.id, profile])),
    [profiles],
  );

  const filteredArtworks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return artworks;
    return artworks.filter((work) =>
      [work.title, work.catalogCode, work.medium, work.category]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [artworks, search]);

  const update = <K extends keyof ArtworkFormValues>(
    key: K,
    value: ArtworkFormValues[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const clearImageSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const startEdit = (work: ManagedArtwork) => {
    clearImageSelection();
    setEditingId(work.id);
    setExistingImage(work.image);
    setForm({
      id: work.id,
      catalogCode: work.catalogCode,
      title: work.title,
      description: work.description,
      category: work.category,
      medium: work.medium,
      height: work.height != null ? String(work.height) : '',
      width: work.width != null ? String(work.width) : '',
      dimensionUnit: work.dimensionUnit ?? 'in',
      dimensionsText: work.dimensions || '',
      year: work.year,
      availability: work.availability,
      forSale: work.forSale,
      published: work.published,
      isUniqueOriginal: work.isUniqueOriginal,
      priceUsd: work.priceUsd != null ? String(work.priceUsd) : '',
      priceNgn: work.priceNgn != null ? String(work.priceNgn) : '',
      priceDisplayNote: work.priceDisplayNote,
      editionInfo: work.editionInfo,
      framingNote: work.framingNote,
      shippingNote: work.shippingNote,
      imageAlt: work.imageAlt,
      aspect: work.aspect,
      shippingProfileId: work.shippingProfileId ?? '',
    });
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    clearImageSelection();
    setEditingId(null);
    setExistingImage('');
    setForm(blankForm(artworks));
    setError(null);
  };

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Choose a JPG, PNG, WebP or AVIF image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('The image must be 10 MB or smaller.');
      return;
    }
    clearImageSelection();
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!configured) {
      setError('Persistent storage is not connected yet. See the setup notice above.');
      return;
    }
    if (!form.title.trim()) {
      setError('Artwork title is required.');
      return;
    }
    if (!selectedFile && !existingImage) {
      setError('Upload an artwork image before saving.');
      return;
    }
    if (form.forSale && form.published && !form.shippingProfileId) {
      setError(
        'Assign an active shipping profile before publishing this artwork for sale. Create one in the Shipping Profile Management section below if none exists.',
      );
      return;
    }

    setBusy(true);
    try {
      const body = new FormData();
      body.append('data', JSON.stringify(formToPayload(form, existingImage)));
      if (selectedFile) body.append('image', selectedFile);

      const url = editingId
        ? `/api/manage/artworks/${encodeURIComponent(editingId)}`
        : '/api/manage/artworks';
      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        body,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save artwork.');
      await onRefresh();
      resetForm();
      onNotify('success', editingId ? 'Artwork listing updated.' : 'Artwork listing created.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save artwork.';
      setError(message);
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (work: ManagedArtwork) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/manage/artworks/${encodeURIComponent(work.id)}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to delete artwork.');
      if (editingId === work.id) resetForm();
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('success', `Deleted "${work.title}".`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to delete artwork.';
      setError(message);
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const displayedImage = previewUrl || existingImage;

  return (
    <section id="artwork-listings" className="space-y-10 scroll-mt-20">
      <SectionHeading
        eyebrow="Section 01"
        title="Artwork Listings"
        description="Create and maintain the same artwork records shown in the public shop. Prices are stored in USD with an optional Nigeria NGN price; visitor currency conversion is handled automatically by the existing website."
      />

      {/* Create / Edit Form */}
      <div className="border border-[#2A2A28] bg-[#141413] p-6 md:p-8 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2A28] pb-5">
          <div>
            <h3 className="text-lg font-light uppercase tracking-wide text-[#F5F5F3]">
              {editingId ? 'Edit Artwork Listing' : 'Add New Artwork'}
            </h3>
            <p className="text-xs text-[#8E8E8A] mt-1">
              {editingId
                ? 'Updates the existing artwork record and keeps its assigned shipping profile.'
                : 'Upload an image, enter the catalogue details and assign a shipping profile.'}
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Image Upload */}
            <div className="lg:col-span-5 space-y-3">
              <span className={LABEL_CLASS}>Artwork Image</span>
              <div className="border border-[#2A2A28] bg-[#0F0F0E] p-4 space-y-4">
                <div className="aspect-[4/3] w-full flex items-center justify-center overflow-hidden border border-[#2A2A28] bg-[#181816]">
                  {displayedImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={displayedImage}
                      alt={form.imageAlt || form.title || 'Artwork preview'}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center space-y-2 text-[#8E8E8A]">
                      <ImageOff className="w-6 h-6 mx-auto" strokeWidth={1.5} />
                      <p className="text-xs uppercase tracking-[0.12em]">No image selected</p>
                    </div>
                  )}
                </div>
                <input
                  id="artwork-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={onFileChange}
                  className="block w-full text-xs text-[#9A9A95] file:mr-3 file:px-3 file:py-2 file:border file:border-[#383835] file:bg-[#181816] file:text-[#F5F5F3] file:text-[11px] file:uppercase file:tracking-[0.1em] file:cursor-pointer hover:file:bg-[#222220]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="artwork-image-upload"
                    className={SECONDARY_BUTTON}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {selectedFile ? 'Replace Image' : existingImage ? 'Replace Image' : 'Choose Image'}
                  </label>
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        clearImageSelection();
                        if (!existingImage) setPreviewUrl(null);
                      }}
                      className={SECONDARY_BUTTON}
                    >
                      <X className="w-3.5 h-3.5" />
                      Remove Selected
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#7A7A76] leading-relaxed">
                  JPG, PNG, WebP or AVIF up to 10 MB. Uploaded images are stored persistently and shown in the preview before saving.
                </p>
              </div>
            </div>

            {/* Core Metadata */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 content-start">
              <div className="sm:col-span-2">
                <label htmlFor="art-title" className={LABEL_CLASS}>Artwork Title *</label>
                <input
                  id="art-title"
                  className={INPUT_CLASS}
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="e.g. Cultural Marriage"
                  required
                />
              </div>

              <div>
                <label htmlFor="art-catalog" className={LABEL_CLASS}>Catalog Code</label>
                <input
                  id="art-catalog"
                  className={INPUT_CLASS}
                  value={form.catalogCode}
                  onChange={(e) => update('catalogCode', e.target.value)}
                  placeholder="Auto-generated if blank"
                />
              </div>

              <div>
                <label htmlFor="art-category" className={LABEL_CLASS}>Category</label>
                <select
                  id="art-category"
                  className={INPUT_CLASS}
                  value={form.category}
                  onChange={(e) =>
                    update('category', e.target.value as ArtworkFormValues['category'])
                  }
                >
                  {ARTWORK_CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="art-medium" className={LABEL_CLASS}>Medium / Material</label>
                <input
                  id="art-medium"
                  className={INPUT_CLASS}
                  value={form.medium}
                  onChange={(e) => update('medium', e.target.value)}
                  placeholder="e.g. Acrylic on canvas, Terracotta"
                />
              </div>

              <div>
                <label htmlFor="art-height" className={LABEL_CLASS}>Height</label>
                <input
                  id="art-height"
                  type="number"
                  min="0"
                  step="any"
                  className={INPUT_CLASS}
                  value={form.height}
                  onChange={(e) => update('height', e.target.value)}
                  placeholder="e.g. 41"
                />
              </div>
              <div>
                <label htmlFor="art-width" className={LABEL_CLASS}>Width</label>
                <input
                  id="art-width"
                  type="number"
                  min="0"
                  step="any"
                  className={INPUT_CLASS}
                  value={form.width}
                  onChange={(e) => update('width', e.target.value)}
                  placeholder="e.g. 19.5"
                />
              </div>

              <div>
                <label htmlFor="art-unit" className={LABEL_CLASS}>Dimension Unit</label>
                <select
                  id="art-unit"
                  className={INPUT_CLASS}
                  value={form.dimensionUnit}
                  onChange={(e) =>
                    update('dimensionUnit', e.target.value as 'in' | 'cm')
                  }
                >
                  <option value="in">Inches (in)</option>
                  <option value="cm">Centimetres (cm)</option>
                </select>
              </div>
              <div>
                <label htmlFor="art-year" className={LABEL_CLASS}>Year Created</label>
                <input
                  id="art-year"
                  className={INPUT_CLASS}
                  value={form.year}
                  onChange={(e) => update('year', e.target.value)}
                  placeholder="e.g. 2026"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="art-dimensions-text" className={LABEL_CLASS}>
                  Dimensions Text (optional override for legacy phrasing)
                </label>
                <input
                  id="art-dimensions-text"
                  className={INPUT_CLASS}
                  value={form.dimensionsText}
                  onChange={(e) => update('dimensionsText', e.target.value)}
                  placeholder="Used only when height and width are blank"
                />
              </div>

              <div>
                <label htmlFor="art-price-usd" className={LABEL_CLASS}>Price (USD) *</label>
                <input
                  id="art-price-usd"
                  type="number"
                  min="0"
                  step="any"
                  className={INPUT_CLASS}
                  value={form.priceUsd}
                  onChange={(e) => update('priceUsd', e.target.value)}
                  placeholder="Base price in USD"
                  required={form.forSale && form.published}
                />
              </div>
              <div>
                <label htmlFor="art-price-ngn" className={LABEL_CLASS}>
                  Nigeria Price (NGN, optional)
                </label>
                <input
                  id="art-price-ngn"
                  type="number"
                  min="0"
                  step="any"
                  className={INPUT_CLASS}
                  value={form.priceNgn}
                  onChange={(e) => update('priceNgn', e.target.value)}
                  placeholder="Shown to visitors in Nigeria"
                />
              </div>
            </div>
          </div>

          {/* Publication, Shipping & Additional Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 border-t border-[#2A2A28] pt-7">
            <div>
              <label htmlFor="art-availability" className={LABEL_CLASS}>Availability</label>
              <select
                id="art-availability"
                className={INPUT_CLASS}
                value={form.availability}
                onChange={(e) =>
                  update(
                    'availability',
                    e.target.value as ArtworkFormValues['availability'],
                  )
                }
              >
                {ARTWORK_AVAILABILITIES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="art-aspect" className={LABEL_CLASS}>Card Aspect</label>
              <select
                id="art-aspect"
                className={INPUT_CLASS}
                value={form.aspect}
                onChange={(e) =>
                  update('aspect', e.target.value as 'portrait' | 'landscape')
                }
              >
                <option value="portrait">Portrait (3:4)</option>
                <option value="landscape">Landscape (4:3)</option>
              </select>
            </div>

            <div className="space-y-3">
              <span className={LABEL_CLASS}>Publication Controls</span>
              <div className="space-y-2 text-xs text-[#B8B8B3]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.forSale}
                    onChange={(e) => update('forSale', e.target.checked)}
                    className="accent-[#F5F5F3]"
                  />
                  List in public shop (for sale)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => update('published', e.target.checked)}
                    className="accent-[#F5F5F3]"
                  />
                  Published (visible in shop)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isUniqueOriginal}
                    onChange={(e) => update('isUniqueOriginal', e.target.checked)}
                    className="accent-[#F5F5F3]"
                  />
                  Unique original (1 of 1)
                </label>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="art-shipping-profile" className={LABEL_CLASS}>
                Shipping Profile Assignment {form.forSale && form.published ? '*' : '(optional)'}
              </label>
              {activeProfiles.length === 0 ? (
                <Notice tone="warning">
                  No active shipping profiles exist yet. Create one in the{' '}
                  <a href="#shipping-profiles" className="underline underline-offset-4">
                    Shipping Profile Management
                  </a>{' '}
                  section below before publishing an artwork for sale.
                </Notice>
              ) : (
                <SearchableSelect
                  id="art-shipping-profile"
                  options={profileOptions}
                  value={form.shippingProfileId}
                  onChange={(value) => update('shippingProfileId', value)}
                  placeholder="Search shipping profiles…"
                  emptyMessage="No matching shipping profile"
                />
              )}
              <p className="text-[11px] text-[#7A7A76] mt-2">
                An artwork listed for sale requires an active profile. Changing a profile&apos;s rates immediately updates every assigned artwork.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-[#2A2A28] pt-7">
            <div className="sm:col-span-2">
              <label htmlFor="art-description" className={LABEL_CLASS}>Description</label>
              <textarea
                id="art-description"
                rows={4}
                className={INPUT_CLASS}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Describe the work, its story and materials…"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="art-image-alt" className={LABEL_CLASS}>Image Alt Text</label>
              <input
                id="art-image-alt"
                className={INPUT_CLASS}
                value={form.imageAlt}
                onChange={(e) => update('imageAlt', e.target.value)}
                placeholder="Defaults to the artwork title"
              />
            </div>
            <div>
              <label htmlFor="art-edition" className={LABEL_CLASS}>Edition Info</label>
              <input
                id="art-edition"
                className={INPUT_CLASS}
                value={form.editionInfo}
                onChange={(e) => update('editionInfo', e.target.value)}
                placeholder="e.g. Edition of 25, signed"
              />
            </div>
            <div>
              <label htmlFor="art-price-note" className={LABEL_CLASS}>Price Display Note</label>
              <input
                id="art-price-note"
                className={INPUT_CLASS}
                value={form.priceDisplayNote}
                onChange={(e) => update('priceDisplayNote', e.target.value)}
                placeholder="Shown under the price in the detail view"
              />
            </div>
            <div>
              <label htmlFor="art-framing" className={LABEL_CLASS}>Framing Note</label>
              <input
                id="art-framing"
                className={INPUT_CLASS}
                value={form.framingNote}
                onChange={(e) => update('framingNote', e.target.value)}
                placeholder="Shown to visitors in Nigeria"
              />
            </div>
            <div>
              <label htmlFor="art-shipping-note" className={LABEL_CLASS}>Shipping Note</label>
              <input
                id="art-shipping-note"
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
              {editingId ? 'Update Artwork' : 'Save Artwork'}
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

      {/* Existing Artwork List */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-lg font-light uppercase tracking-wide text-[#F5F5F3]">
            Existing Artwork Listings ({artworks.length})
          </h3>
          <input
            type="search"
            aria-label="Search existing artworks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-72 px-3 py-2 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
            placeholder="Search title, code or medium…"
          />
        </div>

        {filteredArtworks.length === 0 ? (
          <Notice tone="info">No artworks match your search.</Notice>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredArtworks.map((work) => {
              const profile = profileById.get(work.shippingProfileId ?? '');
              const validProfile = isActiveShippingProfile(profile);
              const missingRequiredProfile = work.forSale && work.published && !validProfile;
              return (
                <article
                  key={work.id}
                  className="border border-[#2A2A28] bg-[#141413] p-4 flex gap-4"
                >
                  <div className="w-20 h-24 shrink-0 border border-[#2A2A28] bg-[#181816] overflow-hidden">
                    {work.image ? (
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
                      <span>{work.catalogCode || 'No code'}</span>
                      <span>·</span>
                      <span>{work.category}</span>
                      <span>·</span>
                      <span className={work.published ? 'text-[#BBF7D0]' : 'text-[#FDE68A]'}>
                        {work.published ? 'Published' : 'Hidden'}
                      </span>
                      <span>·</span>
                      <span>{work.availability}</span>
                    </div>
                    <h4 className="text-sm font-normal uppercase tracking-wide text-[#F5F5F3] truncate">
                      {work.title}
                    </h4>
                    <p className="text-xs text-[#9A9A95] tabular-nums">
                      {work.priceUsd != null ? `$${work.priceUsd} USD` : 'Price on enquiry'}
                      {work.priceNgn != null ? ` · ₦${work.priceNgn}` : ''}
                      {work.forSale ? ' · For sale' : ' · Not listed for sale'}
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

                    {confirmDeleteId === work.id ? (
                      <div className="pt-2 border-t border-[#2A2A28] space-y-2">
                        <p className="text-xs text-[#FCA5A5]">
                          Delete &ldquo;{work.title}&rdquo; permanently? This cannot be undone.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDelete(work)}
                            className={DANGER_BUTTON}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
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
                          onClick={() => startEdit(work)}
                          className={SECONDARY_BUTTON}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(work.id)}
                          className={SECONDARY_BUTTON}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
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
            These are starter records loaded from the website source. Connect persistent storage to persist edits.
          </p>
        )}
      </div>
    </section>
  );
}
