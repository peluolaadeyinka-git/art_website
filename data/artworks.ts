export type ArtworkCategory = 'Painting' | 'Works on Paper' | 'Editions';

export type ArtworkAvailability = 'Available' | 'Edition Available' | 'Reserved' | 'Archive';

export interface Artwork {
  id: string;
  catalogCode: string;
  title: string;
  isDemoContent: boolean;
  category: ArtworkCategory;
  medium: string;
  dimensions: string;
  year: string;
  availability: ArtworkAvailability;
  forSale: boolean;
  isUniqueOriginal: boolean;
  demoPriceUsd: number | null;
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
 * DEMONSTRATION ARTWORK CATALOG
 * Temporary demonstration images and editable placeholder metadata.
 * Replace titles, mediums, dimensions, years, and pricing with verified works in data/artworks.ts.
 */
export const ARTWORKS: Artwork[] = [
  {
    id: 'demo-work-01',
    catalogCode: 'DEMO-01',
    title: 'Sample Work I — Mineral Horizon Study',
    isDemoContent: true,
    category: 'Painting',
    medium: '[Medium Placeholder — Oil and mineral pigment on raw linen]',
    dimensions: '[Dimensions Placeholder — e.g. 110 × 145 cm]',
    year: '[Year]',
    availability: 'Available',
    forSale: true,
    isUniqueOriginal: true,
    demoPriceUsd: 2400,
    priceDisplayNote: 'Demo placeholder figure — replace with artist pricing',
    editionInfo: '1 of 1 Original (Demonstration Placeholder)',
    framingNote: '[Framing Placeholder — Available unframed or in kiln-dried ash float frame]',
    shippingNote: '[Shipping Placeholder — Crated art courier or studio collection]',
    description:
      'Demonstration artwork entry showing high-resolution canvas texture and catalog metadata layout. Replace this text with the artist’s notes on composition, pigment layers, and provenance.',
    image: '/images/artwork_oil_horizon_1796458024395.jpg',
    imageAlt: 'Demonstration oil painting on raw linen in mineral blue, chalk white, and charcoal tones',
    aspect: 'landscape',
  },
  {
    id: 'demo-work-02',
    catalogCode: 'DEMO-02',
    title: 'Sample Work II — Drypoint & Sumi Flora Study',
    isDemoContent: true,
    category: 'Works on Paper',
    medium: '[Medium Placeholder — Sumi ink, charcoal, and drypoint on deckle rag paper]',
    dimensions: '[Dimensions Placeholder — e.g. 76 × 56 cm]',
    year: '[Year]',
    availability: 'Available',
    forSale: true,
    isUniqueOriginal: true,
    demoPriceUsd: 950,
    priceDisplayNote: 'Demo placeholder figure — replace with artist pricing',
    editionInfo: 'Unique Work on Paper (Demonstration Placeholder)',
    framingNote: '[Framing Placeholder — Floated in natural maple frame under museum glass]',
    shippingNote: '[Shipping Placeholder — Flat-packed archival art box]',
    description:
      'Demonstration work on paper illustrating deckle-edge framing and archival paper details. Replace with actual paper weight, ink recipe, and series context.',
    image: '/images/artwork_botanical_etching_1796458022306.jpg',
    imageAlt: 'Demonstration ink and charcoal botanical-geological study on cotton rag paper',
    aspect: 'portrait',
  },
  {
    id: 'demo-work-03',
    catalogCode: 'DEMO-03',
    title: 'Sample Work III — Earth & Chalk Monolith',
    isDemoContent: true,
    category: 'Painting',
    medium: '[Medium Placeholder — Natural earth pigments, gesso, and graphite on canvas]',
    dimensions: '[Dimensions Placeholder — e.g. 130 × 95 cm]',
    year: '[Year]',
    availability: 'Available',
    forSale: true,
    isUniqueOriginal: true,
    demoPriceUsd: 2850,
    priceDisplayNote: 'Demo placeholder figure — replace with artist pricing',
    editionInfo: '1 of 1 Original (Demonstration Placeholder)',
    framingNote: '[Framing Placeholder — Slim natural oak tray frame]',
    shippingNote: '[Shipping Placeholder — Insured fine-art freight]',
    description:
      'Demonstration vertical canvas entry displaying warm umber patina and quiet spatial balance. Update with verified dimensions, exhibition history, and acquisition terms.',
    image: '/images/artwork_monolith_canvas_1796458024573.jpg',
    imageAlt: 'Demonstration vertical abstract painting in earth umber, graphite, and chalk gesso',
    aspect: 'portrait',
  },
  {
    id: 'demo-work-04',
    catalogCode: 'DEMO-04',
    title: 'Sample Work IV — Large Studio Relief Canvas',
    isDemoContent: true,
    category: 'Painting',
    medium: '[Medium Placeholder — Mixed mineral impasto and linen collage]',
    dimensions: '[Dimensions Placeholder — e.g. 180 × 220 cm]',
    year: '[Year]',
    availability: 'Reserved',
    forSale: false,
    isUniqueOriginal: true,
    demoPriceUsd: null,
    priceDisplayNote: 'Price upon enquiry (Demo status)',
    editionInfo: 'Large-Scale Studio Piece (Demonstration Placeholder)',
    framingNote: '[Framing Placeholder — Unframed raw linen edge]',
    shippingNote: '[Shipping Placeholder — Dedicated art transport arranged by enquiry]',
    description:
      'Demonstration studio-scale work photographed in natural north window light. Ideal for showing large architectural commissions or museum-scale pieces.',
    image: '/images/hero_studio_painting_1796458023993.jpg',
    imageAlt: 'Demonstration large-scale textured painting resting in a sunlit plaster studio',
    aspect: 'landscape',
  },
  {
    id: 'demo-work-05',
    catalogCode: 'DEMO-05',
    title: 'Sample Edition I — Archival Pigment Print (Mineral Study)',
    isDemoContent: true,
    category: 'Editions',
    medium: '[Medium Placeholder — Archival pigment print on 310gsm Hahnemühle paper]',
    dimensions: '[Dimensions Placeholder — e.g. 50 × 65 cm]',
    year: '[Year]',
    availability: 'Edition Available',
    forSale: true,
    isUniqueOriginal: false,
    demoPriceUsd: 380,
    priceDisplayNote: 'Demo placeholder figure — replace with edition pricing',
    editionInfo: 'Signed Edition of 25 (Demonstration Placeholder)',
    framingNote: '[Framing Placeholder — Unframed, signed and numbered in pencil]',
    shippingNote: '[Shipping Placeholder — Rigid archival tube or flat folio]',
    description:
      'Demonstration limited-edition print demonstrating multi-quantity cart support versus one-of-one originals. Replace with actual edition size, printer details, and pricing.',
    image: '/images/artwork_oil_horizon_1796458024395.jpg',
    imageAlt: 'Demonstration limited-edition archival print detail of mineral blue brushwork',
    objectPosition: 'center center',
    aspect: 'landscape',
  },
  {
    id: 'demo-work-06',
    catalogCode: 'DEMO-06',
    title: 'Sample Edition II — Studio Sketchbook Folio Print',
    isDemoContent: true,
    category: 'Editions',
    medium: '[Medium Placeholder — Fine art lithograph / archival giclée study]',
    dimensions: '[Dimensions Placeholder — e.g. 42 × 30 cm]',
    year: '[Year]',
    availability: 'Edition Available',
    forSale: true,
    isUniqueOriginal: false,
    demoPriceUsd: 290,
    priceDisplayNote: 'Demo placeholder figure — replace with edition pricing',
    editionInfo: 'Signed Edition of 40 (Demonstration Placeholder)',
    framingNote: '[Framing Placeholder — Unframed with deckled margin]',
    shippingNote: '[Shipping Placeholder — Protected archival sleeve]',
    description:
      'Demonstration study edition sourced from studio sketchbook preparations. Update with actual print edition details or replace with an additional work on paper.',
    image: '/images/studio_artist_process_1796458023901.jpg',
    imageAlt: 'Demonstration studio table study showing pigment jars and open linen sketchbook',
    aspect: 'landscape',
  },
];
