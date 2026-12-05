export type ExhibitionStatus = 'Upcoming' | 'Current' | 'Past';
export type ExhibitionFormat = 'Solo Exhibition' | 'Group Exhibition' | 'Art Fair / Residency';

export interface Exhibition {
  id: string;
  status: ExhibitionStatus;
  format: ExhibitionFormat;
  title: string;
  venue: string;
  location: string;
  dates: string;
  curatorNote: string;
  image?: string;
  imageAlt?: string;
  isDemoContent: boolean;
}

/**
 * EDITABLE EXHIBITIONS RECORD
 * Replace all placeholder exhibition entries with verified solo and group shows.
 */
export const EXHIBITIONS: Exhibition[] = [
  {
    id: 'exh-upcoming-01',
    status: 'Upcoming',
    format: 'Solo Exhibition',
    title: '[Upcoming Solo Exhibition Title — Editable Placeholder]',
    venue: '[Gallery or Cultural Institution Name]',
    location: '[City, Country]',
    dates: '[Opening Date – Closing Date, Year]',
    curatorNote:
      'Placeholder curatorial synopsis. Describe the central theme of the upcoming presentation, preview reception dates, and whether a catalogue will accompany the show.',
    image: '/images/exhibition_gallery_view_1796458025202.jpg',
    imageAlt: 'Demonstration gallery exhibition space with framed paintings along white plaster walls',
    isDemoContent: true,
  },
  {
    id: 'exh-upcoming-02',
    status: 'Upcoming',
    format: 'Group Exhibition',
    title: '[Upcoming Group Exhibition Title — Editable Placeholder]',
    venue: '[Partner Gallery or Museum Space]',
    location: '[City, Country]',
    dates: '[Season / Month, Year]',
    curatorNote:
      'Placeholder entry for an upcoming group presentation or curated invitational dialogue.',
    isDemoContent: true,
  },
  {
    id: 'exh-past-01',
    status: 'Past',
    format: 'Solo Exhibition',
    title: '[Previous Solo Exhibition Title — Editable Placeholder]',
    venue: '[Gallery Name]',
    location: '[City, Country]',
    dates: '[Month – Month, Year]',
    curatorNote:
      'Placeholder archive note summarizing works shown, installation highlights, and press coverage.',
    image: '/images/hero_studio_painting_1796458023993.jpg',
    imageAlt: 'Demonstration studio installation preview of large-scale linen work',
    isDemoContent: true,
  },
  {
    id: 'exh-past-02',
    status: 'Past',
    format: 'Group Exhibition',
    title: '[Previous Group Exhibition Title — Editable Placeholder]',
    venue: '[Project Space / Art Centre]',
    location: '[City, Country]',
    dates: '[Month – Month, Year]',
    curatorNote:
      'Placeholder archive record for past juried or curated group exhibition.',
    isDemoContent: true,
  },
  {
    id: 'exh-past-03',
    status: 'Past',
    format: 'Art Fair / Residency',
    title: '[Artist Residency / Open Studio Showcase — Editable Placeholder]',
    venue: '[Residency Foundation Name]',
    location: '[City, Country]',
    dates: '[Season, Year]',
    curatorNote:
      'Placeholder entry documenting residency open studios, site-specific research, or fair booth participation.',
    isDemoContent: true,
  },
];
