'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Plus, Check } from 'lucide-react';
import { ARTIST_PROFILE } from '@/data/artist';
import { ARTWORKS, Artwork, getArtworkImages } from '@/data/artworks';
import { MEDIUM_GROUPS, getWorksForMedium } from '@/data/mediums';
import { GalleryImage } from '@/components/GalleryImage';
import { ArtworkModal } from '@/components/ArtworkModal';

const SHOWCASE_ROTATION_MS = 10000;

const RIBBON_LINKS = [
  { label: 'SHOP', href: '/shop' },
  { label: 'WORKS', href: '/works' },
  { label: 'EXHIBITIONS', href: '/exhibitions' },
  { label: 'COMMISSIONS', href: '/commissions' },
  { label: 'JOURNAL', href: '/journal' },
  { label: 'AWARDS', href: '/awards' },
];

const RIBBON_LOOPS = 6;

interface PreviewSlideProps {
  work: Artwork;
  src?: string;
  sizes: string;
  priority?: boolean;
  imgClassName?: string;
}

function PreviewSlide({ work, src, sizes, priority = false, imgClassName }: PreviewSlideProps) {
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={src ?? work.id}
        className="absolute inset-0"
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{
          duration: 2.2,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <GalleryImage
          protectedArtwork
          src={src ?? work.image}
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

interface MediumCarouselCardProps {
  label: string;
  works: Artwork[];
  startIndex: number;
  sizes: string;
}

function MediumCarouselCard({
  label,
  works,
  startIndex,
  sizes,
}: MediumCarouselCardProps) {
  // Sculptures have several photographs showing the work in the round, so the
  // card moves through every image of every work in the order catalogued.
  const slides = works.flatMap((work) =>
    getArtworkImages(work).map((src, imageIndex) => ({
      key: `${work.id}-${imageIndex}`,
      work,
      src,
    })),
  );

  const [activeIndex, setActiveIndex] = useState(() =>
    slides.length > 0 ? startIndex % slides.length : 0,
  );
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || slides.length < 2) return;

    // Stagger intervals so the cards do not all turn at once.
    const id = window.setInterval(
      () => setActiveIndex((current) => (current + 1) % slides.length),
      9000 + (startIndex % 5) * 700,
    );

    return () => window.clearInterval(id);
  }, [isPaused, startIndex, slides.length]);

  const currentIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const slide = slides[currentIndex];

  if (!slide) return null;

  return (
    <figure
      className="group relative aspect-[4/5] overflow-hidden border border-[#2A2A28] bg-[#181816]"
      aria-label={`${label} — studio work preview`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <PreviewSlide
        work={slide.work}
        src={slide.src}
        sizes={sizes}
        imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
      />

      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#0F0F0E] via-[#0F0F0E]/80 to-transparent px-4 pb-4 pt-14 sm:px-5 sm:pb-5">
        <div className="flex items-end justify-between gap-3">
          <figcaption className="text-base font-light uppercase tracking-[-0.01em] text-[#F5F5F3] sm:text-xl lg:text-2xl">
            {label}
          </figcaption>
          <span className="shrink-0 pb-1 text-[9px] tabular-nums tracking-[0.14em] text-[#B8B8B3]">
            {String(currentIndex + 1).padStart(2, '0')} /{' '}
            {String(slides.length).padStart(2, '0')}
          </span>
        </div>

        <div className="mt-3 flex gap-1" aria-hidden="true">
          {slides.map((item, index) => (
            <span
              key={item.key}
              className={`h-px flex-1 transition-colors duration-500 ${
                index === currentIndex ? 'bg-[#F5F5F3]' : 'bg-[#4A4A46]'
              }`}
            />
          ))}
        </div>
      </div>
    </figure>
  );
}

