import { create } from 'zustand';
import type { Lang } from '@/features/intake/schema';
import translations from './translations.json';
export const useLocale = create<{ lang: Lang; setLang: (lang: Lang) => void }>((set) => ({ lang: 'ru', setLang: lang => { set({ lang }); if (typeof window !== 'undefined') { try { localStorage.setItem('casting-language', lang); } catch { /* Session preference still works. */ } document.documentElement.lang = lang; } } }));
export function t(source: string, lang: Lang = useLocale.getState().lang): string {
 const entry = (translations as Record<string, string[]>)[source.trim()];
 if (lang === 'ru' || !entry) return source;
 const translated = entry[lang === 'en' ? 0 : 1];
 return translated ? source.replace(source.trim(), translated) : source;
}
export function choose(en: string, ru: string, kk: string, lang: Lang = useLocale.getState().lang) { return lang === 'en' ? en : lang === 'kk' ? kk : ru; }
export function localeCode() { return { en: 'en-US', ru: 'ru-RU', kk: 'kk-KZ' }[useLocale.getState().lang]; }
