export interface AwardEntry {
  id: string;
  year: string;
  category: 'Award' | 'Fellowship' | 'Residency' | 'Collection / Recognition';
  title: string;
  organization: string;
  location: string;
  note: string;
}

/**
 * VERIFIED RECOGNITION & PROFESSIONAL AFFILIATIONS
 * Only supplied memberships, media features and institutional recognition are listed.
 */
export const AWARDS: AwardEntry[] = [
  {
    id: 'recognition-sna',
    year: '—',
    category: 'Collection / Recognition',
    title: 'Member, Society of Nigerian Artists (SNA)',
    organization: 'Society of Nigerian Artists',
    location: 'Nigeria',
    note: 'Professional membership of the Society of Nigerian Artists (SNA).',
  },
  {
    id: 'recognition-un-youth-african-art',
    year: '—',
    category: 'Collection / Recognition',
    title: 'Selected for Representation — United Nations of Youth African Art',
    organization: 'United Nations of Youth African Art',
    location: 'International',
    note: 'The artist’s work was selected for representation by the United Nations of Youth African Art.',
  },
  {
    id: 'recognition-visiting-art-1998',
    year: '1998',
    category: 'Collection / Recognition',
    title: 'Featured in Visiting Art Magazine, Issue 36',
    organization: 'Visiting Art',
    location: 'Issue 36 · Page 100',
    note: 'Featured in Visiting Art magazine, Issue 36, Spring 1998, page 100.',
  },
];