export function HomeClient({ artworks = ARTWORKS }: { artworks?: Artwork[] }) {
  const showcaseWorks = artworks.slice(0, 4);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);
  const [featuredIndex, setFeaturedIndex] = useState(2);
  const [isHeroPaused, setIsHeroPaused] = useState(false);

  // Marquee manual interaction (drag / swipe) on top of the CSS auto-scroll.
  const ribbonStripRef = useRef<HTMLDivElement>(null);
  const ribbonDragRef = useRef<HTMLDivElement>(null);
  const ribbonGesture = useRef({
    active: false,
    captured: false,
    pointerId: -1,
    lastX: 0,
    travelled: 0,
    offset: 0,
    suppressClickUntil: 0,
  });
  const [isRibbonDragging, setIsRibbonDragging] = useState(false);
  const isRibbonPaused = isRibbonDragging;

  // Width of a single repeated row. Shifting by exactly this distance is
  // visually identical, so it can be used to wrap drag offset invisibly.
  const getRibbonLoopWidth = () => {
    const strip = ribbonStripRef.current;
    if (!strip) return 0;
    const width = strip.getBoundingClientRect().width;
    return width ? width / RIBBON_LOOPS : 0;
  };

  const applyRibbonOffset = () => {
    const node = ribbonDragRef.current;
    if (node) {
      node.style.transform = `translate3d(${ribbonGesture.current.offset}px, 0, 0)`;
    }
  };

  const wrapRibbonOffset = () => {
    const loopWidth = getRibbonLoopWidth();
    if (!loopWidth) return;
    const gesture = ribbonGesture.current;
    // Keep the offset inside (-loopWidth, 0] without any visible jump.
    gesture.offset -= Math.ceil(gesture.offset / loopWidth) * loopWidth;
  };

  const handleRibbonPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const gesture = ribbonGesture.current;
    gesture.active = true;
    gesture.captured = false;
    gesture.pointerId = event.pointerId;
    gesture.lastX = event.clientX;
    gesture.travelled = 0;
    setIsRibbonDragging(true);
  };

  const handleRibbonPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = ribbonGesture.current;
    if (!gesture.active || gesture.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - gesture.lastX;
    gesture.lastX = event.clientX;
    gesture.travelled += Math.abs(deltaX);

    // Capture only once a real drag starts, so plain clicks still reach links.
    if (!gesture.captured && gesture.travelled > 6) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.captured = true;
      } catch {
        /* pointer may already be gone */
      }
    }

    if (deltaX === 0) return;
    gesture.offset += deltaX;
    wrapRibbonOffset();
    applyRibbonOffset();
  };

  const endRibbonDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = ribbonGesture.current;
    if (!gesture.active) return;

    gesture.active = false;
    if (gesture.captured) {
      try {
        if (event.currentTarget.hasPointerCapture(gesture.pointerId)) {
          event.currentTarget.releasePointerCapture(gesture.pointerId);
        }
      } catch {
        /* capture already released */
      }
      gesture.captured = false;
    }

    wrapRibbonOffset();
    applyRibbonOffset();
    if (gesture.travelled > 6) {
      gesture.suppressClickUntil = performance.now() + 700;
    }
    setIsRibbonDragging(false);
  };

  const handleRibbonClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    const gesture = ribbonGesture.current;
    if (gesture.travelled > 6 || performance.now() < gesture.suppressClickUntil) {
      // A drag just happened, so don't treat the release as a link click.
      event.preventDefault();
      event.stopPropagation();
      gesture.travelled = 0;
      gesture.suppressClickUntil = 0;
    }
  };

  // Hero carousel controls.
  const featuredWork = showcaseWorks[featuredIndex] ?? artworks[2];
  const upcomingWork =
    showcaseWorks[(featuredIndex + 1) % Math.max(1, showcaseWorks.length)] ?? artworks[3];
  const previousWork =
    showcaseWorks[(featuredIndex - 1 + showcaseWorks.length) % Math.max(1, showcaseWorks.length)] ??
    artworks[0];
  const earlierWork =
    showcaseWorks[(featuredIndex - 2 + showcaseWorks.length) % Math.max(1, showcaseWorks.length)] ??
    artworks[1];

  useEffect(() => {
    if (isHeroPaused || selectedArtwork) return;

    const id = window.setInterval(() => {
      setFeaturedIndex((current) => (current + 1) % Math.max(1, showcaseWorks.length));
    }, SHOWCASE_ROTATION_MS);

    return () => window.clearInterval(id);
  }, [isHeroPaused, selectedArtwork, showcaseWorks.length]);

  const directoryRows = [
    {
      id: 'row-shop',
      title: 'Available Originals & Editions',
      meta: 'ORIGINALS · EDITIONS',
      tag: 'SHOP / ACQUISITIONS',
      summary:
        'The studio welcomes enquiries about original works, editions and commissioned pieces. Availability and pricing for individual works are provided on enquiry.',
      href: '/shop',
      cta: 'EXPLORE AVAILABLE WORKS',
      image: '/images/20211102_145745.jpg',
      imageAlt: 'Work by Peluola Akinkunmi Paul',
    },
    {
      id: 'row-exhibitions',
      title: 'Exhibitions & Events',
      meta: 'NIGERIA & GHANA · 1987–2004',
      tag: 'EXHIBITION HISTORY',
      summary:
        'Explore selected exhibitions and artistic presentations documenting Peluola Akinkunmi Paul’s exhibition history and participation in the visual arts.',
      href: '/exhibitions',
      cta: 'EXPLORE EXHIBITIONS',
      image: '/images/exhibition_gallery_view_1796458025202.jpg',
      imageAlt: 'Gallery exhibition view',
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
              <h1 className="text-[clamp(2.85rem,7.2vw,6.25rem)] font-light uppercase tracking-[-0.025em] leading-[0.88] text-[#F5F5F3]">
                {ARTIST_PROFILE.heroBrand}
              </h1>
              {/* Left flanking small portrait card */}
              <div className="mt-8 md:mt-20 flex items-center justify-between gap-2 sm:justify-start sm:gap-4 md:justify-end md:pr-6">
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

                {/* On phones the second hero word sits beside the first artwork. */}
                <p className="sm:hidden shrink-0 whitespace-nowrap text-[clamp(1.75rem,9.5vw,2.85rem)] font-light uppercase tracking-[-0.025em] leading-[0.88] text-[#F5F5F3]">
                  {ARTIST_PROFILE.heroName}
                </p>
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
              <p className="text-[10px] sm:text-[11px] leading-[1.65] tracking-[0.06em] uppercase text-[#D4D4D0] max-w-md md:max-w-xs">
                {ARTIST_PROFILE.studioWordmark.toUpperCase()} —{' '}
                {ARTIST_PROFILE.artistName}. {ARTIST_PROFILE.disciplineLine}.{' '}
                {ARTIST_PROFILE.heroSubtitle}
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2 sm:flex sm:items-center sm:gap-4 sm:pt-2 md:pt-6">
                <button
                  type="button"
                  onClick={() => setSelectedArtwork(previousWork)}
                  aria-label={`Inspect ${previousWork.title}`}
                  className="group relative w-full sm:w-36 aspect-[2/3] border border-[#2A2A28] bg-[#181816] text-left overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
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
                  className="group relative w-full sm:w-36 aspect-[2/3] border border-[#2A2A28] bg-[#181816] text-left overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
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
          <div className="hidden sm:flex mt-4 relative z-20 justify-end pointer-events-none">
            <p className="text-[clamp(2.85rem,7.2vw,6.25rem)] font-light uppercase tracking-[-0.025em] leading-[0.88] text-[#F5F5F3]">
              {ARTIST_PROFILE.heroName}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: Staggered Two-Tone Typographic Statement */}
      <section className="max-w-[1400px] mx-auto px-6 md:px-10 py-14 md:py-24">
        <div className="space-y-1.5 text-2xl sm:text-4xl lg:text-[2.75rem] font-light uppercase leading-[1.15] tracking-[-0.015em]">
          <p className="text-[#F5F5F3]">AN EVOLVING ARTISTIC PRACTICE</p>
          <p className="text-[#686865] pl-[5%] sm:pl-[6%]">THROUGH PAINTING AND SCULPTURE</p>
          <p className="text-[#F5F5F3] pl-[12%] sm:pl-[16%]">PELUOLA AKINKUNMI PAUL</p>
          <p className="text-[#686865] pl-[22%] sm:pl-[30%]">EXPLORES FORM, MATERIAL AND COLOUR</p>
          <p className="text-[#F5F5F3] pl-[8%] sm:pl-[12%]">ACROSS AFRICAN AND</p>
          <p className="text-[#686865] pl-[28%] sm:pl-[42%]">UNIVERSAL CONCEPTS</p>
        </div>
        <p className="mt-10 max-w-2xl text-[10px] sm:text-[11px] leading-[1.65] tracking-[0.06em] uppercase text-[#B8B8B3]">
          His practice encompasses a diverse range of mediums and techniques,
          bringing together African and universal concepts through visual art.
        </p>
      </section>

      {/* SECTION 3: Asymmetric Curatorial Collage + Rotating Circular Stamp */}
      <section className="max-w-[1400px] mx-auto px-6 md:px-10 py-12 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Left column: Circular rotating studio seal + small lower artwork */}
          <div className="order-1 md:col-span-3 flex flex-row md:flex-col items-center justify-between gap-6 md:gap-16">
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
                protectedArtwork={false}
                src="/images/hero_studio_painting_1796458023993.jpg"
                alt="Painting resting in the studio"
                title="About the Artist"
                className="w-full h-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                sizes="140px"
              />
            </Link>
          </div>

          {/* Center column: Curatorial copy */}
          <div className="order-2 md:col-span-6">
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl lg:text-[2rem] font-light uppercase tracking-[-0.015em] text-[#F5F5F3] leading-snug">
                A Practice Rooted in Experience
              </h2>
              <p className="text-[10px] sm:text-[11px] leading-[1.65] tracking-[0.06em] uppercase text-[#D4D4D0] max-w-md">
                With an artistic practice dating back to 1987, Peluola Akinkunmi Paul
                has developed a multidisciplinary career across painting, sculpture
                and graphic arts. His experience encompasses diverse materials,
                exhibition presentations, commissioned works and the mentorship of
                emerging artists.
              </p>
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.16em] uppercase text-[#F5F5F3] hover:text-white underline underline-offset-4"
              >
                <span>Discover the Artist</span>
                <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
              </Link>
            </div>
          </div>

          {/* Right column: Floating detail frame */}
          <div className="order-4 md:order-3 md:col-span-3 flex flex-col items-end gap-3">
            <Link
              href="/commissions"
              className="group relative w-44 h-32 border border-[#2A2A28] bg-[#181816] block"
              aria-label="Enquire about a bespoke commission"
            >
              <GalleryImage
                protectedArtwork={false}
                src="/images/studio_artist_process_1796458023901.jpg"
                alt="Studio pigments and workbench"
                title="Studio Commissions"
                className="w-full h-full"
                imgClassName="transition-transform duration-500 ease-out group-hover:scale-105"
                sizes="176px"
              />
            </Link>
            <Link
              href="/commissions"
              className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.16em] uppercase text-[#F5F5F3] hover:text-white underline underline-offset-4"
            >
              <span>Enquire About a Commission</span>
              <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
            </Link>
          </div>

          {/* Mediums: each card rotates through works from the studio archive */}
          <div className="order-3 md:order-4 md:col-span-12 mt-4 md:mt-8 space-y-10 md:space-y-14">
            {MEDIUM_GROUPS.map((group, groupIndex) => (
              <div key={group.id}>
                <div className="flex items-end justify-between gap-4 border-b border-[#2A2A28] pb-3">
                  <h3 className="text-2xl sm:text-3xl font-light uppercase tracking-[-0.015em] text-[#F5F5F3] leading-snug">
                    {group.title}
                  </h3>
                  <span className="shrink-0 pb-1 text-[9px] sm:text-[10px] tracking-[0.16em] uppercase text-[#8E8E8A]">
                    {String(group.items.length).padStart(2, '0')} Mediums
                  </span>
                </div>

                <div className="mt-4 sm:mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
                  {group.items.map((medium, itemIndex) => (
                    <MediumCarouselCard
                      key={medium.id}
                      label={medium.label}
                      works={getWorksForMedium(medium, artworks)}
                      startIndex={groupIndex * 4 + itemIndex}
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                  ))}

                  {group.id === 'sculptures' && (
                    <Link
                      href="/commissions"
                      className="group relative aspect-[4/5] border border-[#2A2A28] bg-[#181816] p-4 sm:p-5 flex flex-col justify-between transition-colors hover:border-[#4A4A46] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
                    >
                      <span className="text-[9px] tracking-[0.16em] uppercase text-[#8E8E8A]">
                        Sculpture Studio
                      </span>
                      <span>
                        <span className="block text-sm sm:text-xl lg:text-2xl font-light uppercase leading-snug tracking-[-0.01em] text-[#F5F5F3]">
                          Commission a Sculpture
                        </span>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] tracking-[0.16em] uppercase text-[#F5F5F3] underline underline-offset-4">
                          Enquire
                          <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
                        </span>
                      </span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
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
                    protectedArtwork={false}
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
            className="inline-flex items-center gap-4 text-3xl sm:text-4xl font-light uppercase tracking-wide text-[#F5F5F3] hover:text-white transition-colors group"
          >
            <span>Discover All Works</span>
            <span className="w-9 h-9 sm:w-10 sm:h-10 border border-[#4A4A46] inline-flex items-center justify-center group-hover:border-white transition-colors">
              <Plus className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.5} />
            </span>
          </Link>
        </div>
      </section>

      {/* SECTION 5: Full-Width Typographic Marquee */}
      <section
        aria-label="Studio Navigation Ribbon"
        className="border-t border-b border-[#222220] py-6 overflow-hidden select-none"
      >
        <div
          className={`touch-pan-y ${isRibbonDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handleRibbonPointerDown}
          onPointerMove={handleRibbonPointerMove}
          onPointerUp={endRibbonDrag}
          onPointerCancel={endRibbonDrag}
          onLostPointerCapture={(event) => {
            // Ignore bubbled capture loss from child links (implicit touch capture).
            if (event.target === event.currentTarget) endRibbonDrag(event);
          }}
          onClickCapture={handleRibbonClickCapture}
          onDragStart={(event) => event.preventDefault()}
        >
          <div ref={ribbonDragRef} className="will-change-transform">
            <div
              ref={ribbonStripRef}
              className="animate-marquee"
              style={{ animationPlayState: isRibbonPaused ? 'paused' : 'running' }}
            >
              {Array.from({ length: RIBBON_LOOPS }, (_, loopIdx) => (
                <div
                  key={loopIdx}
                  aria-hidden={loopIdx > 0}
                  className="flex items-center gap-8 pr-8 text-3xl sm:text-5xl lg:text-6xl font-light uppercase tracking-[-0.02em] text-[#F5F5F3] whitespace-nowrap"
                >
                  {RIBBON_LINKS.map((item) => (
                    <React.Fragment key={item.href}>
                      <Link
                        href={item.href}
                        tabIndex={loopIdx > 0 ? -1 : undefined}
                        className="hover:text-[#9A9A95] transition-colors"
                      >
                        {item.label}
                      </Link>
                      <span className="text-[#4A4A46]">/</span>
                    </React.Fragment>
                  ))}
                </div>
              ))}
            </div>
          </div>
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
            protectedArtwork={false}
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
            protectedArtwork={false}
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
            Studio Notes &amp; Updates
          </h2>
          <p className="text-[10px] sm:text-[11px] leading-[1.6] tracking-[0.08em] uppercase text-[#B8B8B3] max-w-xs mx-auto">
            Receive occasional updates on new works, exhibitions, studio developments and selected announcements from Kpeluola Art.
          </p>

          {newsletterSubscribed ? (
            <div className="inline-flex items-center gap-2 border border-[#383835] bg-[#181816] px-4 py-3 text-[11px] uppercase tracking-[0.12em] text-[#F5F5F3]">
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>Thank you. Your Studio Notes &amp; Updates interest was recorded in this browser session.</span>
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
                placeholder="YOUR EMAIL"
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
        artworks={artworks}
        onClose={() => setSelectedArtwork(null)}
        onSelect={(work) => setSelectedArtwork(work)}
      />
    </div>
  );
}
