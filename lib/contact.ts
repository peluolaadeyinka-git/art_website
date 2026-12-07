import { ARTIST_PROFILE } from '@/data/artist';

export const WHATSAPP_DEFAULT_MESSAGE =
  "Hello Kpeluola Art, I would like to enquire about the artist's work.";

/**
 * Build a tel: link from a human-readable phone number.
 */
export function toTelHref(value: string) {
  return `tel:${value.replace(/[^\d+]/g, '')}`;
}

/**
 * Build a WhatsApp chat link, prefilled with a professional enquiry message.
 */
export function getWhatsAppUrl(message: string = WHATSAPP_DEFAULT_MESSAGE) {
  const raw = ARTIST_PROFILE.contact.whatsapp;
  if (!raw) return null;
  const number = raw.replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
