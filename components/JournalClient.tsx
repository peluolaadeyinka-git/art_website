'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { JOURNAL_POSTS, JournalCategory, JournalPost } from '@/data/journal';
import { GalleryImage } from '@/components/GalleryImage';

type FilterCategory = 'All' | JournalCategory;

const CATEGORIES: FilterCategory[] = [
  'All',
  'Exhibition Announcement',
  'Interview & Media',
  'Studio Notes',
];

export function JournalClient({ initialSlug }: { initialSlug?: string }) {
  const [category, setCategory] = useState<FilterCategory>('All');
  const [activePost, setActivePost] = useState<JournalPost | null>(() => {
    if (!initialSlug) return null;
    return JOURNAL_POSTS.find((p) => p.slug === initialSlug) ?? null;
  });

  useEffect(() => {
    if (!activePost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePost(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePost]);

  const filteredPosts = useMemo(() => {
    if (category === 'All') return JOURNAL_POSTS;
    return JOURNAL_POSTS.filter((p) => p.category === category);
  }, [category]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-12">
      {/* Header */}
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Studio Journal · Exhibition Announcements &amp; Press
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
            Journal &amp; Updates
          </h1>
          <p className="text-xs uppercase tracking-[0.06em] text-[#B8B8B3] max-w-xl leading-relaxed">
            Exhibition announcements, interviews, media appearances, and notes from the studio.
          </p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter journal entries"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#181816] border border-[#2A2A28]"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                    : 'text-[#9A9A95] hover:text-[#F5F5F3]'
                }`}
              >
                {cat === 'All' ? 'All Dispatches' : cat}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] uppercase tracking-[0.12em] text-[#8E8E8A] tabular-nums">
          {filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}
        </span>
      </div>

      {/* Posts List */}
      <div className="space-y-12">
        {filteredPosts.length === 0 ? (
          <div className="border border-[#2A2A28] bg-[#141413] p-10 text-center space-y-3">
            <p className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
              No entries in this category at present.
            </p>
            <p className="text-sm text-[#8E8E8A]">
              Studio updates and media features will be published here as they arise.
            </p>
          </div>
        ) : (
          filteredPosts.map((post, index) => {
          const isLead = index === 0 && category === 'All';
          return (
            <article
              key={post.id}
              className={`grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-[#2A2A28] items-center ${
                isLead ? 'bg-[#141413] border border-[#2A2A28] p-6 md:p-8' : ''
              }`}
            >
              <div className={isLead ? 'lg:col-span-6' : 'lg:col-span-4'}>
                <button
                  type="button"
                  onClick={() => setActivePost(post)}
                  className="block w-full aspect-[16/10] border border-[#2A2A28] overflow-hidden text-left"
                >
                  <GalleryImage
                    protectedArtwork={false}
                    src={post.image}
                    alt={post.imageAlt}
                    title={post.title}
                    className="w-full h-full"
                    imgClassName="transition-transform duration-500 ease-out hover:scale-[1.03]"
                    sizes="(max-width: 1024px) 100vw, 45vw"
                  />
                </button>
              </div>

              <div className={isLead ? 'lg:col-span-6 space-y-4' : 'lg:col-span-8 space-y-3'}>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A]">
                  {post.category} · {post.publicationDate} · {post.readTime}
                </p>
                <h2
                  className={`font-light uppercase tracking-wide text-[#F5F5F3] leading-snug ${
                    isLead ? 'text-2xl md:text-3xl' : 'text-xl md:text-2xl'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActivePost(post)}
                    className="text-left hover:text-white transition-colors"
                  >
                    {post.title}
                  </button>
                </h2>
                <p className="text-[11px] uppercase tracking-wider text-[#7A7A76]">
                  {post.sourceNote}
                </p>
                <p className="text-sm text-[#B8B8B3] leading-relaxed max-w-2xl">
                  {post.excerpt}
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setActivePost(post)}
                    className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] font-medium text-[#F5F5F3] hover:text-white underline underline-offset-4 transition-colors"
                  >
                    <span>Read Full Dispatch</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </article>
          );
          })
        )}
      </div>

      {/* Article Reader Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-[2px] flex items-center justify-center p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activePost.title}
        >
          <div className="relative w-full max-w-3xl max-h-[90vh] bg-[#121211] border border-[#2A2A28] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-[#121211]/95 backdrop-blur-sm px-6 md:px-10 py-4 border-b border-[#2A2A28] flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
                {activePost.category} · {activePost.publicationDate}
              </span>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close article reader"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#F5F5F3] hover:text-white"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-6 md:px-10 py-8 space-y-8">
              <div className="space-y-3">
                <h2 className="text-2xl md:text-4xl font-light uppercase tracking-wide text-[#F5F5F3] leading-tight">
                  {activePost.title}
                </h2>
                <p className="text-xs uppercase tracking-wider text-[#8E8E8A]">
                  {activePost.sourceNote} · {activePost.readTime}
                </p>
              </div>

              <div className="aspect-[16/9] border border-[#2A2A28]">
                <GalleryImage
                  protectedArtwork={false}
                  src={activePost.image}
                  alt={activePost.imageAlt}
                  title={activePost.title}
                  className="w-full h-full"
                  sizes="(max-width: 768px) 100vw, 768px"
                />
              </div>

              {activePost.pullQuote && (
                <blockquote className="py-5 border-t border-b border-[#2A2A28] text-xl font-light uppercase tracking-wide text-[#F5F5F3] leading-snug">
                  {activePost.pullQuote}
                </blockquote>
              )}

              <div className="space-y-5 max-w-prose">
                {activePost.paragraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-base text-[#D4D4D0] leading-relaxed"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
