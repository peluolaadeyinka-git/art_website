export type ArtworkCategory = 'Painting' | 'Sculpture' | 'Works on Paper' | 'Editions';

export type ArtworkAvailability = 'Available' | 'Edition Available' | 'Reserved' | 'Archive';

export interface Artwork {
  id: string;
  catalogCode: string;
  title: string;
  category: ArtworkCategory;
  medium: string;
  dimensions: string;
  year: string;
  availability: ArtworkAvailability;
  forSale: boolean;
  isUniqueOriginal: boolean;
  priceUsd: number | null;
  priceDisplayNote: string;
  editionInfo: string;
  framingNote: string;
  shippingNote: string;
  description: string;
  image: string;
  imageAlt: string;
  objectPosition?: string;
  aspect: 'landscape' | 'portrait';
}

/**
 * SELECTED WORKS & STUDIO ARCHIVE
 * Artwork photographs supplied from the artist's studio.
 * Catalogue details that have not yet been verified are left blank rather than invented.
 */
export const ARTWORKS: Artwork[] = [
  {
    id: 'studio-work-01',
    catalogCode: 'KA-01',
    title: 'Studio Work I',
    category: 'Painting',
    medium: '',
    dimensions: '',
    year: '',
    availability: 'Archive',
    forSale: false,
    isUniqueOriginal: true,
    priceUsd: null,
    priceDisplayNote: 'Enquire with the studio',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    description:
      'Studio photograph of a work by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/20211102_144309.jpg',
    imageAlt: 'Studio work by Peluola Akinkunmi Paul',
    aspect: 'portrait',
  },
  {
    id: 'studio-work-02',
    catalogCode: 'KA-02',
    title: 'Studio Work II',
    category: 'Painting',
    medium: '',
    dimensions: '',
    year: '',
    availability: 'Archive',
    forSale: false,
    isUniqueOriginal: true,
    priceUsd: null,
    priceDisplayNote: 'Enquire with the studio',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    description:
      'Studio photograph of a work by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/20211115_140817.jpg',
    imageAlt: 'Studio work by Peluola Akinkunmi Paul',
    aspect: 'portrait',
  },
  {
    id: 'studio-work-03',
    catalogCode: 'KA-03',
    title: 'Studio Work III',
    category: 'Painting',
    medium: '',
    dimensions: '',
    year: '',
    availability: 'Archive',
    forSale: false,
    isUniqueOriginal: true,
    priceUsd: null,
    priceDisplayNote: 'Enquire with the studio',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    description:
      'Studio photograph of a work by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/20211115_140118.jpg',
    imageAlt: 'Studio work by Peluola Akinkunmi Paul',
    aspect: 'portrait',
  },
  {
    id: 'studio-work-04',
    catalogCode: 'KA-04',
    title: 'Studio Work IV',
    category: 'Painting',
    medium: '',
    dimensions: '',
    year: '',
    availability: 'Archive',
    forSale: false,
    isUniqueOriginal: true,
    priceUsd: null,
    priceDisplayNote: 'Enquire with the studio',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    description:
      'Studio photograph of a work by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/20211102_145745.jpg',
    imageAlt: 'Studio work by Peluola Akinkunmi Paul',
    aspect: 'portrait',
  },
  {
    id: 'studio-work-05',
    catalogCode: 'KA-05',
    title: 'Studio Work V',
    category: 'Painting',
    medium: '',
    dimensions: '',
    year: '',
    availability: 'Archive',
    forSale: false,
    isUniqueOriginal: true,
    priceUsd: null,
    priceDisplayNote: 'Enquire with the studio',
    editionInfo: '',
    framingNote: '',
    shippingNote: '',
    description:
      'Studio photograph of a work by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/20211102_145502.jpg',
    imageAlt: 'Studio work by Peluola Akinkunmi Paul',
    objectPosition: 'center center',
    aspect: 'portrait',
  },
];
