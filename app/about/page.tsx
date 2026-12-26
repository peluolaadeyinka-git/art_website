import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { ARTIST_PROFILE } from '@/data/artist';
import { AWARDS } from '@/data/awards';
import { GalleryImage } from '@/components/GalleryImage';

export const metadata: Metadata = {
  title: 'About the Artist',
  description: `Artist biography, creative journey, studio materials, and recognition for ${ARTIST_PROFILE.artistName}.`,
};

const MENTORED_ARTISTS: { name: string; practice: string | null; url: string | null }[] = [
  {
    name: 'Tope Fatunbi',
    practice: 'TOPFAT ART',
    url: 'https://www.facebook.com/tope.fatunmbi.3/',
  },
  {
    name: 'Eyitayo Alagbe',
    practice: 'JAYMAN ART',
    url: 'https://www.instagram.com/eyitayo_alagbe/',
  },
  {
    name: 'Adekile Adedamola',
    practice: 'art by kile',
    url: 'https://www.instagram.com/art_by_kile?knvt=aDN5OWhiZWV5aXlj',
  },
  {
    name: 'Oyeniran Ayodeji',
    practice: 'dejavu01',
    url: 'https://www.facebook.com/share/1FpNPaDrDJ/',
  },
  {
    name: 'Folusho Akinwusi',
    practice: 'NeoKreations',
    url: 'https://www.instagram.com/neokreations/',
  },
  {
    name: 'Taiwo Adegoke',
    practice: 'Taiwo Artz',
    url: 'https://www.facebook.com/Fimile112',
  },
  { name: 'Rilwan Lawal', practice: null, url: null },
  { name: 'Ola Nurudeen', practice: null, url: null },
];

