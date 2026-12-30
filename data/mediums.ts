import { ARTWORKS, Artwork, ArtworkCategory } from './artworks';

export type MediumGroupId = 'paintings' | 'sculptures';

export interface MediumItem {
  id: string;
  label: string;
  group: MediumGroupId;
  matches: string[];
}

export interface MediumGroup {
  id: MediumGroupId;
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
      { id: 'oil', label: 'Oil', group: 'paintings', matches: ['oil'] },
      { id: 'acrylic', label: 'Acrylic', group: 'paintings', matches: ['acrylic'] },
      {
        id: 'watercolour',
        label: 'Watercolour',
        group: 'paintings',
        matches: ['watercolour', 'watercolor'],
      },
      { id: 'tempera', label: 'Tempera', group: 'paintings', matches: ['tempera'] },
    ],
  },
  {
    id: 'sculptures',
    title: 'Sculptures',
    items: [
      {
        id: 'terracotta',
        label: 'Terracotta',
        group: 'sculptures',
        matches: ['terracotta', 'terracota'],
      },
      {
        id: 'glass-fibre',
        label: 'Glass Fibre',
        group: 'sculptures',
        matches: ['glass fibre', 'glass fiber'],
      },
      {
        id: 'stone-carving',
        label: 'Stone Carving',
        group: 'sculptures',
        matches: ['stone carving', 'stone'],
      },
    ],
  },
];

const GROUP_CATEGORY: Record<MediumGroupId, ArtworkCategory> = {
  paintings: 'Painting',
  sculptures: 'Sculpture',
};

/**
 * A card uses works tagged with its medium. Until a medium is tagged, it
 * falls back to other works in the same discipline so a card never mixes
 * paintings into the sculpture row or the reverse.
 */
export function getWorksForMedium(
  medium: MediumItem,
  artworks: Artwork[] = ARTWORKS,
): Artwork[] {
  const matches = artworks.filter((work) =>
    medium.matches.some((term) => work.medium.toLowerCase().includes(term)),
  );

  if (matches.length > 0) return matches;

  const groupWorks = artworks.filter(
    (work) => work.category === GROUP_CATEGORY[medium.group],
  );

  return groupWorks.length > 0 ? groupWorks : artworks;
}
