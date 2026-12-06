import { describe, expect, it } from 'vitest';
import { isPhotoValue, MAX_PHOTO_LENGTH, preparePhoto } from '@/features/intake/photo';
import { emptyIntake, toRecord, RECORD_KEYS } from '@/features/intake/schema';
import { autoMapColumns, rowsToActors } from '@/features/casting/import';
import { invalidFields } from '@/features/intake/validation';
import { profileFields } from '@/features/casting/profile-fields';

describe('Actor intake photos', () => {
  const photo = 'data:image/jpeg;base64,/9j/2Q==';
  it('keeps a selected portrait in the exported and imported actor record', () => {
    const record = toRecord({ ...emptyIntake, legalName: 'Актёр с фотографией', primaryPhotoUrl: photo });
    const [actor] = rowsToActors([record], autoMapColumns(Object.keys(record)));
    expect(actor?.primaryPhotoUrl).toBe(photo);
    expect(record['primaryPhotoUrl']).toBe(photo);
  });
  it('appends the portrait without shifting existing spreadsheet values', () => {
    expect(RECORD_KEYS.indexOf('primaryPhotoUrl')).toBe(RECORD_KEYS.indexOf('consent') + 1);
    expect(RECORD_KEYS.indexOf('dayRate')).toBeGreaterThan(RECORD_KEYS.indexOf('primaryPhotoUrl'));
  });
  it('rejects an oversized embedded photo instead of losing the submitted form', () => {
    expect(isPhotoValue(`data:image/jpeg;base64,${'A'.repeat(MAX_PHOTO_LENGTH)}`)).toBe(false);
  });
  it('requires a safe photo URL or JPEG and permits an omitted photo', () => {
    expect(isPhotoValue('https://example.com/photo.jpg')).toBe(true);
    expect(isPhotoValue('javascript:alert(1)')).toBe(false);
    expect(isPhotoValue('data:image/svg+xml;base64,AAAA')).toBe(false);
    expect(isPhotoValue('')).toBe(true);
    expect(invalidFields({ ...emptyIntake, primaryPhotoUrl: 'not a URL' }, 2)).toContain('primaryPhotoUrl');
  });
  it('rejects unsupported files before decoding', async () => {
    await expect(preparePhoto(new File(['not an image'], 'file.svg', { type: 'image/svg+xml' }))).rejects.toThrow('format');
  });
  it('does not reveal imported private contact fields during pitching', () => {
    const fields = { email: 'actor@example.com', emergencyContact: '+77000000000', education: 'Театр' };
    expect(profileFields(fields, true)).toEqual([['Образование', 'Театр']]);
    expect(profileFields(fields, false)).toHaveLength(3);
  });
});