export default function AboutPage() {
  return (
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-20">
      {/* Header */}
      <div className="border-b border-[#2A2A28] pb-8 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">
          Meet the Artist
        </p>
        <h1 className="text-4xl md:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3]">
          {ARTIST_PROFILE.artistName}
        </h1>
        <p className="text-xs uppercase tracking-[0.1em] text-[#B8B8B3] max-w-2xl leading-relaxed">
          {ARTIST_PROFILE.disciplineLine} · {ARTIST_PROFILE.location}
        </p>
      </div>

      {/* Editorial Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 space-y-8">
          <div className="aspect-square border border-[#2A2A28]">
            <GalleryImage
              protectedArtwork={false}
              src="/images/20230917_152554_portrait.jpg"
              alt={`${ARTIST_PROFILE.artistName}, the artist, with his partner Peluola Adekemi Stella`}
              title="Artist Portrait"
              priority
              className="w-full h-full"
              sizes="(max-width: 1024px) 100vw, 60vw"
            />
          </div>
          <p className="text-[11px] uppercase tracking-wider text-[#7A7A76] -mt-5">
            The artist, {ARTIST_PROFILE.artistName}, and his partner, Peluola Adekemi Stella.
          </p>

          <blockquote className="py-6 border-t border-b border-[#2A2A28] text-2xl font-light uppercase tracking-wide text-[#F5F5F3] leading-snug">
            {ARTIST_PROFILE.statementPullQuote}
          </blockquote>

          <div className="space-y-6 max-w-prose">
            {ARTIST_PROFILE.biographyParagraphs.map((para, idx) => (
              <p
                key={idx}
                className="text-base text-[#D4D4D0] leading-relaxed"
              >
                {para}
              </p>
            ))}
          </div>
        </div>

        {/* Margin Notes & Studio Specifications */}
        <aside className="lg:col-span-5 space-y-8">
          <div className="border border-[#2A2A28] bg-[#141413] p-8 space-y-6">
            <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E8E8A]">
              Studio &amp; Material Notes
            </h2>
            <dl className="divide-y divide-[#262624]">
              {ARTIST_PROFILE.practiceNotes.map((note) => (
                <div key={note.label} className="py-4 first:pt-0 last:pb-0 space-y-1">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7A7A76]">
                    {note.label}
                  </dt>
                  <dd className="text-sm text-[#F5F5F3] leading-relaxed">{note.detail}</dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="border border-[#2A2A28] bg-[#141413]">
            <div className="aspect-[4/3]">
              <GalleryImage
                protectedArtwork={false}
                src="/images/studio_artist_process_1796458023901.jpg"
                alt="Studio worktable with pigment jars, brushes, and open sketchbook"
                title="Studio Workbench"
                className="w-full h-full"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
            <figcaption className="border-t border-[#2A2A28] px-4 py-3 text-[10px] uppercase tracking-[0.14em] text-[#7A7A76]">
              Studio materials and workbench
            </figcaption>
          </figure>

          <div className="border border-[#2A2A28] bg-[#181816] p-8 space-y-4">
            <h2 className="text-2xl font-light uppercase tracking-wide text-[#F5F5F3]">
              Exhibitions &amp; Commissions
            </h2>
            <p className="text-sm text-[#9A9A95] leading-relaxed">
              View the artist’s documented exhibition history or submit a commission enquiry.
            </p>
            <div className="flex flex-col gap-3 pt-2">
              <Link
                href="/exhibitions"
                className="inline-flex items-center justify-between px-4 py-3 bg-[#0F0F0E] border border-[#2E2E2B] text-[11px] uppercase tracking-[0.14em] font-medium text-[#F5F5F3] hover:border-[#F5F5F3] transition-colors"
              >
                <span>Exhibitions Archive</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
              <Link
                href="/commissions"
                className="inline-flex items-center justify-between px-4 py-3 bg-[#F5F5F3] text-[#0F0F0E] text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-white transition-colors"
              >
                <span>Commission an Artwork</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            </div>
          </div>
        </aside>
      </section>

      {/* Creative Journey Milestones */}
      <section className="border-t border-[#2A2A28] pt-16 space-y-10">
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
            Creative Journey
          </p>
          <h2 className="text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
            Studio Milestones
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {ARTIST_PROFILE.creativeJourneyMilestones.map((milestone, idx) => (
            <div
              key={idx}
              className="border-t border-[#F5F5F3] pt-5 space-y-3"
            >
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E8E8A] tabular-nums">
                0{idx + 1}. · {milestone.period}
              </p>
              <h3 className="text-xl font-light uppercase tracking-wide text-[#F5F5F3]">
                {milestone.title}
              </h3>
              <p className="text-sm text-[#9A9A95] leading-relaxed">
                {milestone.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Awards & Recognition Summary */}
      <section className="border-t border-[#2A2A28] pt-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
              Recognition &amp; Affiliations
            </p>
            <h2 className="text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
              Recognition
            </h2>
          </div>
          <Link
            href="/awards"
            className="text-[11px] uppercase tracking-[0.14em] font-medium text-[#F5F5F3] hover:text-white underline underline-offset-4 whitespace-nowrap"
          >
            View Complete Record
          </Link>
        </div>

        <div className="divide-y divide-[#2A2A28] border-t border-b border-[#2A2A28]">
          {AWARDS.slice(0, 3).map((award) => (
            <div
              key={award.id}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
            >
              <span className="md:col-span-2 text-[11px] uppercase tracking-wider text-[#8E8E8A] tabular-nums">
                {award.year !== '—' ? `${award.year} · ` : ''}
                {award.category}
              </span>
              <span className="md:col-span-5 text-lg font-light uppercase tracking-wide text-[#F5F5F3]">
                {award.title}
              </span>
              <span className="md:col-span-5 text-sm text-[#9A9A95]">
                {award.organization} · {award.location}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Artists Mentored */}
      <section className="border-t border-[#2A2A28] pt-16 space-y-6">
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8E8A]">
            Mentorship
          </p>
          <h2 className="text-3xl font-light uppercase tracking-wide text-[#F5F5F3]">
            Artists Mentored
          </h2>
        </div>
        <p className="text-sm text-[#9A9A95] leading-relaxed max-w-2xl">
          Alongside his own practice, {ARTIST_PROFILE.artistName} has trained and
          mentored apprentices who have gone on to become practising artists,
          contributing to the wider development of the visual arts.
        </p>

        <div className="divide-y divide-[#2A2A28] border-t border-b border-[#2A2A28]">
          {MENTORED_ARTISTS.map((artist) => {
            const content = (
              <>
                <span className="text-lg font-light uppercase tracking-wide text-[#F5F5F3] group-hover:text-white transition-colors">
                  {artist.name}
                </span>
                {artist.practice && (
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#8E8E8A]">
                    {artist.practice}
                  </span>
                )}
              </>
            );

            return artist.url ? (
              <a
                key={artist.name}
                href={artist.url}
                target="_blank"
                rel="noopener noreferrer"
                className="py-4 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 hover:text-white transition-colors group"
              >
                {content}
              </a>
            ) : (
              <div
                key={artist.name}
                className="py-4 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1"
              >
                {content}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
