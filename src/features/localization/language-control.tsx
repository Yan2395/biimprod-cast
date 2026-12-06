import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { choose, useLocale } from './locale';
export function LanguageControl() {
 const { lang, setLang } = useLocale();
 useEffect(() => { try { const saved = localStorage.getItem('casting-language'); if (saved === 'en' || saved === 'ru' || saved === 'kk') setLang(saved); } catch { /* Keep session language. */ } }, [setLang]);
 return <select className="h-9 max-w-24 rounded-md border border-border bg-card px-2 text-xs" aria-label={choose('Language','Язык','Тіл')} value={lang} onChange={e => { const value = e.target.value; if (value === 'en' || value === 'ru' || value === 'kk') setLang(value); }}><option value="en">ENG</option><option value="ru">РУС</option><option value="kk">ҚАЗ</option></select>;
}
export function LanguageTabs() {
 const { lang, setLang } = useLocale();
 useEffect(() => { try { const saved = localStorage.getItem("casting-language"); if(saved === "en" || saved === "ru" || saved === "kk") setLang(saved); } catch { /* Session language is retained. */ } }, [setLang]);
 return <div className="flex gap-1" aria-label={choose('Language','Язык','Тіл')}>{(['kk','ru','en'] as const).map(value => <Button key={value} type="button" variant={lang === value ? 'default' : 'ghost'} aria-pressed={lang === value} onClick={() => setLang(value)}>{value === 'kk' ? 'ҚАЗ' : value === 'ru' ? 'РУС' : 'ENG'}</Button>)}</div>;
}
