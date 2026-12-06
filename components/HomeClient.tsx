'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Plus, Check } from 'lucide-react';
import { ARTIST_PROFILE } from '@/data/artist';
import { ARTWORKS, Artwork } from '@/data/artworks';
import { EXHIBITIONS } from '@/data/exhibitions';
import { JOURNAL_POSTS } from '@/data/journal';
import { GalleryImage } from '@/components/GalleryImage';
import { ArtworkModal } from '@/components/ArtworkModal';

const SHOWCASE_WORKS = ARTWORKS.slice(0, 4);
const SHOWCASE_ROTATION_MS = 4500;

interface PreviewSlideProps {
  work: Artwork;
  sizes: string;
  priority?: boolean;
  imgClassName?: string;
}

function PreviewSlide({ work, sizes, priority = false, imgClassName }: PreviewSlideProps) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={work.id}
        className="absolute inset-0"
        initial={reduceMotion ? { opacity: 0 } : { x: '-100%' }}
        animate={{ x: 0, opacity: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
        transition={{
          duration: reduceMotion ? 0.2 : 0.8,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <GalleryImage
          src={work.image}
          alt={work.imageAlt}
          title={work.title}
          priority={priority}
          className="w-full h-full"
          imgClassName={imgClassName}
          sizes={sizes}
          objectPosition={work.objectPosition}
        />
      </motion.div>
    </AnimatePresence>
  );
}

export function HomeClient() {
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [featuredIndex, setFeaturedIndex] = useState(2);
  const [isHeroPaused, setIsHeroPaused] = useState(false);

  // Used in the curatorial collage below, which stays fixed.
  const leftThumbWork = ARTWORKS[1];

  const featuredWork = SHOWCASE_WORKS[featuredIndex] ?? ARTWORKS[2];
  const upcomingWork =
    SHOWCASE_WORKS[(featuredIndex + 1) % SHOWCASE_WORKS.length] ?? ARTWORKS[3];
  const previousWork =
    SHOWCASE_WORKS[(featuredIndex - 1 + SHOWCASE_WORKS.length) % SHOWCASE_WORKS.length] ??
    ARTWORKS[0];
  const earlierWork =
    SHOWCASE_WORKS[(featuredIndex - 2 + SHOWCASE_WORKS.length) % SHOWCASE_WORKS.length] ??
    ARTWORKS[1];

  useEffect(() => {
    if (isHeroPaused || selectedArtwork) return;

    let intervalId: number | undefined;
    const firstTimeoutId = window.setTimeout(() => {
      setFeaturedIndex((current) => (current + 1) % SHOWCASE_WORKS.length);
      intervalId = window.setInterval(() => {
        setFeaturedIndex((current) => (current + 1) % SHOWCASE_WORKS.length);
      }, SHOWCASE_ROTATION_MS);
    }, SHOWCASE_ROTATION_MS / 2);

    return () => {
      window.clearTimeout(firstTimeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [isHeroPaused, selectedArtwork]);

  const upcomingExh = EXHIBITIONS.find((e) => e.status === 'Upcoming') ?? EXHIBITIONS[0];
  const latestPost = JOURNAL_POSTS[0];

  const directoryRows = [
    {
      id: 'row-shop',
      title: 'Available Originals & Editions',
      meta: 'DEMO CATALOG · COLLECTOR BAG ACTIVE',
      tag: 'SHOP / ACQUISITIONS',
      summary:
        'EXPLORE AVAILABLE PAINTINGS, WORKS ON PAPER, AND SIGNED LIMITED EDITIONS WITH EDITABLE PRICING.',
      href: '/shop',
      cta: 'ENTER SHOP',
      image: '/images/artwork_oil_horizon_1796458024395.jpg',
      imageAlt: 'Demonstration oil painting on raw linen available in the studio shop',
    },
    {
      id: 'row-exhibitions',
      title: upcomingExh.title,
      meta: `${upcomingExh.dates} · ${upcomingExh.status.toUpperCase()}`,
      tag: `${upcomingExh.format.toUpperCase()} · ${upcomingExh.location.toUpperCase()}`,
      summary: `${upcomingExh.venue} — ${upcomingExh.curatorNote}`,
      href: '/exhibitions',
      cta: 'VIEW EXHIBITIONS & AWARDS',
      image: '/images/exhibition_gallery_view_1796458025202.jpg',
      imageAlt: 'Demonstration gallery exhibition space',
    },
    {
      id: 'row-journal',
      title: latestPost.title,
      meta: `${latestPost.publicationDate} · ${latestPost.category.toUpperCase()}`,
      tag: 'JOURNAL / COMMISSIONS',
      summary: `${latestPost.excerpt} BESPOKE COMMISSION BRIEFS ALSO OPEN.`,
      href: '/journal',
      cta: 'READ JOURNAL & COMMISSIONS',
      image: '/images/studio_artist_process_1796458023901.jpg',
      imageAlt: 'Demonstration artist workbench with pigments and sketchbook',
    },
  ];

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) return;
    setNewsletterSubscribed(true);
    setNewsletterEmail('');
  };

  return (
    <div className="bg-[#0F0F0E] text-[#F5F5F3] overflow-x-clip">
      {/* SECTION 1: Oversized Split-Overlap Hero */}
      <section
        className="max-w-[1400px] mx-auto px-6 md:px-10 pt-8 pb-20 md:pt-12 md:pb-28"
        data-hero-rotation="true"
        onFocusCapture={() => setIsHeroPaused(true)}
        onBlurCapture={() => setIsHeroPaused(false)}
      >
        <div className="relative">
          {/* Desktop Overlapping Composition */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center relative">
            {/* Top-left oversized word */}
            <div className="md:col-span-4 z-20 md:self-start md:pt-2">
              <h1 className="text-[clamp(2.85rem,7.2vw,6.25rem)] font-light uppercase tracking-[-0.025em] leading-[0.88] text-[#F5F5F3] md:whitespace-nowrap">
                [ARTIST]
              </h1>
              {/* Left flanking small portrait card */}
              <div className="mt-10 md:mt-20 flex md:justify-end md:pr-6">
                <button
                  type="button"
                  onClick={() => setSelectedArtwork(upcomingWork)}
                  aria-label={`Inspect ${upcomingWork.title}`}
                  className="group relative w-32 sm:w-36 aspect-[2/3] border border-[#2A2A28] bg-[#181816] text-left overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
                >
                  <PreviewSlide
                    work={upcomingWork}
                    sizes="144px"
                    imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 right-1.5 w-6 h-6 bg-[#0F0F0E]/85 text-[#F5F5F3] inline-flex items-center justify-center"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </span>
                </button>
              </div>
            </div>

            {/* Center tall artwork */}
            <div className="md:col-span-4 z-10 flex justify-center">
              <button
                type="button"
                onClick={() => setSelectedArtwork(featuredWork)}
                aria-label={`Inspect ${featuredWork.title}`}
                className="group relative w-full max-w-[380px] aspect-[3/4] border border-[#2A2A28] bg-[#181816] overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
              >
                <PreviewSlide
                  work={featuredWork}
                  priority
                  sizes="(max-width: 768px) 100vw, 380px"
                  imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
              </button>
            </div>

            {/* Top-right statement + 2 small portrait cards */}
            <div className="md:col-span-4 z-20 flex flex-col justify-between space-y-10 md:self-start md:pt-2">
              <p className="text-[10px] sm:text-[11px] leading-[1.65] tracking-[0.06em] uppercase text-[#D4D4D0] max-w-xs">
                {ARTIST_PROFILE.disciplineLine}. {ARTIST_PROFILE.heroTitle}
              </p>

              <div className="flex items-center gap-4 pt-2 md:pt-6">
                <button
                  type="button"
                  onClick={() => setSelectedArtwork(previousWork)}
                  aria-label={`Inspect ${previousWork.title}`}
                  className="group relative w-32 sm:w-36 aspect-[2/3] border border-[#2A2A28] bg-[#181816] text-left overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
                >
                  <PreviewSlide
                    work={previousWork}
                    sizes="144px"
                    imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 right-1.5 w-6 h-6 bg-[#0F0F0E]/85 text-[#F5F5F3] inline-flex items-center justify-center"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedArtwork(earlierWork)}
                  aria-label={`Inspect ${earlierWork.title}`}
                  className="group relative w-32 sm:w-36 aspect-[2/3] border border-[#2A2A28] bg-[#181816] text-left overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
                >
                  <PreviewSlide
                    work={earlierWork}
                    sizes="144px"
                    imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 right-1.5 w-6 h-6 bg-[#0F0F0E]/85 text-[#F5F5F3] inline-flex items-center justify-center"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom-right oversized overlapping word */}
          <div className="mt-4 md:-mt-10 relative z-20 flex justify-end pointer-events-none">
            <p className="text-[clamp(2.85rem,7.2vw,6.25rem)] font-light uppercase tracking-[-0.025em] leading-[0.88] text-[#F5F5F3]">
              [NAME]
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: Staggered Two-Tone Typographic Statement */}
      <section className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-24">
        <div className="space-y-1.5 text-2xl sm:text-4xl lg:text-[2.75rem] font-light uppercase leading-[1.15] tracking-[-0.015em]">
          <p className="text-[#F5F5F3]">{ARTIST_PROFILE.artistName} STUDIO</p>
          <p className="text-[#686865] pl-[5%] sm:pl-[6%]">IS PLEASED TO PRESENT</p>
          <p className="text-[#F5F5F3] pl-[12%] sm:pl-[16%]">AN ONGOING BODY OF WORK</p>
          <p className="text-[#686865] pl-[22%] sm:pl-[30%]">EXPLORING PIGMENT, TEXTURE</p>
          <p className="text-[#F5F5F3] pl-[8%] sm:pl-[12%]">EXHIBITIONS, EDITIONS AND</p>
          <p className="text-[#686865] pl-[28%] sm:pl-[42%]">BESPOKE COMMISSIONS</p>
        </div>
      </section>

      {/* SECTION 3: Asymmetric Curatorial Collage + Rotating Circular Stamp */}
      <section className="max-w-[1400px] mx-auto px-6 md:px-10 py-12 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left column: Circular rotating studio seal + small lower artwork */}
          <div className="md:col-span-3 flex flex-col justify-between items-start md:items-center gap-16 md:gap-48">
            <div className="w-28 h-28 animate-spin-slow" aria-hidden="true">
              <svg viewBox="0 0 120 120" className="w-full h-full">
                <defs>
                  <path
                    id="studio-seal-path"
                    d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
                  />
                </defs>
                <text
                  fill="#B8B8B3"
                  fontSize="7.5"
                  letterSpacing="3.2"
                  className="uppercase"
                >
                  <textPath href="#studio-seal-path" startOffset="0%">
                    STUDIO ARCHIVE · EXHIBITIONS · WORKS ·
                  </textPath>
                </text>
              </svg>
            </div>

            <Link
              href="/about"
              className="group relative w-32 h-36 border border-[#2A2A28] bg-[#181816] block"
              aria-label="Read artist biography and studio practice"
            >
              <GalleryImage
                src="/images/hero_studio_painting_1796458023993.jpg"
                alt="Demonstration painting resting in studio"
                title="About the Artist"
                className="w-full h-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                sizes="140px"
              />
            </Link>
          </div>

          {/* Center column: Curatorial copy + large vertical artwork */}
          <div className="md:col-span-6 space-y-8">
            <p className="text-[10px] sm:text-[11px] leading-[1.65] tracking-[0.06em] uppercase text-[#D4D4D0] max-w-md">
              {ARTIST_PROFILE.statementPullQuote} EXPLORE THE FULL CATALOGUE OF DEMONSTRATION WORKS, BIOGRAPHY PLACEHOLDERS, AND UPCOMING EXHIBITION ANNOUNCEMENTS.
            </p>

            <button
              type="button"
              onClick={() => setSelectedArtwork(leftThumbWork)}
              className="group block w-full aspect-[4/5] border border-[#2A2A28] bg-[#181816] text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
              aria-label={`Inspect ${leftThumbWork.title}`}
            >
              <GalleryImage
                src={leftThumbWork.image}
                alt={leftThumbWork.imageAlt}
                title={leftThumbWork.title}
                className="w-full h-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </button>
          </div>

          {/* Right column: Floating detail frame */}
          <div className="md:col-span-3 flex justify-end">
            <Link
              href="/commissions"
              className="group relative w-44 h-32 border border-[#2A2A28] bg-[#181816] block"
              aria-label="Request a bespoke commission"
            >
              <GalleryImage
                src="/images/studio_artist_process_1796458023901.jpg"
                alt="Demonstration studio pigments and workbench"
                title="Studio Commissions"
                className="w-full h-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                sizes="176px"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4: Horizontal Index Rows (Mirroring ADDITIONAL CREATORS) */}
      <section className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="border-b border-[#2A2A28] pb-4">
          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-light uppercase tracking-[-0.015em] text-[#F5F5F3]">
            Selected Highlights
          </h2>
        </div>

        <div className="divide-y divide-[#2A2A28] border-b border-[#2A2A28]">
          {directoryRows.map((row) => (
            <article
              key={row.id}
              className="py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch"
            >
              <div className="md:col-span-5">
                <Link
                  href={row.href}
                  className="group block w-full aspect-[16/10] border border-[#2A2A28] bg-[#181816] overflow-hidden"
                >
                  <GalleryImage
                    src={row.image}
                    alt={row.imageAlt}
                    title={row.title}
                    className="w-full h-full"
                    imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    sizes="(max-width: 768px) 100vw, 40vw"
                  />
                </Link>
              </div>

              <div className="md:col-span-7 flex flex-col justify-between space-y-6 py-1">
                <div className="space-y-2">
                  <h3 className="text-2xl sm:text-3xl font-light uppercase tracking-tight text-[#F5F5F3]">
                    <Link href={row.href} className="hover:text-white transition-colors">
                      {row.title}
                    </Link>
                  </h3>
                  <p className="text-[10px] tracking-[0.14em] uppercase text-[#8E8E8A] tabular-nums">
                    {row.meta}
                  </p>
                  <p className="text-[10px] tracking-[0.14em] uppercase text-[#B8B8B3] pt-1">
                    {row.tag}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-[9px] tracking-[0.16em] uppercase text-[#6E6E6A]">
                    Overview
                  </p>
                  <p className="text-[11px] leading-[1.6] tracking-[0.05em] uppercase text-[#D4D4D0] max-w-xl">
                    {row.summary}
                  </p>
                  <div className="pt-1">
                    <Link
                      href={row.href}
                      className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.16em] uppercase text-[#F5F5F3] hover:text-white underline underline-offset-4"
                    >
                      <span>{row.cta}</span>
                      <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Centered Discover More Control */}
        <div className="pt-10 flex justify-center">
          <Link
            href="/works"
            className="inline-flex items-center gap-2.5 text-[10px] tracking-[0.18em] uppercase text-[#F5F5F3] hover:text-white transition-colors group"
          >
            <span>Discover All Works</span>
            <span className="w-5 h-5 border border-[#4A4A46] inline-flex items-center justify-center group-hover:border-white transition-colors">
              <Plus className="w-3 h-3" strokeWidth={1.5} />
            </span>
          </Link>
        </div>
      </section>

      {/* SECTION 5: Full-Width Typographic Marquee */}
      <section
        aria-label="Studio Navigation Ribbon"
        className="border-t border-b border-[#222220] py-6 overflow-hidden select-none"
      >
        <div className="animate-marquee">
          {[0, 1].map((loopIdx) => (
            <div
              key={loopIdx}
              className="flex items-center gap-8 pr-8 text-3xl sm:text-5xl lg:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3] whitespace-nowrap"
            >
              <Link href="/shop" className="hover:text-[#9A9A95] transition-colors">
                SHOP
              </Link>
              <span className="text-[#4A4A46]">/</span>
              <Link href="/works" className="hover:text-[#9A9A95] transition-colors">
                WORKS
              </Link>
              <span className="text-[#4A4A46]">/</span>
              <Link href="/exhibitions" className="hover:text-[#9A9A95] transition-colors">
                EXHIBITIONS
              </Link>
              <span className="text-[#4A4A46]">/</span>
              <Link href="/commissions" className="hover:text-[#9A9A95] transition-colors">
                COMMISSIONS
              </Link>
              <span className="text-[#4A4A46]">/</span>
              <Link href="/journal" className="hover:text-[#9A9A95] transition-colors">
                JOURNAL
              </Link>
              <span className="text-[#4A4A46]">/</span>
              <Link href="/awards" className="hover:text-[#9A9A95] transition-colors">
                AWARDS
              </Link>
              <span className="text-[#4A4A46]">/</span>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 6: Atmospheric Newsletter Subscribe Band */}
      <section className="relative py-24 md:py-32 px-6 overflow-hidden">
        {/* Subtle symmetrical atmospheric texture flanks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 opacity-20 hidden md:block"
        >
          <GalleryImage
            src="/images/hero_studio_painting_1796458023993.jpg"
            alt=""
            className="w-full h-full grayscale"
            sizes="33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0F0F0E]" />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/3 opacity-20 hidden md:block"
        >
          <GalleryImage
            src="/images/artwork_oil_horizon_1796458024395.jpg"
            alt=""
            className="w-full h-full grayscale"
            sizes="33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#0F0F0E]" />
        </div>

        <div className="relative z-10 max-w-md mx-auto text-center space-y-5">
          <p className="text-[10px] tracking-[0.18em] uppercase text-[#8E8E8A]">
            Newsletter
          </p>
          <h2 className="text-3xl sm:text-4xl font-light uppercase tracking-wide text-[#F5F5F3]">
            Subscribe
          </h2>
          <p className="text-[10px] sm:text-[11px] leading-[1.6] tracking-[0.08em] uppercase text-[#B8B8B3] max-w-xs mx-auto">
            Join our list to receive exhibition announcements, new works, and studio dispatches
          </p>

          {newsletterSubscribed ? (
            <div className="inline-flex items-center gap-2 border border-[#383835] bg-[#181816] px-4 py-3 text-[11px] uppercase tracking-[0.12em] text-[#F5F5F3]">
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>Preview subscription recorded (configure email provider to activate)</span>
            </div>
          ) : (
            <form
              onSubmit={handleNewsletter}
              className="flex items-stretch max-w-xs mx-auto pt-2"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="YOUREMAIL.COM"
                className="flex-1 min-w-0 bg-[#0F0F0E]/90 border border-[#383835] px-3.5 py-2.5 text-[11px] uppercase tracking-[0.12em] text-[#F5F5F3] placeholder:text-[#6E6E6A] focus:outline-none focus:border-[#F5F5F3]"
              />
              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="w-11 border border-l-0 border-[#383835] bg-[#181816] text-[#F5F5F3] inline-flex items-center justify-center hover:bg-[#F5F5F3] hover:text-[#0F0F0E] transition-colors"
              >
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          )}
        </div>
      </section>

      <ArtworkModal
        artwork={selectedArtwork}
        artworks={ARTWORKS}
        onClose={() => setSelectedArtwork(null)}
        onSelect={(work) => setSelectedArtwork(work)}
      />
    </div>
  );
}
