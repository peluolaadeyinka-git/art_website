import { ARTWORKS, Artwork } from './artworks';

export interface MediumItem {
  id: string;
  label: string;
  matches: string[];
}

export interface MediumGroup {
  id: string;
  title: string;
  items: MediumItem[];
}

/**
 * Mediums named in the artist's verified biography.
 * Each card previews works from the studio archive.
 */
export const MEDIUM_GROUPS: MediumGroup[] = [
  {
    id: 'paintings',
    title: 'Paintings',
    items: [
      { id: 'oil', label: 'Oil', matches: ['oil'] },
      { id: 'acrylic', label: 'Acrylic', matches: ['acrylic'] },
      {
        id: 'watercolour',
        label: 'Watercolour',
        matches: ['watercolour', 'watercolor'],
      },
      { id: 'tempera', label: 'Tempera', matches: ['tempera'] },
    ],
  },
  {
    id: 'sculptures',
    title: 'Sculptures',
    items: [
      { id: 'terracotta', label: 'Terracotta', matches: ['terracotta', 'terracota'] },
      {
        id: 'glass-fibre',
        label: 'Glass Fibre',
        matches: ['glass fibre', 'glass fiber'],
      },
      {
        id: 'stone-carving',
        label: 'Stone Carving',
        matches: ['stone carving', 'stone'],
      },
    ],
  },
];

/**
 * Until the catalogue is tagged by medium, every card draws from the full
 * studio archive. Once an artwork's `medium` mentions a card's material
 * (for example "Oil on canvas"), only those matching works are used.
 */
export function getWorksForMedium(medium: MediumItem): Artwork[] {
  const matches = ARTWORKS.filter((work) =>
    medium.matches.some((term) => work.medium.toLowerCase().includes(term)),
  );

  return matches.length > 0 ? matches : ARTWORKS;
}
