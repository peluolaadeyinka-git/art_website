import type { Metadata } from 'next';
import Link from 'next/link';
import { AWARDS } from '@/data/awards';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Awards & Recognition',
  description: `Awards, fellowships, residencies, and institutional recognition for ${ARTIST_PROFILE.artistName}.`,
};

export default function AwardsPage() {
  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-14">
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Professional Recognition · Editable Placeholders
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
            Awards &amp; Recognition
          </h1>
          <p className="text-xs uppercase tracking-[0.06em] text-[#B8B8B3] max-w-xl leading-relaxed">
            Structured record for prizes, grants, artist residencies, and public collections. Replace placeholder entries with verified honors in data/awards.ts.
          </p>
        </div>
      </div>

      <div className="divide-y divide-[#2A2A28] border-t border-b border-[#2A2A28]">
        {AWARDS.map((item) => (
          <article
            key={item.id}
            className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-baseline"
          >
            <div className="lg:col-span-3 space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#F5F5F3]">
                {item.category}
              </p>
              <p className="text-xs text-[#8E8E8A] tabular-nums">{item.year}</p>
            </div>

            <div className="lg:col-span-5 space-y-1.5">
              <h2 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3]">
                {item.title}
              </h2>
              <p className="text-xs uppercase tracking-[0.08em] text-[#B8B8B3]">
                {item.organization} — {item.location}
              </p>
            </div>

            <div className="lg:col-span-4">
              <p className="text-sm text-[#9A9A95] leading-relaxed">{item.note}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="bg-[#141413] border border-[#2A2A28] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3]">
            Press &amp; Exhibition Inquiries
          </h2>
          <p className="text-sm text-[#9A9A95]">
            For institutional loans, jury documentation, or press kits, contact the studio directly.
          </p>
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center justify-center px-5 py-3 bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
        >
          Contact the Studio
        </Link>
      </div>
    </div>
  );
}
