export interface AwardEntry {
  id: string;
  year: string;
  category: 'Award' | 'Fellowship' | 'Residency' | 'Collection / Recognition';
  title: string;
  organization: string;
  location: string;
  note: string;
  isDemoContent: boolean;
}

/**
 * EDITABLE AWARDS, FELLOWSHIPS & RECOGNITION
 * Do not invent honors. Replace each placeholder row with verified recognition.
 */
export const AWARDS: AwardEntry[] = [
  {
    id: 'award-01',
    year: '[Year]',
    category: 'Award',
    title: '[Prize or Award Name — Editable Placeholder]',
    organization: '[Granting Art Foundation or Biennale]',
    location: '[City, Country]',
    note: 'Placeholder note describing the awarded body of work, jury citation, or shortlist recognition.',
    isDemoContent: true,
  },
  {
    id: 'award-02',
    year: '[Year]',
    category: 'Fellowship',
    title: '[Fellowship or Studio Grant — Editable Placeholder]',
    organization: '[Arts Council or Cultural Trust]',
    location: '[City, Country]',
    note: 'Placeholder entry for artistic research funding, material stipends, or institutional fellowships.',
    isDemoContent: true,
  },
  {
    id: 'award-03',
    year: '[Year]',
    category: 'Residency',
    title: '[Artist-in-Residence Appointment — Editable Placeholder]',
    organization: '[Residency Institution]',
    location: '[City, Country]',
    note: 'Placeholder record for funded residencies, printmaking workshops, or museum study fellowships.',
    isDemoContent: true,
  },
  {
    id: 'award-04',
    year: '[Year]',
    category: 'Collection / Recognition',
    title: '[Public or Institutional Collection Placement — Editable Placeholder]',
    organization: '[Museum / University / Civic Collection]',
    location: '[City, Country]',
    note: 'Placeholder note indicating works held in public archives, corporate collections, or notable monographs.',
    isDemoContent: true,
  },
];
