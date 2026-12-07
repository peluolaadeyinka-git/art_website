import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ARTIST_PROFILE } from '@/data/artist';
import { getWhatsAppUrl, toTelHref } from '@/lib/contact';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';

export function SiteFooter() {
  const whatsappUrl = getWhatsAppUrl();
  return (
    <footer className="border-t border-[#262624] bg-[#0F0F0E] text-[#F5F5F3]">
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
          {/* Left: Studio Location & Oversized Wordmark */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-12">
            <div className="space-y-1 text-[10px] uppercase tracking-[0.14em] text-[#9A9A95] leading-relaxed">
              <p>{ARTIST_PROFILE.contact.studioAddress}</p>
              <p className="text-[#6E6E6A] pt-1">{ARTIST_PROFILE.disciplineLine}</p>
            </div>

            <div className="space-y-5">
              <Link
                href="/"
                aria-label={`${ARTIST_PROFILE.studioWordmark} — Home`}
                className="inline-block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
              >
                <Image
                  src="/images/kpeluola-round.png"
                  alt={`${ARTIST_PROFILE.studioWordmark} mark`}
                  width={88}
                  height={88}
                  className="h-20 w-20 sm:h-[88px] sm:w-[88px] object-contain"
                />
              </Link>
              <div className="space-y-1">
                <Link
                  href="/"
                  className="block text-3xl sm:text-4xl lg:text-5xl font-light uppercase tracking-tight text-[#F5F5F3] leading-[1.02]"
                >
                  {ARTIST_PROFILE.studioWordmark}
                </Link>
                <p className="text-3xl sm:text-4xl lg:text-5xl font-light uppercase tracking-tight text-[#F5F5F3] leading-[1.02] tabular-nums">
                  © {new Date().getFullYear()}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Contact & Two Directory Columns */}
          <div className="md:col-span-6 space-y-12">
            <div className="space-y-1 text-[10px] uppercase tracking-[0.14em] text-[#9A9A95] leading-relaxed">
              {ARTIST_PROFILE.contact.phone && (
                <p>
                  T.{' '}
                  <a
                    href={toTelHref(ARTIST_PROFILE.contact.phone)}
                    className="hover:text-white transition-colors"
                  >
                    {ARTIST_PROFILE.contact.phone}
                  </a>
                </p>
              )}
              {ARTIST_PROFILE.contact.phoneAlt && (
                <p>
                  T.{' '}
                  <a
                    href={toTelHref(ARTIST_PROFILE.contact.phoneAlt)}
                    className="hover:text-white transition-colors"
                  >
                    {ARTIST_PROFILE.contact.phoneAlt}
                  </a>
                </p>
              )}
              {ARTIST_PROFILE.contact.email ? (
                <p className="text-[#F5F5F3] break-all">
                  <a
                    href={`mailto:${ARTIST_PROFILE.contact.email}`}
                    className="hover:text-white transition-colors"
                  >
                    {ARTIST_PROFILE.contact.email}
                  </a>
                </p>
              ) : (
                <p>
                  <Link href="/contact" className="text-[#F5F5F3] hover:text-white transition-colors">
                    Contact the studio
                  </Link>
                </p>
              )}
              {whatsappUrl && (
                <p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#F5F5F3] hover:text-white transition-colors"
                  >
                    <WhatsAppIcon className="w-3 h-3 text-[#25D366]" />
                    Chat on WhatsApp
                  </a>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
              <div className="space-y-3">
                <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#6E6E6A]">
                  Menu
                </h2>
                <ul className="space-y-2 text-[11px] uppercase tracking-[0.12em] text-[#D0D0CC]">
                  <li>
                    <Link href="/works" className="hover:text-white transition-colors">
                      Selected Works
                    </Link>
                  </li>
                  <li>
                    <Link href="/shop" className="hover:text-white transition-colors">
                      Available Work
                    </Link>
                  </li>
                  <li>
                    <Link href="/exhibitions" className="hover:text-white transition-colors">
                      Exhibitions
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="hover:text-white transition-colors">
                      About
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#6E6E6A]">
                  Studio
                </h2>
                <ul className="space-y-2 text-[11px] uppercase tracking-[0.12em] text-[#D0D0CC]">
                  <li>
                    <Link href="/awards" className="hover:text-white transition-colors">
                      Awards
                    </Link>
                  </li>
                  <li>
                    <Link href="/commissions" className="hover:text-white transition-colors">
                      Commissions
                    </Link>
                  </li>
                  <li>
                    <Link href="/journal" className="hover:text-white transition-colors">
                      Journal
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" className="hover:text-white transition-colors">
                      Contact Us
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-3 col-span-2 sm:col-span-1">
                <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#6E6E6A]">
                  Social
                </h2>
                <ul className="space-y-2 text-[11px] uppercase tracking-[0.12em] text-[#D0D0CC]">
                  {ARTIST_PROFILE.socialLinks.map((social) => (
                    <li key={social.platform}>
                      {social.isConfigured && social.url ? (
                        <a
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-white transition-colors"
                        >
                          {social.platform}
                        </a>
                      ) : (
                        <Link
                          href="/contact#social-channels"
                          className="text-[#8E8E8A] hover:text-white transition-colors"
                        >
                          {social.platform}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-[#222220] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[10px] uppercase tracking-[0.12em] text-[#6E6E6A]">
          <p>
            © {new Date().getFullYear()} Kpeluola Art. All rights reserved.
          </p>
          <p>
            Peluola Akinkunmi Paul · Ibadan, Nigeria
          </p>
        </div>
      </div>
    </footer>
  );
}
