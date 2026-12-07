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
}

/**
 * JOURNAL, MEDIA APPEARANCES & STUDIO DISPATCHES
 * Only verified media features and studio updates are published here.
 * New entries can be added as exhibitions, releases and studio news are confirmed.
 */
export const JOURNAL_POSTS: JournalPost[] = [
  {
    id: 'post-visiting-art-1998',
    slug: 'visiting-art-magazine-issue-36-1998',
    category: 'Interview & Media',
    title: 'Visiting Art Magazine — Issue 36, Spring 1998',
    publicationDate: 'Spring 1998',
    readTime: '1 min read',
    sourceNote: 'Visiting Art · Issue 36 · Page 100',
    image: '/images/20211102_144309.jpg',
    imageAlt: 'Work by Peluola Akinkunmi Paul',
    excerpt:
      'Peluola Akinkunmi Paul was featured in Visiting Art magazine, Issue 36, Spring 1998, page 100.',
    paragraphs: [
      'The artist’s work was selected for feature in Visiting Art magazine, Issue 36, published in Spring 1998. The feature appears on page 100.',
      'This media appearance forms part of the artist’s documented recognition, alongside his membership of the Society of Nigerian Artists and his selection for representation by the United Nations of Youth African Art.',
    ],
  },
];
