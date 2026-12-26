export const TERMS_VERSION = '2026-03-28';

export const TERMS_CONSENT_COOKIE = 'kpeluola_terms_consent';
export const TERMS_CONSENT_STORAGE_KEY = 'kpeluola_terms_consent';

export function hasAcceptedTerms(value: string | undefined | null): boolean {
  return value === TERMS_VERSION;
}
