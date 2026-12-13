import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ActorSocialLinks, instagramLink, whatsappLink } from '@/features/casting/social-links';
import { demoActors } from '@/features/casting/data';

afterEach(cleanup);
const base = demoActors[0];
if (!base) throw new Error('Actor missing');

it('excludes both social actions from the DOM when contact fields are empty', () => {
  render(<ActorSocialLinks actor={{ ...base, contacts: { whatsapp: '   ' }, customFields: { Instagram: '  ' } }} />);
  expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'WhatsApp' })).toBeNull();
});
it('shows Instagram from imported readable fields and WhatsApp from actor contacts', () => {
  render(<ActorSocialLinks actor={{ ...base, contacts: { whatsapp: '+7 (700) 123-45-67' }, customFields: { Instagram: '@actor_test' } }} />);
  expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/actor_test/');
  expect(screen.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/77001234567');
});
it('reads machine keys and imported WhatsApp without inventing a contact from phone', () => {
  const { rerender } = render(<ActorSocialLinks actor={{ ...base, contacts: {}, customFields: { instagramUrl: 'https://instagram.com/actor.test/', WhatsApp: 'https://wa.me/77001234567' } }} />);
  expect(screen.getAllByRole('link')).toHaveLength(2);
  rerender(<ActorSocialLinks actor={{ ...base, contacts: { phone: '+77001234567' }, customFields: {} }} />);
  expect(screen.queryByRole('link', { name: 'WhatsApp' })).toBeNull();
});
it('rejects invalid and unsafe links rather than showing unusable actions', () => {
  expect(instagramLink('javascript:alert(1)')).toBeNull();
  expect(instagramLink('https://instagram.com.evil.test/actor')).toBeNull();
  expect(whatsappLink('https://evil.test/77001234567')).toBeNull();
  expect(whatsappLink('not a number')).toBeNull();
  expect(instagramLink('instagram.com/actor_test?hl=en')).toBe('https://www.instagram.com/actor_test/');
});