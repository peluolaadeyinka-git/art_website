'use client';

import React, { useState, useMemo } from 'react';
import { EXHIBITIONS, ExhibitionStatus } from '@/data/exhibitions';

type FilterStatus = 'All' | ExhibitionStatus;

export function ExhibitionsClient() {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('All');

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return EXHIBITIONS;
    return EXHIBITIONS.filter((item) => item.status === statusFilter);
  }, [statusFilter]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-16">
      {/* Header */}
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Exhibition History
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
            Exhibitions
          </h1>
          <p className="text-xs uppercase tracking-[0.06em] text-[#B8B8B3] max-w-xl leading-relaxed">
            Documented solo and group exhibitions in Nigeria and Ghana, 1987–2004.
          </p>
        </div>
      </div>

      {/* Filter Tabs & Chronological List */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Filter exhibitions by status"
            className="inline-flex items-center gap-1 p-1 bg-[#181816] border border-[#2A2A28]"
          >
            {(['All', 'Past'] as FilterStatus[]).map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#F5F5F3] text-[#0F0F0E]'
                      : 'text-[#9A9A95] hover:text-[#F5F5F3]'
                  }`}
                >
                  {tab === 'All' ? 'All Exhibitions' : tab}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] uppercase tracking-[0.12em] text-[#8E8E8A] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="border border-[#2A2A28] bg-[#141413] p-10 text-center space-y-3">
            <p className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
              No exhibition records are listed here at this time.
            </p>
            <p className="text-sm text-[#8E8E8A]">
              Please check back for further exhibition history and announcements.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#2A2A28] border-t border-b border-[#2A2A28]">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-baseline"
              >
                <div className="lg:col-span-3 space-y-1">
                  <p className="text-[10px] text-[#F5F5F3] font-medium uppercase tracking-[0.14em]">
                    {item.status} · {item.format}
                  </p>
                  <p className="text-xs text-[#8E8E8A] tabular-nums">{item.dates}</p>
                </div>

                <div className="lg:col-span-5 space-y-1.5">
                  <h3 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3]">
                    {item.title}
                  </h3>
                  <p className="text-xs uppercase tracking-[0.08em] text-[#B8B8B3]">
                    {item.venue} — {item.location}
                  </p>
                </div>

                <div className="lg:col-span-4">
                  <p className="text-sm text-[#9A9A95] leading-relaxed">
                    {item.curatorNote}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
