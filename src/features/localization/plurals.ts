import type { Lang } from '@/features/intake/schema';
import { useLocale } from './locale';

/** Russian one/few/many forms include the 11–14 exception. */
export function russianPlural(count: number, one: string, few: string, many: string): string {
  const n = Math.abs(count);
  if (!Number.isInteger(n)) return few;
  const lastHundred = n % 100;
  if (lastHundred >= 11 && lastHundred <= 14) return many;
  const lastDigit = n % 10;
  if (lastDigit === 1) return one;
  return lastDigit >= 2 && lastDigit <= 4 ? few : many;
}

export function candidateLabel(count: number, lang: Lang = useLocale.getState().lang): string {
  if (lang === 'ru') return russianPlural(count, 'кандидат', 'кандидата', 'кандидатов');
  return lang === 'kk' ? 'үміткер' : count === 1 ? 'candidate' : 'candidates';
}

export function formatAge(age: number, lang: Lang = useLocale.getState().lang): string {
  const unit = lang === 'ru' ? russianPlural(age, 'год', 'года', 'лет') : lang === 'kk' ? 'жас' : age === 1 ? 'year' : 'years';
  return `${age} ${unit}`;
}