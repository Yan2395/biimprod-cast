import { formatAge } from '@/features/localization/plurals';
import { t as tr } from '@/features/localization/locale';
import { choose, useLocale } from '@/features/localization/locale';
import { ProfileEditor } from '../profile-editor';
import { MimicryAtlas } from '@/features/intake/mimicry-atlas';
import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MessageCircle, Phone, Send, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { IntakeQr } from '@/components/intake-qr';
import { PhotoField } from '@/features/intake/photo-field';
import { ActorPhoto } from '../actor-photo';
import { profileFields } from '../profile-fields';
import { LogisticsPanel } from '../logistics/logistics-panel';
import { useCastingStore } from '../store';
import { formatKzt } from "../matching";
import { STATUS_LABELS, type ActorProfile } from '../types';

export function BookDossierModal({ actor, onClose }: { actor: ActorProfile; onClose: () => void }) {
  const {lang} = useLocale(); const [editing,setEditing] = useState(false);
  const reduce = useReducedMotion();
  const updateActor = useCastingStore(s => s.updateActor);
  const setStatus = useCastingStore(s => s.setStatus);
  const pitching = useCastingStore(s => s.pitchingMode);
  const [page, setPage] = useState(0);
  const photos = [actor.primaryPhotoUrl, ...actor.galleryPhotoUrls].filter(Boolean);
  const totalPages = 1 + Math.ceil(Math.max(0, photos.length - 1) / 2);
  useEffect(() => { setPage(0); }, [actor.id]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); setPage(p => Math.min(totalPages - 1, p + 1)); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setPage(p => Math.max(0, p - 1)); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [totalPages]);
  const currentPage = Math.min(page, totalPages - 1);
  return <Dialog.Root open onOpenChange={value => { if (!value) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-sm" />
      <Dialog.Content aria-describedby={undefined} className="fixed inset-x-2 top-1/2 z-50 mx-auto flex max-h-[calc(100dvh-16px)] max-w-4xl -translate-y-1/2 flex-col overflow-hidden rounded-md bg-paper text-paper-ink shadow-2xl outline-none sm:inset-x-6 sm:max-h-[90dvh]">
        <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-b border-paper-ink/20 px-4 py-3">
          <Dialog.Title className="min-w-0 break-words font-display text-base font-semibold">{actor.fullName}</Dialog.Title>
          {!pitching&&<Button variant="outline" size="sm" onClick={()=>setEditing(v=>!v)}>{editing?choose("Profile","Профиль","Профиль"):choose("Edit","Редактировать","Өңдеу")}</Button>}<Dialog.Close asChild><Button variant="ghost" size="icon" aria-label={tr("Закрыть досье")} title={tr("Закрыть досье")} className="shrink-0 text-paper-ink"><X /></Button></Dialog.Close>
        </header>
        <motion.div className="relative min-h-0 overflow-y-auto overscroll-contain" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {editing ? <div className="p-4 md:p-6"><ProfileEditor actor={actor} onDone={()=>setEditing(false)}/></div> : <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${actor.id}-${currentPage}`} initial={reduce ? false : { opacity: 0, x: 16, rotateY: 7 }} animate={{ opacity: 1, x: 0, rotateY: 0 }} exit={reduce ? {} : { opacity: 0, x: -12 }} transition={{ duration: 0.28 }} className="grid min-w-0 md:grid-cols-2">
              {currentPage === 0 ? <>
                <section className="paper-page min-w-0 p-4 md:p-6">
                  <div className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-4 md:block">
                    <ActorPhoto src={actor.primaryPhotoUrl} name={actor.fullName} className="aspect-[4/5] w-full rounded-sm md:mx-auto md:max-w-60" />
                    <dl className="grid min-w-0 gap-2 font-sans text-xs md:mt-5 md:grid-cols-2">
                      {[[tr("Возраст"), formatAge(actor.age)], [tr("Рост"), `${actor.height}${tr(" см")}`], ...(actor.weight !== undefined ? [[tr("Вес"), `${actor.weight}${tr(" кг")}`]] : []), [tr("Город"), actor.location], ...(!pitching ? [[choose("Actor fees (₸ / shift)","Гонорар актёра (₸ / смена)","Актёр гонорары (₸ / ауысым)"),formatKzt(actor.financials?.dayRate??0)]] : [])].map(([key, value]) => <div key={key} className="min-w-0"><dt className="opacity-60">{key}</dt><dd className="break-words">{value}</dd></div>)}
                    </dl>
                  </div>
                  {!pitching && <details className="mt-4"><summary className="cursor-pointer text-xs">{tr("Изменить фотографию")}</summary><div className="mt-3"><PhotoField lang={lang} value={actor.primaryPhotoUrl} onChange={primaryPhotoUrl => updateActor(actor.id, { primaryPhotoUrl })} /></div></details>}
                  {actor.videoShowreelUrl && <div className="mt-5"><IntakeQr url={actor.videoShowreelUrl} label="" /><Button asChild variant="link"><a href={actor.videoShowreelUrl} target="_blank" rel="noreferrer">{tr("Видеовизитка")}</a></Button></div>}
                </section>
                <section className="paper-page min-w-0 space-y-4 border-t border-paper-ink/20 p-4 md:border-l md:border-t-0 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex gap-1" aria-label={tr("Рейтинг")}>{[1,2,3,4,5].map(n => <Button key={n} size="icon" variant="ghost" aria-label={`${tr("Оценка ")}${n}`} aria-pressed={n <= actor.rating} title={`${tr("Оценка ")}${n}`} onClick={() => updateActor(actor.id, { rating: n })}><Star className={n <= actor.rating ? 'fill-rating text-rating' : 'text-paper-ink/40'} /></Button>)}</div>
                    <select aria-label={tr("Статус")} value={actor.status} onChange={e => setStatus(actor.id, e.target.value as ActorProfile['status'])} className="max-w-full rounded border border-paper-ink/30 bg-paper px-2 py-2 text-xs">{(Object.keys(STATUS_LABELS) as ActorProfile['status'][]).map(status => <option key={status} value={status}>{tr(STATUS_LABELS[status])}</option>)}</select>
                  </div>
                  {actor.experienceText && <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{actor.experienceText}</p>}
                  <MimicryAtlas value={JSON.stringify(actor.mimicryAtlas??[])}/><dl className="grid min-w-0 grid-cols-[minmax(0,0.4fr)_minmax(0,0.6fr)] gap-x-3 gap-y-2 text-xs">{profileFields(actor.customFields, pitching).map(([key,value]) => <div key={key} className="contents"><dt className="break-words opacity-60">{key}</dt><dd className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{value}</dd></div>)}</dl>
                  {!pitching && <label className="block"><span className="field-label">{tr("Заметки режиссёра")}</span><textarea value={actor.directorNotes} maxLength={2000} onChange={e => updateActor(actor.id, { directorNotes: e.target.value })} rows={4} className="w-full rounded border border-paper-ink/20 bg-paper p-2 font-sans text-sm" /></label>}
                  <details className="border-t border-paper-ink/20 pt-3"><summary className="cursor-pointer text-xs">{tr("Логистика и финансы")}</summary><div className="mt-3"><LogisticsPanel actor={actor} paper /></div></details>
                  {!pitching && <div className="flex flex-wrap gap-2">
                    {actor.contacts.phone && <Button asChild variant="outline" size="sm"><a href={`tel:${actor.contacts.phone.replace(/[^\d+]/g,'')}`}><Phone />{tr("Позвонить")}</a></Button>}
                    {actor.contacts.telegram && <Button asChild variant="outline" size="sm"><a href={`https://t.me/${encodeURIComponent(actor.contacts.telegram.replace(/^@/,''))}`} target="_blank" rel="noreferrer"><Send />Telegram</a></Button>}
                    {actor.contacts.whatsapp && <Button asChild variant="outline" size="sm"><a href={`https://wa.me/${actor.contacts.whatsapp.replace(/\D/g,'')}`} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>}
                  </div>}
                </section>
              </> : <section className="paper-page col-span-full grid gap-4 p-4 md:grid-cols-2 md:p-6">{photos.slice(currentPage * 2 - 1, currentPage * 2 + 1).map((src, index) => <ActorPhoto key={`${index}-${src}`} src={src} name={`${actor.fullName}${tr(", фото ")}${currentPage * 2 + index}`} className="mx-auto aspect-[4/5] w-full max-w-80 rounded-sm" />)}</section>}
            </motion.div>
          </AnimatePresence>}
          {!reduce && !editing && <motion.div aria-hidden className="book-spine pointer-events-none absolute inset-y-0 right-0 w-1/2 origin-left" initial={{ rotateY: 0, opacity: 1 }} animate={{ rotateY: -85, opacity: 0 }} transition={{ duration: 0.45, ease: 'easeOut' }} />}
        </motion.div>
        {totalPages > 1 && <footer className="flex shrink-0 items-center justify-center gap-4 border-t border-paper-ink/20 px-4 py-2"><Button variant="ghost" size="icon" title={tr("Предыдущая страница")} aria-label={tr("Предыдущая страница")} disabled={currentPage === 0} onClick={() => setPage(p => Math.max(0,p-1))}><ChevronLeft /></Button><span className="text-xs" aria-live="polite">{tr("Разворот")}{currentPage+1} {tr("из")}{totalPages}</span><Button variant="ghost" size="icon" title={tr("Следующая страница")} aria-label={tr("Следующая страница")} disabled={currentPage >= totalPages-1} onClick={() => setPage(p => Math.min(totalPages-1,p+1))}><ChevronRight /></Button></footer>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
