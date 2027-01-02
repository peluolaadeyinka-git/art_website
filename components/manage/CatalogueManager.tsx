'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, ImageOff, Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  ARTWORK_AVAILABILITIES,
  ARTWORK_CATEGORIES,
  blankCatalogueForm,
  formValuesFromCatalogue,
} from '@/lib/artwork-form';
import type { CatalogueArtwork, CatalogueFormValues, ShopArtwork } from '@/lib/managed-types';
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

interface CatalogueManagerProps {
  catalogue: CatalogueArtwork[];
  shopArtworks: ShopArtwork[];
  configured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (tone: 'success' | 'error' | 'info', message: string) => void;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_BYTES = 10 * 1024 * 1024;

function formToPayload(form: CatalogueFormValues, image: string) {
  return {
    ...form,
    height: form.height === '' ? null : Number(form.height),
    width: form.width === '' ? null : Number(form.width),
    image,
  };
}

export function CatalogueManager({
  catalogue,
  shopArtworks,
  configured,
  onRefresh,
  onNotify,
}: CatalogueManagerProps) {
  const [form, setForm] = useState<CatalogueFormValues>(() => blankCatalogueForm(catalogue));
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

  const shopIds = useMemo(
    () => new Set(shopArtworks.map((work) => work.catalogueId)),
    [shopArtworks],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalogue;
    return catalogue.filter((work) =>
      [work.title, work.catalogCode, work.medium, work.category, work.year]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [catalogue, search]);

  const update = <K extends keyof CatalogueFormValues>(
    key: K,
    value: CatalogueFormValues[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const clearImageSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const startEdit = (work: CatalogueArtwork) => {
    clearImageSelection();
    setEditingId(work.id);
    setExistingImage(work.image);
    setForm(formValuesFromCatalogue(work));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    clearImageSelection();
    setEditingId(null);
    setExistingImage('');
    setForm(blankCatalogueForm(catalogue));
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

    setBusy(true);
    try {
      const body = new FormData();
      body.append('data', JSON.stringify(formToPayload(form, existingImage)));
      if (selectedFile) body.append('image', selectedFile);

      const url = editingId
        ? `/api/manage/catalogue/${encodeURIComponent(editingId)}`
        : '/api/manage/catalogue';
      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        body,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save catalogue artwork.');
      await onRefresh();
      resetForm();
      onNotify(
        'success',
        editingId
          ? 'Catalogue artwork updated. Shop listings referencing it inherit the updated details.'
          : 'Artwork added to the catalogue. It is not listed in the shop until selected in Shop Management.',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save catalogue artwork.';
      setError(message);
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (work: CatalogueArtwork) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/manage/catalogue/${encodeURIComponent(work.id)}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to delete catalogue artwork.');
      if (editingId === work.id) resetForm();
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('success', `Deleted "${work.title}" from the catalogue.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to delete catalogue artwork.';
      setError(message);
      onNotify('error', message);
    } finally {
      setBusy(false);
    }
  };

  const displayedImage = previewUrl || existingImage;

  return (
    <section id="artwork-catalogue" className="space-y-10 scroll-mt-20">
      <SectionHeading
        eyebrow="Section 01 · Artwork Catalogue"
        title="Artwork Catalogue"
        description="The artist's complete body of work shown across the gallery and portfolio. This section documents titles, descriptions, mediums, dimensions, dates and images only — no prices, shipping profiles or shop publication settings. Adding a work here never makes it available in the shop."
      />

      {/* Create / Edit Catalogue Form */}
      <div className="border border-[#2A2A28] bg-[#141413] p-6 md:p-8 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2A28] pb-5">
          <div>
            <h3 className="text-lg font-light uppercase tracking-wide text-[#F5F5F3]">
              {editingId ? 'Edit Catalogue Artwork' : 'Add Artwork to Catalogue'}
            </h3>
            <p className="text-xs text-[#8E8E8A] mt-1">
              {editingId
                ? 'Updates the catalogue record used across the gallery and portfolio. Sales details remain separate in Shop Management.'
                : 'Document a new work with its image and catalogue information only.'}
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
                  id="catalogue-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={onFileChange}
                  className="block w-full text-xs text-[#9A9A95] file:mr-3 file:px-3 file:py-2 file:border file:border-[#383835] file:bg-[#181816] file:text-[#F5F5F3] file:text-[11px] file:uppercase file:tracking-[0.1em] file:cursor-pointer hover:file:bg-[#222220]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="catalogue-image-upload" className={SECONDARY_BUTTON}>
                    <Upload className="w-3.5 h-3.5" />
                    {existingImage ? 'Replace Image' : 'Choose Image'}
                  </label>
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={clearImageSelection}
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

            {/* Catalogue Metadata */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 content-start">
              <div className="sm:col-span-2">
                <label htmlFor="cat-title" className={LABEL_CLASS}>Artwork Title *</label>
                <input
                  id="cat-title"
                  className={INPUT_CLASS}
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="e.g. Cultural Marriage"
                  required
                />
              </div>

              <div>
                <label htmlFor="cat-catalog" className={LABEL_CLASS}>Catalog Code</label>
                <input
                  id="cat-catalog"
                  className={INPUT_CLASS}
                  value={form.catalogCode}
                  onChange={(e) => update('catalogCode', e.target.value)}
                  placeholder="Auto-generated if blank"
                />
              </div>

              <div>
                <label htmlFor="cat-category" className={LABEL_CLASS}>Category</label>
                <select
                  id="cat-category"
                  className={INPUT_CLASS}
                  value={form.category}
                  onChange={(e) =>
                    update('category', e.target.value as CatalogueFormValues['category'])
                  }
                >
                  {ARTWORK_CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cat-medium" className={LABEL_CLASS}>Medium / Material</label>
                <input
                  id="cat-medium"
                  className={INPUT_CLASS}
                  value={form.medium}
                  onChange={(e) => update('medium', e.target.value)}
                  placeholder="e.g. Acrylic on canvas, Terracotta"
                />
              </div>

              <div>
                <label htmlFor="cat-height" className={LABEL_CLASS}>Height</label>
                <input
                  id="cat-height"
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
                <label htmlFor="cat-width" className={LABEL_CLASS}>Width</label>
                <input
                  id="cat-width"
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
                <label htmlFor="cat-unit" className={LABEL_CLASS}>Dimension Unit</label>
                <select
                  id="cat-unit"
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
                <label htmlFor="cat-year" className={LABEL_CLASS}>Year Created</label>
                <input
                  id="cat-year"
                  className={INPUT_CLASS}
                  value={form.year}
                  onChange={(e) => update('year', e.target.value)}
                  placeholder="e.g. 2026"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cat-dimensions-text" className={LABEL_CLASS}>
                  Dimensions Text (optional override for legacy phrasing)
                </label>
                <input
                  id="cat-dimensions-text"
                  className={INPUT_CLASS}
                  value={form.dimensionsText}
                  onChange={(e) => update('dimensionsText', e.target.value)}
                  placeholder="Used only when height and width are blank"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 border-t border-[#2A2A28] pt-7">
            <div>
              <label htmlFor="cat-availability" className={LABEL_CLASS}>Catalogue Status</label>
              <select
                id="cat-availability"
                className={INPUT_CLASS}
                value={form.availability}
                onChange={(e) =>
                  update('availability', e.target.value as CatalogueFormValues['availability'])
                }
              >
                {ARTWORK_AVAILABILITIES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-aspect" className={LABEL_CLASS}>Card Aspect</label>
              <select
                id="cat-aspect"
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
              <span className={LABEL_CLASS}>Catalogue Flag</span>
              <label className="flex items-center gap-2 text-xs text-[#B8B8B3] cursor-pointer pt-2">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-[#2A2A28] pt-7">
            <div className="sm:col-span-2">
              <label htmlFor="cat-description" className={LABEL_CLASS}>Description</label>
              <textarea
                id="cat-description"
                rows={4}
                className={INPUT_CLASS}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Describe the work, its story and materials…"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cat-image-alt" className={LABEL_CLASS}>Image Alt Text</label>
              <input
                id="cat-image-alt"
                className={INPUT_CLASS}
                value={form.imageAlt}
                onChange={(e) => update('imageAlt', e.target.value)}
                placeholder="Defaults to the artwork title"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#2A2A28] pt-6">
            <button type="submit" disabled={busy || !configured} className={PRIMARY_BUTTON}>
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {editingId ? 'Update Catalogue Artwork' : 'Add to Catalogue'}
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

      {/* Catalogue List */}
      <CollapsibleSection title="Catalogue Artworks" count={catalogue.length} className="space-y-0" defaultOpen>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-end gap-4">
          <input
            type="search"
            aria-label="Search catalogue artworks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-72 px-3 py-2 text-sm bg-[#0F0F0E] border border-[#2E2E2B] text-[#F5F5F3] placeholder:text-[#5C5C58] focus:outline-none focus:border-[#F5F5F3]"
            placeholder="Search title, code, medium or year…"
          />
        </div>

        {filtered.length === 0 ? (
          <Notice tone="info">No catalogue artworks match your search.</Notice>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filtered.map((work) => {
              const inShop = shopIds.has(work.id);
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
                      <span>{work.availability}</span>
                      {work.year && (
                        <>
                          <span>·</span>
                          <span>{work.year}</span>
                        </>
                      )}
                      {inShop && (
                        <span className="border border-[#2F5D3A] text-[#BBF7D0] px-1.5 py-0.5">
                          In Shop
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-normal uppercase tracking-wide text-[#F5F5F3] truncate">
                      {work.title}
                    </h4>
                    <p className="text-xs text-[#9A9A95] truncate">
                      {work.medium || 'Medium not recorded'}
                      {work.dimensions ? ` · ${work.dimensions}` : ''}
                    </p>
                    <p className="text-[11px] text-[#7A7A76]">
                      {inShop
                        ? 'Sales details are managed separately in Shop Management.'
                        : 'Catalogue only — not offered in the public shop.'}
                    </p>

                    {confirmDeleteId === work.id ? (
                      <div className="pt-2 border-t border-[#2A2A28] space-y-2">
                        <p className="text-xs text-[#FCA5A5]">
                          Delete &ldquo;{work.title}&rdquo; from the catalogue permanently? This cannot be undone.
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
                          Edit Catalogue Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(work.id)}
                          className={SECONDARY_BUTTON}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                        {!inShop && (
                          <a href="#shop-management" className={SECONDARY_BUTTON}>
                            <Plus className="w-3.5 h-3.5" />
                            Add to Shop
                          </a>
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
            These are starter records loaded from the website source. Connect persistent storage to persist edits.
          </p>
        )}
        </div>
      </CollapsibleSection>
    </section>
  );
}

