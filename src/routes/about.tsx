import { createFileRoute, Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { SiteFooter } from '@/components/site-footer';
import { LanguageControl } from '@/features/localization/language-control';
import { choose, useLocale } from '@/features/localization/locale';
import { useCastingStore } from '@/features/casting/store';
import { SITE_NAME, SITE_DESCRIPTION, siteHead } from '@/lib/site';
import { t } from '@/features/localization/locale';
export const Route = createFileRoute('/about')({head:()=>siteHead(`${SITE_NAME} — ${choose('About','О проекте','Жоба туралы')}`,t(SITE_DESCRIPTION),'/about'),component:About});
function About() {
 useLocale(); const title = useCastingStore(s=>s.pdfConfig.projectTitle);
 return <main className="mx-auto max-w-4xl px-5 py-8"><header className="flex justify-between gap-3"><Button asChild variant="outline"><Link to="/">{choose('Workspace','Рабочая база','Жұмыс базасы')}</Link></Button><LanguageControl/></header><h1 className="mt-10 text-2xl font-semibold">{title || choose('Actor workspace','База актёров','Актёрлер базасы')}</h1><p className="mt-5 text-base leading-8 text-muted-foreground">{choose('Casting directors bring a director’s vision together with acting talent: developing roles, organizing auditions and finding the right ensemble.','Кастинг-директор соединяет замысел режиссёра с актёрским талантом: изучает персонажей, организует пробы и помогает собрать ансамбль.','Кастинг-директор режиссёрдің ойын актёрлік талантпен ұштастырады: кейіпкерлерді зерттейді, сынақтар ұйымдастырады және актёрлер құрамын жинайды.')}</p><Button asChild className="mt-6"><Link to="/intake">{choose('Actor intake','Анкета актёра','Актёр анкетасы')}</Link></Button><SiteFooter/></main>;
}
