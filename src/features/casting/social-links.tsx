import { Instagram, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { recordKey } from '@/features/intake/record-labels';
import type { ActorProfile } from './types';

function contactField(actor: ActorProfile, aliases: string[]): string {
  return Object.entries(actor.customFields).find(([key, value]) =>
    aliases.includes(recordKey(key).toLowerCase()) && value.trim()
  )?.[1]?.trim() ?? '';
}

export function instagramLink(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  let handle = text.replace(/^@/, '');
  if (/^(https?:\/\/|(?:www\.)?instagram\.com\/)/i.test(text)) {
    try {
      const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
      if (!['instagram.com', 'www.instagram.com'].includes(url.hostname.toLowerCase())) return null;
      handle = url.pathname.replace(/^\//, '').replace(/\/$/, '');
    } catch { return null; }
  }
  return /^[a-zA-Z0-9._]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}/` : null;
}

export function whatsappLink(value: string): string | null {
  let phone = value.trim();
  if (/^(https?:\/\/|wa\.me\/)/i.test(phone)) {
    try {
      const url = new URL(/^https?:\/\//i.test(phone) ? phone : `https://${phone}`);
      if (url.hostname !== 'wa.me') return null;
      phone = url.pathname.replace(/^\//, '');
    } catch { return null; }
  }
  if (!/^[+\d\s()-]+$/.test(phone)) return null;
  const digits = phone.replace(/\D/g, '');
  return /^\d{7,15}$/.test(digits) ? `https://wa.me/${digits}` : null;
}

export function ActorSocialLinks({ actor }: { actor: ActorProfile }) {
  const instagram = instagramLink(contactField(actor, ['instagramurl', 'instagram']));
  const whatsapp = whatsappLink(actor.contacts.whatsapp?.trim() || contactField(actor, ['whatsapp']));
  return <>
    {instagram && <Button asChild variant="outline" size="icon" className="size-11 border-paper-ink/30 bg-paper text-paper-ink hover:bg-paper-ink/10 hover:text-paper-ink"><a href={instagram} aria-label="Instagram" title="Instagram" target="_blank" rel="noopener noreferrer"><Instagram aria-hidden="true" /></a></Button>}
    {whatsapp && <Button asChild variant="outline" size="icon" className="size-11 border-paper-ink/30 bg-paper text-paper-ink hover:bg-paper-ink/10 hover:text-paper-ink"><a href={whatsapp} aria-label="WhatsApp" title="WhatsApp" target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" /></a></Button>}
  </>;
}