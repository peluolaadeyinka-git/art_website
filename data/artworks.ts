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
  images?: string[];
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
  {
    id: 'citadel-of-knowledge',
    catalogCode: 'KA-06',
    title: 'Citadel of Knowledge',
    category: 'Sculpture',
    medium: 'Stone Carving',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/img_378976441999388.jpg',
    images: [
      '/images/img_378976441999388.jpg',
      '/images/IMG_20200229_142448.jpg',
      '/images/img_378975951852305.jpg',
    ],
    imageAlt: 'Citadel of Knowledge, stone carving sculpture by Peluola Akinkunmi Paul',
    aspect: 'portrait',
  },
  {
    id: 'woman-torso',
    catalogCode: 'KA-07',
    title: 'Woman Torso',
    category: 'Sculpture',
    medium: 'Stone Carving',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/IMG_20200229_143652_2.jpg',
    images: [
      '/images/IMG_20200229_143652_2.jpg',
      '/images/IMG_20200229_143638_2.jpg',
      '/images/IMG_20200229_143624_2.jpg',
    ],
    imageAlt: 'Woman Torso, stone carving sculpture by Peluola Akinkunmi Paul',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-01',
    catalogCode: 'KA-08',
    title: 'Studio Sculpture I',
    category: 'Sculpture',
    medium: 'Terracotta',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/sculpture-white-background.jpg',
    imageAlt: 'Terracotta sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-02',
    catalogCode: 'KA-09',
    title: 'Studio Sculpture II',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/upward-gaze-elongated-bust-white-bg.jpg',
    imageAlt:
      'Upward gaze elongated bust, glass fibre sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'ilari-oba',
    catalogCode: 'KA-10',
    title: 'ILARI OBA',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/portrait-head-bust-front-white-bg.jpg',
    images: [
      '/images/portrait-head-bust-front-white-bg.jpg',
      '/images/portrait-head-bust-profile-white-bg.jpg',
    ],
    imageAlt:
      'ILARI OBA, glass fibre portrait head bust by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'oluro-hair-do',
    catalogCode: 'KA-11',
    title: 'OLURO HAIR DO',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/braided-collar-bust-profile-white-bg.jpg',
    images: [
      '/images/braided-collar-bust-profile-white-bg.jpg',
      '/images/braided-collar-bust-front-white-bg.jpg',
    ],
    imageAlt:
      'OLURO HAIR DO, glass fibre braided collar bust by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-03',
    catalogCode: 'KA-12',
    title: 'Studio Sculpture III',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/three-figures-beneath-tree-white-bg.jpg',
    imageAlt:
      'Three figures beneath a tree, glass fibre sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-04',
    catalogCode: 'KA-13',
    title: 'Studio Sculpture IV',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/seated-figure-tree-stump-angled-1200x1200.jpg',
    images: [
      '/images/seated-figure-tree-stump-angled-1200x1200.jpg',
      '/images/seated-figure-tree-stump-white-bg.jpg',
    ],
    imageAlt:
      'Seated figure on a tree stump, glass fibre sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'landscape',
  },
  {
    id: 'studio-relief-01',
    catalogCode: 'KA-14',
    title: 'Studio Relief I',
    category: 'Sculpture',
    medium: 'Terracotta',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/crested-relief-mask-white-bg.jpg',
    imageAlt:
      'Crested relief mask, terracotta sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-05',
    catalogCode: 'KA-15',
    title: 'Studio Sculpture V',
    category: 'Sculpture',
    medium: 'Terracotta',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/mother-baby-basket-front-white-bg.jpg',
    images: [
      '/images/mother-baby-basket-front-white-bg.jpg',
      '/images/mother-baby-basket-profile-white-bg.jpg',
    ],
    imageAlt:
      'Mother and baby basket, terracotta sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-06',
    catalogCode: 'KA-16',
    title: 'Studio Sculpture VI',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/carved-wood-torso-back-white-bg.jpg',
    images: [
      '/images/carved-wood-torso-back-white-bg.jpg',
      '/images/carved-wood-torso-front-white-bg.jpg',
    ],
    imageAlt:
      'Carved wood torso sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-07',
    catalogCode: 'KA-17',
    title: 'Studio Sculpture VII',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/bowed-carved-wood-bust-white-bg.jpg',
    imageAlt:
      'Bowed carved wood bust sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
  {
    id: 'studio-sculpture-08',
    catalogCode: 'KA-18',
    title: 'Studio Sculpture VIII',
    category: 'Sculpture',
    medium: 'Glass Fibre',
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
      'Sculpture by Peluola Akinkunmi Paul. Full catalogue details are available on enquiry.',
    image: '/images/talking-drum-player-front-right-white-bg.jpg',
    images: [
      '/images/talking-drum-player-front-right-white-bg.jpg',
      '/images/talking-drum-player-white-bg.jpg',
    ],
    imageAlt:
      'Talking drum player sculpture by Peluola Akinkunmi Paul on a white background',
    aspect: 'portrait',
  },
];

/**
 * Ordered gallery images for a work. Sculptures use several photographs to
 * show the piece in the round; other works fall back to their single image.
 */
export function getArtworkImages(artwork: Artwork): string[] {
  const gallery = (artwork.images ?? []).filter(Boolean);
  if (gallery.length > 0) return gallery;
  return artwork.image ? [artwork.image] : [];
}
