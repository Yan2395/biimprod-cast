import { expect, it } from 'vitest';
import { SITE_NAME, SITE_ORIGIN, siteHead } from '@/lib/site';

it('uses Ayanex as the application name', () => {
  expect(SITE_NAME).toBe('Ayanex');
});

it('generates canonical and social URLs on the Ayanex domain', () => {
  expect(SITE_ORIGIN).toBe('https://ayanex.lovable.app');
  const head = siteHead('Ayanex', 'Actor workspace', '/intake');
  expect(head.links).toContainEqual({ rel: 'canonical', href: 'https://ayanex.lovable.app/intake' });
  expect(head.meta).toContainEqual({ property: 'og:url', content: 'https://ayanex.lovable.app/intake' });
});