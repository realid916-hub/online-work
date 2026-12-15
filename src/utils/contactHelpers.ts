import { SITE_CANONICAL_URL } from '../types';

export interface ParsedContactLinks {
  phone?: string;
  whatsapp?: string;
  email?: string;
}

export function extractContactLinks(source: {
  contactMethod?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
}): ParsedContactLinks {
  let phone = source.contactPhone?.trim() || undefined;
  let whatsapp = source.contactWhatsapp?.trim() || undefined;
  let email = source.contactEmail?.trim() || undefined;

  const raw = source.contactMethod || '';
  if (!email) {
    const emailMatch = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) email = emailMatch[0];
  }

  if (!phone || !whatsapp) {
    const phoneMatch = raw.match(/(?:\+?880|01)[0-9\s-]{8,14}/);
    if (phoneMatch) {
      const cleaned = phoneMatch[0].trim();
      if (!phone) phone = cleaned;
      if (!whatsapp && raw.toLowerCase().includes('whatsapp')) {
        whatsapp = cleaned;
      } else if (!whatsapp) {
        whatsapp = cleaned;
      }
    }
  }

  return { phone, whatsapp, email };
}

export function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function toWhatsAppHref(number: string, contextTitle?: string): string {
  let digits = number.replace(/\D/g, '');
  if (digits.startsWith('01')) {
    digits = `88${digits}`;
  }
  const text = contextTitle
    ? `?text=${encodeURIComponent(`Assalamu Alaikum, I saw "${contextTitle}" on Online Work.`)}`
    : '';
  return `https://wa.me/${digits}${text}`;
}

export async function shareListing(params: {
  title: string;
  text: string;
}): Promise<'shared' | 'copied'> {
  const shareUrl =
    typeof window !== 'undefined' && window.location.href.startsWith('http')
      ? window.location.href
      : SITE_CANONICAL_URL;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: params.title,
        text: params.text,
        url: shareUrl,
      });
      return 'shared';
    } catch {
      // Fall back to clipboard copy if share sheet dismissed or unsupported
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(`${params.title} — ${shareUrl}`);
  }
  return 'copied';
}
