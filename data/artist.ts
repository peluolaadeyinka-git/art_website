export interface SocialLinkConfig {
  platform: 'Instagram' | 'Facebook' | 'Pinterest' | 'TikTok';
  handle: string;
  url: string | null;
  isConfigured: boolean;
}

export interface ArtistProfile {
  artistName: string;
  studioWordmark: string;
  heroBrand: string;
  heroName: string;
  disciplineLine: string;
  location: string;
  heroTitle: string;
  heroSubtitle: string;
  statementPullQuote: string;
  biographyParagraphs: string[];
  creativeJourneyMilestones: {
    period: string;
    title: string;
    description: string;
  }[];
  practiceNotes: {
    label: string;
    detail: string;
  }[];
  contact: {
    email: string;
    phones: string[];
    whatsapp: string | null;
    studioAddress: string;
    visitingHoursNote: string;
    representation: {
      hasRepresentation: boolean;
      galleryName: string;
      galleryLocation: string;
      galleryNote: string;
    };
  };
  socialLinks: SocialLinkConfig[];
}

/**
 * VERIFIED ARTIST PROFILE & CONTACT CONFIGURATION
 * Details below are limited to the information supplied by the artist.
 * Add any further verified biographical or contact details as they become available.
 */
export const ARTIST_PROFILE: ArtistProfile = {
  artistName: 'Peluola Akinkunmi Paul',
  studioWordmark: 'Kpeluola Art',
  heroBrand: 'Akinkunmi',
  heroName: 'Peluola',
  disciplineLine: 'Visual Artist · Painter · Sculptor',
  location: 'Ibadan, Oyo State, Nigeria',
  heroTitle:
    'An established Nigerian visual artist exploring painting, sculpture and graphic arts since 1987.',
  heroSubtitle:
    'An established Nigerian visual artist whose practice spans painting, sculpture and the exploration of African and universal concepts. Working across diverse mediums and techniques, his artistic journey reflects a sustained commitment to visual expression since 1987.',
  statementPullQuote:
    'A multidisciplinary practice spanning painting, sculpture and graphic arts, rooted in Ibadan and shaped by nearly four decades of studio work.',
  biographyParagraphs: [
    'Peluola Akinkunmi Paul is a Nigerian visual artist based in Ibadan, Oyo State. Working under the artistic signature Kpeluola and the practice name Kepeluola Arts, his artistic journey dates back to 1987 and represents nearly four decades of sustained work across painting, sculpture and graphic arts.',
    'His artistic journey has been shaped by a longstanding partnership with his wife, Adekemi Stella Peluola, who has played an integral role in the growth and development of Kepeluola Arts. As a fellow creative and business partner, she has been instrumental in the promotion, marketing and distribution of his artworks, as well as the public representation of the practice. Her dedication and contributions have been central to connecting his work with collectors and art institutions and nurturing the growth of the artistic practice. Together, they have built and sustained Kepeluola Arts over the years.',
    'He studied Fine Art at The Polytechnic, Ibadan, earning an Ordinary National Diploma in Fine Art between 1989 and 1991. His painting practice incorporates impasto and expressive brushwork, with approaches rooted in Impressionism and philosophical painting, working in oil, acrylic, watercolour and tempera. His sculptural practice encompasses modelling and casting, with experience in terracotta, glass fibre and stone carving.',
    'His subject matter draws on African and universal concepts. A member of the Society of Nigerian Artists (SNA), his work was selected for representation by the United Nations of Youth African Art and featured in Visiting Art magazine, Issue 36, Spring 1998, page 100. His exhibition history includes documented solo and group exhibitions in Nigeria and Ghana between 1987 and 2004, and he has trained several apprentices who have gone on to become practising artists.',
  ],
  creativeJourneyMilestones: [
    {
      period: '1987',
      title: 'Practice Begins',
      description:
        'Peluola Akinkunmi Paul begins his artistic practice, laying the foundation for a multidisciplinary career across painting, sculpture and graphic arts.',
    },
    {
      period: '1989–1991',
      title: 'Formal Training',
      description:
        'Ordinary National Diploma in Fine Art, The Polytechnic, Ibadan.',
    },
    {
      period: '1987–2004',
      title: 'Exhibitions & Recognition',
      description:
        'Documented solo and group exhibitions in Nigeria and Ghana, membership of the Society of Nigerian Artists, and selected representation by the United Nations of Youth African Art.',
    },
  ],
  practiceNotes: [
    {
      label: 'Painting Media',
      detail: 'Oil, acrylic, watercolour and tempera',
    },
    {
      label: 'Painting Approach',
      detail:
        'Impasto and expressive brushwork; Impressionist and philosophical approaches',
    },
    {
      label: 'Sculpture',
      detail:
        'Modelling and casting in terracotta, glass fibre and stone carving',
    },
    {
      label: 'Studio Location',
      detail: 'Ibadan, Oyo State, Nigeria',
    },
  ],
  contact: {
    email: 'kpeluolaartgallery@gmail.com',
    phones: ['+234 803 654 4474', '+234 806 941 6146', '+234 803 596 6101'],
    whatsapp: '+234 806 941 6146',
    studioAddress: 'Ibadan, Oyo State, Nigeria',
    visitingHoursNote: 'Studio visits are by appointment.',
    representation: {
      hasRepresentation: false,
      galleryName: 'Independent Studio Practice',
      galleryLocation: 'Ibadan, Oyo State, Nigeria',
      galleryNote:
        'No gallery representation is currently listed. Exhibition, press and representation enquiries are welcome through the studio.',
    },
  },
  socialLinks: [
    {
      platform: 'Instagram',
      handle: '@kpeluola_art',
      url: 'https://www.instagram.com/kpeluola_art',
      isConfigured: true,
    },
    {
      platform: 'Facebook',
      handle: '',
      url: null,
      isConfigured: false,
    },
    {
      platform: 'Pinterest',
      handle: '',
      url: null,
      isConfigured: false,
    },
    {
      platform: 'TikTok',
      handle: '',
      url: null,
      isConfigured: false,
    },
  ],
};
