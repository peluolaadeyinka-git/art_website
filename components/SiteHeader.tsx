'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ShoppingBag } from 'lucide-react';
import { ARTIST_PROFILE } from '@/data/artist';
import { useCart } from '@/components/CartProvider';
import { cn } from '@/lib/utils';

const PRIMARY_NAV = [
  { label: 'Works', href: '/works' },
  { label: 'Shop', href: '/shop' },
  { label: 'Exhibitions', href: '/exhibitions' },
  { label: 'About', href: '/about' },
  { label: 'Journal', href: '/journal' },
];

const MOBILE_ALL_NAV = [
  { label: 'Home', href: '/' },
  { label: 'Works', href: '/works' },
  { label: 'Shop', href: '/shop' },
  { label: 'Exhibitions', href: '/exhibitions' },
  { label: 'Awards', href: '/awards' },
  { label: 'About', href: '/about' },
  { label: 'Commissions', href: '/commissions' },
  { label: 'Journal', href: '/journal' },
  { label: 'Contact', href: '/contact' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const { totalCount, openCart, isHydrated } = useCart();
  const mobileOpen = openPath === pathname;
  const setMobileOpen = (open: boolean) => setOpenPath(open ? pathname : null);

  return (
    <>
      <header className="sticky top-0 z-40 h-14 bg-[#0F0F0E]/95 backdrop-blur-sm border-b border-[#222220]">
        <div className="max-w-[1400px] mx-auto h-full px-6 md:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <Link
            href="/"
            aria-label={`${ARTIST_PROFILE.studioWordmark} — Home`}
            className="flex items-center gap-2.5 text-[11px] font-normal uppercase tracking-[0.18em] text-[#F5F5F3] whitespace-nowrap shrink-0 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
          >
            <Image
              src="/images/kpeluola-roundel.png"
              alt={`${ARTIST_PROFILE.studioWordmark} mark`}
              width={38}
              height={38}
              priority
              className="h-[38px] w-[38px] object-contain"
            />
            <span>{ARTIST_PROFILE.studioWordmark}</span>
          </Link>

          {/* Zone 2: 5 concise single-line text links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-8 lg:gap-12 text-[11px] font-normal uppercase tracking-[0.16em] text-[#9A9A95]"
          >
            {PRIMARY_NAV.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== '/' && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F5F5F3] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white',
                    isActive && 'text-[#F5F5F3]'
                  )}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-px bg-[#F5F5F3]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action on desktop, mobile menu button on small viewports */}
          <div className="flex items-center shrink-0">
            <Link
              href="/contact"
              className="hidden md:inline-flex items-center justify-center text-[11px] font-normal uppercase tracking-[0.16em] text-[#F5F5F3] border border-[#383835] px-4 py-1.5 hover:bg-[#F5F5F3] hover:text-[#0F0F0E] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
            >
              Contact
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-[#F5F5F3] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-[#0F0F0E] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div className="h-14 px-6 flex items-center justify-between border-b border-[#262624]">
            <Link href="/" aria-label={`${ARTIST_PROFILE.studioWordmark} — Home`} className="flex items-center gap-2.5">
              <Image
                src="/images/kpeluola-roundel.png"
                alt={`${ARTIST_PROFILE.studioWordmark} mark`}
                width={34}
                height={34}
                className="h-[34px] w-[34px] object-contain"
              />
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#F5F5F3]">
                {ARTIST_PROFILE.studioWordmark}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-[#F5F5F3]"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-6 py-8 flex flex-col gap-1">
            {MOBILE_ALL_NAV.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'py-3.5 text-lg font-light uppercase tracking-[0.12em] border-b border-[#222220] transition-colors',
                    isActive ? 'text-white font-normal' : 'text-[#9A9A95]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-6 border-t border-[#262624]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openCart();
              }}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#F5F5F3] text-[#0F0F0E] px-4 py-3 text-xs uppercase tracking-[0.16em] font-medium"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              <span>
                Collector Bag {isHydrated && totalCount > 0 ? `(${totalCount})` : ''}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Subtle Floating Collector Bag Trigger (only shown when items exist in bag) */}
      {isHydrated && totalCount > 0 && (
        <button
          type="button"
          onClick={openCart}
          aria-label={`Open collector bag with ${totalCount} item${totalCount === 1 ? '' : 's'}`}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 bg-[#F5F5F3] text-[#0F0F0E] px-4 py-3 min-h-[44px] border border-[#383835] shadow-xl hover:bg-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] whitespace-nowrap">
            Bag ({totalCount})
          </span>
        </button>
      )}
    </>
  );
}
