import { choose, useLocale } from '@/features/localization/locale';
import { useCastingStore } from './store';
export function ProjectIdentity({ editable = false }: { editable?: boolean }) {
 useLocale(); const title = useCastingStore(s=>s.pdfConfig.projectTitle); const set = useCastingStore(s=>s.setPdfConfig);
 return <div className="min-w-0">{editable ? <input aria-label={choose('Project name','Название проекта','Жоба атауы')} className="w-full min-w-0 max-w-72 border-b border-transparent bg-transparent py-1 text-sm font-semibold focus:border-primary focus:outline-none" maxLength={100} placeholder={choose('Project name','Название проекта','Жоба атауы')} value={title} onChange={e=>set({projectTitle:e.target.value})}/> : <strong className="break-words text-sm">{title || choose('Actor workspace','База актёров','Актёрлер базасы')}</strong>}<p className="text-[11px] text-muted-foreground">{choose('Actor workspace','База актёров','Актёрлер базасы')}</p></div>;
}
