import { describe, expect, it } from 'vitest';
import { candidateLabel, formatAge } from '@/features/localization/plurals';

describe('Russian candidate counts', () => {
  it.each([[1, 'кандидат'], [21, 'кандидат'], [101, 'кандидат']] as const)('%i uses кандидат', (count, word) => {
    expect(candidateLabel(count, 'ru')).toBe(word);
  });
  it.each([2, 3, 4, 22, 24, 102])('%i uses кандидата', count => {
    expect(candidateLabel(count, 'ru')).toBe('кандидата');
  });
  it.each([0, 5, 10, 11, 12, 13, 14, 15, 20, 25, 111, 112, 114])('%i uses кандидатов', count => {
    expect(candidateLabel(count, 'ru')).toBe('кандидатов');
  });
});

describe('Russian actor ages', () => {
  it.each([1, 21, 31, 41, 101])('%i uses год', age => {
    expect(formatAge(age, 'ru')).toBe(`${age} год`);
  });
  it.each([2, 3, 4, 22, 32, 34])('%i uses года', age => {
    expect(formatAge(age, 'ru')).toBe(`${age} года`);
  });
  it.each([0, 5, 11, 12, 13, 14, 20, 30, 35, 111, 114])('%i uses лет', age => {
    expect(formatAge(age, 'ru')).toBe(`${age} лет`);
  });
  it('keeps English and Kazakh labels localized', () => {
    expect(formatAge(31, 'en')).toBe('31 years');
    expect(formatAge(31, 'kk')).toBe('31 жас');
    expect(candidateLabel(1, 'en')).toBe('candidate');
    expect(candidateLabel(2, 'en')).toBe('candidates');
    expect(candidateLabel(2, 'kk')).toBe('үміткер');
  });
});