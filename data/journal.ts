export type JournalCategory =
  | 'Exhibition Announcement'
  | 'Interview & Media'
  | 'Studio Notes';

export interface JournalPost {
  id: string;
  slug: string;
  category: JournalCategory;
  title: string;
  publicationDate: string;
  readTime: string;
  sourceNote: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  pullQuote?: string;
  paragraphs: string[];
  isDemoContent: boolean;
}

/**
 * EDITABLE JOURNAL, EXHIBITION ANNOUNCEMENTS & MEDIA APPEARANCES
 * Replace these demonstration articles with verified studio dispatches, press interviews,
 * and exhibition announcements in data/journal.ts.
 */
export const JOURNAL_POSTS: JournalPost[] = [
  {
    id: 'post-exhibition-announcement',
    slug: 'upcoming-solo-presentation-announcement',
    category: 'Exhibition Announcement',
    title: '[Exhibition Announcement Title — New Works on Linen & Paper]',
    publicationDate: '[Publication Date — e.g. Autumn 2026]',
    readTime: '3 min read',
    sourceNote: 'Studio Dispatch · Editable Placeholder',
    image: '/images/exhibition_gallery_view_1796458025202.jpg',
    imageAlt: 'Demonstration gallery room showing large-scale canvases and framed drawings under skylight',
    excerpt:
      'Placeholder announcement introducing Akinkumi Pelulola Akinkunmi Paul’s upcoming exhibition dates, preview evening details, and a preview of the new mineral-pigment works.',
    pullQuote:
      '[Editable Quote — Add a brief curatorial line or exhibition opening remark from the gallery or artist.]',
    paragraphs: [
      '[Paragraph 1 — Placeholder] Announce the opening dates, venue address, and opening reception schedule for the upcoming exhibition. Include RSVP or private preview viewing details for collectors.',
      '[Paragraph 2 — Placeholder] Outline the central thread connecting the works on view—for instance, how studies on handmade rag paper evolved into larger mineral-pigment canvases over the past year.',
      '[Paragraph 3 — Placeholder] Note any accompanying public programming, artist talks, or printed exhibition catalogues available during the run of the show.',
    ],
    isDemoContent: true,
  },
  {
    id: 'post-interview-media',
    slug: 'studio-conversation-and-media-feature',
    category: 'Interview & Media',
    title: '[Interview / Media Feature Title — Conversation on Material & Process]',
    publicationDate: '[Publication Date — e.g. Summer 2026]',
    readTime: '5 min read',
    sourceNote: '[Publication or Podcast Name — Placeholder]',
    image: '/images/studio_artist_process_1796458023901.jpg',
    imageAlt: 'Demonstration studio table with glass jars of raw earth pigments, brushes, and open sketchbook',
    excerpt:
      'Placeholder summary for a published interview, magazine profile, or radio appearance discussing pigment preparation, studio discipline, and artistic influences.',
    pullQuote:
      '[Interview Pull Quote Placeholder — Highlight a memorable remark from the published conversation.]',
    paragraphs: [
      '[Paragraph 1 — Placeholder] Introduce the publication, interviewer, or media outlet where the conversation originally appeared, along with an external link if desired.',
      '[Paragraph 2 — Placeholder] Share key excerpts from the Q&A—such as how the artist sources raw earths, prepares linen grounds, or balances solitary studio time with public exhibitions.',
      '[Paragraph 3 — Placeholder] Conclude with publication credits and links to related works featured in the article.',
    ],
    isDemoContent: true,
  },
  {
    id: 'post-studio-notes',
    slug: 'notes-from-the-north-window-studio',
    category: 'Studio Notes',
    title: '[Studio Notes Title — Preparing Grounds and Grinding Mineral Pigments]',
    publicationDate: '[Publication Date — e.g. Spring 2026]',
    readTime: '4 min read',
    sourceNote: 'Studio Journal · Editable Placeholder',
    image: '/images/hero_studio_painting_1796458023993.jpg',
    imageAlt: 'Demonstration painting resting against raw plaster studio wall beside wooden easel',
    excerpt:
      'Placeholder studio reflection documenting material experiments, gesso recipes, and works currently drying on the studio wall.',
    paragraphs: [
      '[Paragraph 1 — Placeholder] Share a candid, human glimpse into daily studio rhythm—mixing rabbit-skin glue or acrylic gesso, stretching linen, and observing how morning versus afternoon light alters raw pigment.',
      '[Paragraph 2 — Placeholder] Invite collectors and visitors to follow ongoing studio dispatches or arrange an in-person studio visit when works are in progress.',
    ],
    isDemoContent: true,
  },
];
