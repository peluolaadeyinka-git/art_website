import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { cookies, headers } from 'next/headers';
import './globals.css';
import { CartProvider } from '@/components/CartProvider';
import { CurrencyProvider } from '@/components/CurrencyProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CartDrawer } from '@/components/CartDrawer';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { TermsConsentProvider } from '@/components/TermsConsentProvider';
import { ARTIST_PROFILE } from '@/data/artist';
import { TERMS_CONSENT_COOKIE, hasAcceptedTerms } from '@/lib/consent';
import { getManagedState } from '@/lib/managed-store';
import { shopArtworksFromState } from '@/lib/shop-view';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-jakarta',
  display: 'swap',
});

const appUrl =
  process.env.APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: `${ARTIST_PROFILE.artistName} â€” ${ARTIST_PROFILE.studioWordmark}`,
    template: `%s | ${ARTIST_PROFILE.studioWordmark}`,
  },
  description:
    'The studio practice of Peluola Akinkunmi Paul â€” painting, sculpture and graphic arts from Ibadan, Nigeria.',
  openGraph: {
    type: 'website',
    siteName: ARTIST_PROFILE.studioWordmark,
    title: `${ARTIST_PROFILE.artistName} â€” ${ARTIST_PROFILE.studioWordmark}`,
    description:
      'The studio practice of Peluola Akinkunmi Paul â€” painting, sculpture and graphic arts from Ibadan, Nigeria.',
    images: [
      {
        url: '/images/hero_studio_painting_1796458023993.jpg',
        width: 1200,
        height: 675,
        alt: 'Painting resting in a sunlit studio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${ARTIST_PROFILE.artistName} â€” ${ARTIST_PROFILE.studioWordmark}`,
    description:
      'The studio practice of Peluola Akinkunmi Paul â€” painting, sculpture and graphic arts from Ibadan, Nigeria.',
    images: ['/images/hero_studio_painting_1796458023993.jpg'],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const countryCode =
    headerStore.get('x-vercel-ip-country') ||
    headerStore.get('cf-ipcountry') ||
    headerStore.get('x-country-code') ||
    null;
  const termsAccepted = hasAcceptedTerms(cookieStore.get(TERMS_CONSENT_COOKIE)?.value);
  const managedState = await getManagedState();
  const shopArtworks = shopArtworksFromState(managedState);
  const socialUrls = ARTIST_PROFILE.socialLinks
    .map((social) => social.url)
    .filter((url): url is string => Boolean(url));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: ARTIST_PROFILE.studioWordmark,
    url: appUrl,
    description: ARTIST_PROFILE.disciplineLine,
    sameAs: socialUrls,
  };

  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: ARTIST_PROFILE.artistName,
    alternateName: ARTIST_PROFILE.studioWordmark,
    jobTitle: 'Visual Artist, Painter and Sculptor',
    url: appUrl,
    email: `mailto:${ARTIST_PROFILE.contact.email}`,
    telephone: ARTIST_PROFILE.contact.phones,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Ibadan',
      addressRegion: 'Oyo State',
      addressCountry: 'NG',
    },
    sameAs: socialUrls,
  };

  return (
    <html lang="en" className={jakarta.variable}>
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-[#0F0F0E] text-[#F5F5F3]"
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <CurrencyProvider countryCode={countryCode}>
          <CartProvider
            shopArtworks={shopArtworks}
            shippingProfiles={managedState.profiles}
          >
            <TermsConsentProvider initialAccepted={termsAccepted}>
              <SiteHeader />
              {managedState.storageMessage && (
                <div
                  role="alert"
                  className="border-b border-[#7F1D1D] bg-[#450A0A] px-6 py-3 text-center text-xs leading-relaxed text-[#FCA5A5]"
                >
                  {managedState.storageMessage}
                </div>
              )}
              <main className="flex-1">{children}</main>
              <SiteFooter />
              <CartDrawer />
              <WhatsAppButton />
            </TermsConsentProvider>
          </CartProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}
