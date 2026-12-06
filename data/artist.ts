export interface SocialLinkConfig {
  platform: 'Instagram' | 'Facebook' | 'Pinterest' | 'TikTok';
  handlePlaceholder: string;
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
    phone: string | null;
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
  externalIntegrationsNotice: {
    paymentGateway: string;
    enquiryDelivery: string;
  };
}

/**
 * EDITABLE ARTIST PROFILE & CONTACT CONFIGURATION
 * Replace all placeholder strings below with verified artist details before publishing.
 * No biographical facts, contact details, or social accounts have been invented.
 */
export const ARTIST_PROFILE: ArtistProfile = {
  artistName: 'Peluola Akinkunmi Paul',
  studioWordmark: 'Kpeluola',
  heroBrand: 'Kpeluola Art',
  heroName: 'Akinkumi Peluola',
  disciplineLine: '[Primary Discipline — e.g. Contemporary Painting & Works on Paper]',
  location: '[Studio City, Country — Editable]',
  heroTitle: 'Works shaped by mineral pigment, raw linen, and patient observation.',
  heroSubtitle:
    'Demonstration studio presentation. Replace this introductory line with Peluola Akinkunmi Paul’s own artistic voice, medium focus, and current studio direction in data/artist.ts.',
  statementPullQuote:
    '[Artist Statement Quote Placeholder — Insert a 1–2 sentence reflection on your materials, process, and visual inquiry.]',
  biographyParagraphs: [
    '[Biography Paragraph 1 — Placeholder] Introduce Peluola Akinkunmi Paul’s background, formative visual influences, and the geographic or cultural context that anchors the studio practice.',
    '[Biography Paragraph 2 — Placeholder] Detail formal training, apprenticeships, residencies, or self-directed studio research, along with the core mediums—such as oil, earth pigments, printmaking, or works on paper—explored over recent years.',
    '[Biography Paragraph 3 — Placeholder] Summarize notable collections, institutional recognition, and what drives the artist’s current body of work.',
  ],
  creativeJourneyMilestones: [
    {
      period: '[Period / Year Range]',
      title: '[Formative Practice & Early Studies]',
      description:
        'Editable milestone placeholder. Describe early studio foundations, academic training, or initial exhibitions.',
    },
    {
      period: '[Period / Year Range]',
      title: '[Material Exploration & Studio Transition]',
      description:
        'Editable milestone placeholder. Note pivotal shifts in pigment, scale, or medium that defined the artist’s voice.',
    },
    {
      period: '[Current Period]',
      title: '[Present Studio Focus]',
      description:
        'Editable milestone placeholder. Outline current ongoing series, upcoming exhibitions, and active studio commissions.',
    },
  ],
  practiceNotes: [
    {
      label: 'Primary Supports',
      detail: '[Placeholder — e.g. Raw Belgian linen, handmade cotton rag paper, prepared wood panels]',
    },
    {
      label: 'Materials & Pigments',
      detail: '[Placeholder — e.g. Hand-mulled mineral pigments, cold-pressed linseed oil, sumi ink, charcoal]',
    },
    {
      label: 'Studio Location',
      detail: '[City, Country — Update in data/artist.ts]',
    },
    {
      label: 'Viewing Appointments',
      detail: '[By studio appointment — specify days or remote viewing availability]',
    },
  ],
  contact: {
    email: '[studio@artist-placeholder.com]',
    phone: '[Optional Studio Telephone — Add only if supplied]',
    studioAddress: '[Studio Location Placeholder — Street or District, City, Country]',
    visitingHoursNote:
      'Studio visits are arranged by private appointment. Contact details above are editable placeholders.',
    representation: {
      hasRepresentation: false,
      galleryName: '[Gallery Name Placeholder — Add if represented]',
      galleryLocation: '[Gallery City / Country]',
      galleryNote:
        'If represented by a commercial gallery or art advisor, add gallery contact details and representation territory here.',
    },
  },
  socialLinks: [
    {
      platform: 'Instagram',
      handlePlaceholder: '[Add Instagram handle when supplied]',
      url: null,
      isConfigured: false,
    },
    {
      platform: 'Facebook',
      handlePlaceholder: '[Add Facebook page URL when supplied]',
      url: null,
      isConfigured: false,
    },
    {
      platform: 'Pinterest',
      handlePlaceholder: '[Add Pinterest profile URL when supplied]',
      url: null,
      isConfigured: false,
    },
    {
      platform: 'TikTok',
      handlePlaceholder: '[Add TikTok handle when supplied]',
      url: null,
      isConfigured: false,
    },
  ],
  externalIntegrationsNotice: {
    paymentGateway:
      'Live card payment processing is not connected. Shopping bag reservations generate an editable acquisition request preview until Stripe or another payment provider is configured.',
    enquiryDelivery:
      'Contact and commission forms validate and record submissions locally in-browser as a preview. Connect an email provider (e.g. Resend, Formspree, or SMTP API route) before live deployment.',
  },
};
