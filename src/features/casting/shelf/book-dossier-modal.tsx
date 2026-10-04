import { LogisticsPanel } from "../logistics/logistics-panel";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import QRCode from "qrcode";
import { ChevronLeft, ChevronRight, MessageCircle, Phone, Send, Star, X } from "lucide-react";
import { useCastingStore } from "../store";
import { STATUS_LABELS, type ActorProfile } from "../types";

const STAMP: Record<ActorProfile["status"], string> = { new: "НОВЫЙ", shortlist: "В ШОРТ-ЛИСТЕ", audition: "НА ПРОБАХ", rejected: "ОТКАЗ" };

export function BookDossierModal({ actor, onClose }: { actor: ActorProfile; onClose: () => void }) {
  const reduce = useReducedMotion();
  const updateActor = useCastingStore((s) => s.updateActor);
  const setStatus = useCastingStore((s) => s.setStatus);
  const [open, setOpen] = useState(Boolean(reduce));
  const [page, setPage] = useState(0);
  const [qr, setQr] = useState("");
  const photos = [actor.primaryPhotoUrl, ...actor.galleryPhotoUrls].filter(Boolean);
  const galleryPages = Math.ceil(Math.max(0, photos.length - 1) / 2);
  const totalPages = 1 + galleryPages;

  useEffect(() => { const t = setTimeout(() => setOpen(true), reduce ? 0 : 350); return () => clearTimeout(t); }, [reduce]);
  useEffect(() => { if (actor.videoShowreelUrl) void QRCode.toDataURL(actor.videoShowreelUrl, { margin: 1, color: { dark: "#3b2a1f", light: "#00000000" } }).then(setQr).catch(() => setQr("")); }, [actor.videoShowreelUrl]);
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") setPage((p) => Math.min(totalPages - 1, p + 1)); if (e.key === "ArrowLeft") setPage((p) => Math.max(0, p - 1)); }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [onClose, totalPages]);

  const tg = actor.contacts.telegram; const wa = actor.contacts.whatsapp; const phone = actor.contacts.phone;

  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-overlay/80 p-2 backdrop-blur-sm sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} role="dialog" aria-modal="true" aria-label={`Досье: ${actor.fullName}`}>
      <motion.div {...(reduce ? {} : { layoutId: `book-${actor.id}` })} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-4xl" style={{ perspective: 2000 }}>
        <button onClick={onClose} aria-label="Закрыть" className="absolute -top-3 right-0 z-30 grid size-9 place-items-center rounded-full bg-background/90 text-foreground shadow-lg sm:-right-3"><X className="size-4" /></button>
        <div className="relative grid max-h-[90vh] overflow-y-auto rounded-md shadow-2xl md:grid-cols-2 md:overflow-visible" style={{ transformStyle: "preserve-3d" }}>
          {/* Left page */}
          <AnimatePresence mode="wait">
            <motion.section key={`l-${page}`} initial={reduce ? false : { rotateY: 25, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={reduce ? {} : { rotateY: -25, opacity: 0 }} transition={{ duration: 0.35 }} style={{ transformOrigin: "right center" }} className="paper-page relative min-h-[420px] p-6 md:rounded-l-md md:shadow-[inset_-25px_0_30px_-20px_rgba(0,0,0,.35)]">
              {page === 0 ? (
                <>
                  <div className="relative mx-auto w-56 rotate-[-2deg] bg-paper p-2 pb-6 shadow-lg">
                    <span className="absolute -top-3 left-6 h-8 w-3 rounded-full border-2 border-paper-ink/50" aria-hidden />
                    {actor.primaryPhotoUrl ? <img src={actor.primaryPhotoUrl} alt={actor.fullName} className="aspect-[4/5] w-full object-cover" /> : <div className="grid aspect-[4/5] place-items-center bg-paper-ink/10 text-sm">Нет фото</div>}
                  </div>
                  <div className="mt-6 flex flex-wrap justify-center gap-2 font-typewriter text-xs">
                    {[["Рост", `${actor.height} см`], ["Возраст", `${actor.age}`], ["Город", actor.location]].map(([k, v]) => <span key={k} className="rounded border-2 border-paper-ink/50 px-2 py-1 uppercase">{k}: {v}</span>)}
                  </div>
                  {qr && <div className="mt-5 flex items-center justify-center gap-3"><img src={qr} alt="QR-код видеовизитки" className="size-20" /><span className="font-typewriter text-xs">Видеовизитка —<br />наведите камеру</span></div>}
                </>
              ) : (
                <div className="grid h-full place-items-center">{photos[page * 2 - 1] && <img src={photos[page * 2 - 1]} alt={`${actor.fullName}, фото`} className="max-h-96 rotate-1 bg-paper p-2 shadow-lg" />}</div>
              )}
            </motion.section>
          </AnimatePresence>

          {/* Right page */}
          <AnimatePresence mode="wait">
            <motion.section key={`r-${page}`} initial={reduce ? false : { rotateY: -25, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={reduce ? {} : { rotateY: 25, opacity: 0 }} transition={{ duration: 0.35 }} style={{ transformOrigin: "left center" }} className="paper-page relative min-h-[420px] p-6 md:rounded-r-md md:shadow-[inset_25px_0_30px_-20px_rgba(0,0,0,.3)]">
              <span className="absolute -top-1 right-8 h-16 w-4 bg-stamp" style={{ clipPath: "polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)" }} aria-hidden />
              {page === 0 ? (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-semibold">{actor.fullName}</h2>
                  <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`Оценка ${n}`} onClick={() => updateActor(actor.id, { rating: n })}><Star className={`size-5 ${n <= Math.round(actor.rating) ? "fill-rating text-rating" : "text-paper-ink/30"}`} /></button>)}</div>
                  {actor.experienceText && <p className="text-sm leading-relaxed">{actor.experienceText}</p>}
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1 font-typewriter text-xs">{Object.entries(actor.customFields).slice(0, 6).map(([k, v]) => <div key={k} className="contents"><dt className="opacity-60">{k}</dt><dd>{v}</dd></div>)}</dl>
                  <label className="block"><span className="font-typewriter text-xs opacity-60">Заметки режиссёра</span><textarea value={actor.directorNotes} maxLength={2000} onChange={(e) => updateActor(actor.id, { directorNotes: e.target.value })} rows={4} className="mt-1 w-full resize-none border-0 bg-[repeating-linear-gradient(transparent_0_23px,color-mix(in_oklab,var(--paper-ink)_18%,transparent)_23px_24px)] font-typewriter text-sm leading-6 text-paper-ink outline-none" placeholder="Пишите здесь…" /></label>
                  <details className="rounded border border-paper-ink/30 p-2"><summary className="cursor-pointer font-typewriter text-xs uppercase">Логистика и финансы</summary><div className="mt-2"><LogisticsPanel actor={actor} paper /></div></details>
                  <div className="flex flex-wrap gap-2">
                    {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1 rounded border border-paper-ink/40 px-2 py-1 text-xs"><Phone className="size-3" />Позвонить</a>}
                    {tg && <a href={`https://t.me/${encodeURIComponent(tg.replace(/^@/, ""))}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded border border-paper-ink/40 px-2 py-1 text-xs"><Send className="size-3" />Telegram</a>}
                    {wa && <a href={`https://wa.me/${wa.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded border border-paper-ink/40 px-2 py-1 text-xs"><MessageCircle className="size-3" />WhatsApp</a>}
                  </div>
                  <select value={actor.status} onChange={(e) => setStatus(actor.id, e.target.value as ActorProfile["status"])} className="rounded border border-paper-ink/40 bg-transparent px-2 py-1 text-xs" aria-label="Статус">{(Object.keys(STATUS_LABELS) as ActorProfile["status"][]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select>
                  <AnimatePresence mode="wait">
                    {open && actor.status !== "new" && <motion.span key={actor.status} initial={reduce ? false : { scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 0.85 }} className="rubber-stamp absolute bottom-6 right-6 px-3 py-1 font-typewriter text-sm">{STAMP[actor.status]}</motion.span>}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="grid h-full place-items-center">{photos[page * 2] ? <img src={photos[page * 2]} alt={`${actor.fullName}, фото`} className="max-h-96 -rotate-1 bg-paper p-2 shadow-lg" /> : <p className="font-typewriter text-sm opacity-50">Конец галереи</p>}</div>
              )}
            </motion.section>
          </AnimatePresence>

          {/* Front cover flipping open */}
          {!reduce && (
            <motion.div aria-hidden className="book-spine pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 origin-left rounded-r-md md:grid place-items-center" initial={{ rotateY: 0 }} animate={{ rotateY: open ? -180 : 0 }} transition={{ duration: 0.9, ease: [0.6, 0, 0.3, 1] }} style={{ backfaceVisibility: "hidden", transformStyle: "preserve-3d" }}>
              <span className="foil font-display text-2xl font-semibold uppercase tracking-widest">{actor.fullName}</span>
            </motion.div>
          )}
        </div>
        {totalPages > 1 && (
          <div className="mt-3 flex items-center justify-center gap-3 text-sm text-foreground">
            <button className="icon-button" aria-label="Предыдущая страница" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="size-4" /></button>
            <span>Разворот {page + 1} из {totalPages}</span>
            <button className="icon-button" aria-label="Следующая страница" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}><ChevronRight className="size-4" /></button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
