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
}

/**
 * EXHIBITIONS RECORD
 * Summary records of the artist's documented exhibition history.
 * Individual exhibition titles, venues and dates have not been invented.
 */
export const EXHIBITIONS: Exhibition[] = [
  {
    id: 'exh-history-solo',
    status: 'Past',
    format: 'Solo Exhibition',
    title: 'Solo Exhibitions, 1987–2004',
    venue: 'Various venues',
    location: 'Nigeria & Ghana',
    dates: '1987–2004',
    curatorNote:
      'Solo presentations documented in Nigeria and Ghana between 1987 and 2004.',
    image: '/images/20211102_144309.jpg',
    imageAlt: 'Work by Peluola Akinkunmi Paul',
  },
  {
    id: 'exh-history-group',
    status: 'Past',
    format: 'Group Exhibition',
    title: 'Group Exhibitions, 1987–2004',
    venue: 'Various venues',
    location: 'Nigeria & Ghana',
    dates: '1987–2004',
    curatorNote:
      'Group exhibitions documented in Nigeria and Ghana between 1987 and 2004.',
    image: '/images/20211115_140118.jpg',
    imageAlt: 'Work by Peluola Akinkunmi Paul',
  },
];
