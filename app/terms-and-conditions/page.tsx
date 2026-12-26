import type { Metadata } from 'next';
import Link from 'next/link';
import { ARTIST_PROFILE } from '@/data/artist';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: `Website disclaimer, copyright notice, and terms for ${ARTIST_PROFILE.studioWordmark}.`,
};

const sections: Array<{ title: string; paragraphs: string[] }> = [
  {
    title: '1. Copyright Ownership and Protection',
    paragraphs: [
      'Unless otherwise expressly stated, all original artworks displayed on this website are protected by copyright. The copyright and associated intellectual property rights in these artworks remain the exclusive property of the Artist, except where ownership or rights have otherwise been expressly established.',
      'Copyright is administered by the Artist, Kpeluola Art, or their duly authorised representatives and agents.',
    ],
  },
  {
    title: '2. Viewing, Downloading and Reproduction of Artworks',
    paragraphs: [
      'The artworks displayed on this website are made available for viewing, portfolio presentation, research and prospective buyer enquiries.',
      'Visitors may view the displayed artworks for personal browsing and consideration. However, downloading, extracting, copying, reproducing, printing, publishing, distributing, modifying, adapting or otherwise exploiting any artwork or image from this website is prohibited without prior written permission from the Artist or an authorised representative.',
      'This restriction applies to both commercial and non-commercial use, including digital reproduction, physical printing, merchandise production and the creation or distribution of derivative works.',
      'Visitors who require copies of artwork images for legitimate purposes, including research, publication, editorial features or other authorised uses, are requested to contact the Artist or an authorised representative for permission.',
      'Website Image Protection Measures',
      "This website may employ technical measures designed to discourage the unauthorised downloading, extraction and reproduction of displayed artwork images. Such measures may include restrictions on image-specific browser functions, right-click saving and other methods of copying digital content. These protective measures are intended to safeguard the Artist's intellectual property and do not grant visitors permission to reproduce or otherwise exploit the artworks through alternative means.",
    ],
  },
  {
    title: '3. Artificial Intelligence, Data Scraping and Digital Exploitation',
    paragraphs: [
      'No artwork, image or other copyrighted material displayed on this website may be downloaded, scraped, harvested, extracted, collected or incorporated into datasets for artificial intelligence training, machine learning, generative AI development or similar computational purposes without prior written authorisation from the Artist or an authorised representative.',
      'Unauthorised use of the artworks in connection with AI-generated content, image synthesis, automated content generation, digital replication, commercial licensing, tokenisation or other forms of digital exploitation is expressly prohibited.',
      'No permission or licence for such activities is granted merely by accessing, viewing or interacting with this website.',
      'Any use permitted under applicable copyright exceptions, including fair dealing where applicable, remains subject to the relevant legal requirements. Nothing in this notice is intended to restrict rights that cannot lawfully be excluded.',
    ],
  },
  {
    title: '4. Artwork Portfolio and Availability',
    paragraphs: [
      "Kpeluola Art endeavours to showcase a representative selection of the Artist's creative output, including works from his portfolio, collection, stockroom and exhibitions.",
      "All artworks displayed are presented as part of the Artist's artistic practice and body of work. While every effort is made to maintain accurate and up-to-date information, not all artworks featured on this website may be available for purchase.",
      'Prospective buyers are encouraged to contact the Artist or an authorised representative for enquiries concerning the availability, pricing and details of particular artworks.',
      'Where an artwork is unavailable for sale, Kpeluola Art may, upon request, provide information or images of alternative artworks of comparable quality or artistic character, where available.',
    ],
  },
  {
    title: '5. Website Content and Updates',
    paragraphs: [
      'The content of this website, including artwork images, descriptions, portfolio information and other materials, may be revised, updated, added or removed without prior notice.',
      'Information displayed on this website does not, in itself, create, amend or override any existing contractual agreement between a buyer and Kpeluola Art or the Artist.',
    ],
  },
  {
    title: '6. Accuracy of Information and Limitation of Liability',
    paragraphs: [
      'Every reasonable effort is made to ensure that the information presented on this website is accurate and reliable. However, errors, omissions, outdated information or inaccuracies may occasionally occur.',
      'To the extent permitted by applicable law, neither the Artist nor Kpeluola Art shall be held liable for any loss or damage arising directly or indirectly from reliance on information, opinions, representations or omissions contained on this website.',
      'Visitors are encouraged to contact the Artist or an authorised representative for clarification or verification of information concerning specific artworks, availability or other enquiries.',
    ],
  },
  {
    title: '7. International Copyright Protection',
    paragraphs: [
      'The artworks and other original creative materials displayed on this website are intended to be protected in accordance with applicable national and international copyright laws and treaties.',
      "Nothing in this notice shall be interpreted as granting visitors any ownership rights, unrestricted licence or authorisation to use the Artist's copyrighted works.",
      'Any permission granted for the use of an artwork must be expressly obtained from the Artist or an authorised representative and must comply with the terms of that permission.',
    ],
  },
];

export default function TermsAndConditionsPage() {
  return (
    <main className="min-h-screen bg-[#0F0F0E] pt-16">
      <div className="mx-auto max-w-4xl px-6 py-16 md:px-10 md:py-24">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#262624] pb-6">
          <div className="space-y-3">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#8E8E8A]">Legal</p>
            <h1 className="text-3xl font-light uppercase tracking-wide text-[#F5F5F3] md:text-4xl">
              WEBSITE DISCLAIMER &amp; COPYRIGHT NOTICE
            </h1>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center border border-[#3A3A37] px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-[#F5F5F3] transition-colors hover:border-[#F5F5F3] hover:bg-[#1A1A18] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5F5F3]"
          >
            Back to Website
          </Link>
        </div>

        <div className="space-y-10 text-sm leading-7 text-[#D2D2CC] md:text-[15px]">
          <section className="space-y-4">
            <p>Welcome to Kpeluola Art.</p>
            <p>
              Kpeluola Art is the official online platform showcasing the artistic works, portfolio and creative practice of the Artist. By accessing this website and selecting &quot;I Agree&quot; to this notice, you acknowledge that you have read and understood the following terms and disclaimers.
            </p>
          </section>

          {sections.map((section) => (
            <section key={section.title} className="space-y-4 border-t border-[#262624] pt-8">
              <h2 className="text-base font-medium uppercase tracking-[0.08em] text-[#F5F5F3]">
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph, index) => {
                if (section.title === '2. Viewing, Downloading and Reproduction of Artworks' && index === 4) {
                  return (
                    <p key={paragraph} className="font-medium text-[#F0F0EB]">
                      {paragraph}
                    </p>
                  );
                }
                return <p key={`${section.title}-${index}`}>{paragraph}</p>;
              })}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
