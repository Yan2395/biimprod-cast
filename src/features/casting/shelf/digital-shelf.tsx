import { t as tr, useLocale } from '@/features/localization/locale';
import { useRef, type PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActorProfile } from "../types";

const RIBBON: Record<ActorProfile["status"], string> = {
  shortlist: "bg-foil",
  audition: "bg-[var(--ribbon-blue)]",
  rejected: "bg-[var(--ribbon-red)]",
  new: "bg-transparent",
};

function ActorBook({ actor, selected, onOpen, onToggle }: { actor: ActorProfile; selected: boolean; onOpen: () => void; onToggle: () => void }) {
  useLocale();
  const reduce = useReducedMotion();
  return (
    <motion.div className="relative shrink-0" style={{ perspective: 1200 }}>
      <motion.div
        whileHover={reduce ? {} : { y: -6, rotateY: -8 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="relative flex h-56 w-14 flex-col items-center justify-between rounded-sm py-3 sm:h-64 sm:w-16"
      >
        <Button type="button" variant="ghost" aria-label={`${tr("Открыть досье: ")}${actor.fullName}`} onClick={onOpen} className="book-spine flex h-full w-full flex-col items-center justify-between rounded-sm px-0 py-3 hover:bg-transparent">
        <span className={`absolute left-1/2 top-0 h-10 w-3 -translate-x-1/2 ${RIBBON[actor.status]}`} style={{ clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} />
        <span className="mt-8 h-px w-9 bg-foil/60" />
        <span className="foil max-h-36 overflow-hidden font-display text-[11px] font-semibold uppercase tracking-wider [writing-mode:vertical-rl] rotate-180 sm:max-h-44">{actor.fullName}</span>
        <span className="foil flex flex-col items-center text-[9px] leading-tight opacity-80"><span>{actor.age}</span><span>{actor.height}</span><span className="mt-1 h-px w-9 bg-foil/60" /></span>
      </Button>
      </motion.div>
      <Button type="button" variant="ghost" size="icon" onClick={onToggle} aria-pressed={selected} title={selected ? tr("Убрать из выбранных") : tr("Выбрать")} aria-label={`${selected ? "Убрать из выбранных" : "Выбрать"}: ${actor.fullName}`} className={`absolute -bottom-2 left-1/2 z-10 grid size-8 -translate-x-1/2 place-items-center rounded-full border text-[10px] ${selected ? "border-primary bg-primary text-primary-foreground" : "border-foil/50 bg-background/80 text-transparent hover:text-foil"}`}>
        <Check className="size-3" />
      </Button>
    </motion.div>
  );
}

function ShelfRow({ actors, selectedIds, onOpen, onToggle }: { actors: ActorProfile[]; selectedIds: string[]; onOpen: (a: ActorProfile) => void; onToggle: (id: string) => void }) {
  useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.pointerType !== "mouse" || !ref.current) return; drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }; };
  const move = (e: PointerEvent<HTMLDivElement>) => { if (!drag.current || !ref.current) return; const dx = e.clientX - drag.current.x; if (Math.abs(dx) > 4) drag.current.moved = true; ref.current.scrollLeft = drag.current.left - dx; };
  const up = () => { setTimeout(() => { drag.current = null; }, 0); };
  return (
    <div className="relative">
      <Button type="button" variant="ghost" size="icon" aria-label={tr("Листать влево")} onClick={() => scroll(-1)} className="absolute left-1 top-1/2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-background/70 text-foil backdrop-blur"><ChevronLeft className="size-4" /></Button>
      <div
        ref={ref}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        onClickCapture={(e) => { if (drag.current?.moved) { e.stopPropagation(); e.preventDefault(); } }}
        className="flex cursor-grab items-end gap-1.5 overflow-x-auto px-12 pb-3 pt-8 [scrollbar-width:none] active:cursor-grabbing"
      >
        {actors.map((a) => <ActorBook key={a.id} actor={a} selected={selectedIds.includes(a.id)} onOpen={() => onOpen(a)} onToggle={() => onToggle(a.id)} />)}
      </div>
      <Button type="button" variant="ghost" size="icon" aria-label={tr("Листать вправо")} onClick={() => scroll(1)} className="absolute right-1 top-1/2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-background/70 text-foil backdrop-blur"><ChevronRight className="size-4" /></Button>
      <div className="shelf-plank rounded-sm" />
    </div>
  );
}

export function DigitalShelf({ actors, selectedIds, onOpen, onToggle }: { actors: ActorProfile[]; selectedIds: string[]; onOpen: (a: ActorProfile) => void; onToggle: (id: string) => void }) {
  useLocale();
  const perRow = 14;
  const rows: ActorProfile[][] = [];
  for (let i = 0; i < actors.length; i += perRow) rows.push(actors.slice(i, i + perRow));
  return (
    <div className="shelf-room space-y-10 overflow-hidden rounded-md px-2 py-6 sm:px-4">
      {rows.map((row, i) => <ShelfRow key={i} actors={row} selectedIds={selectedIds} onOpen={onOpen} onToggle={onToggle} />)}
    </div>
  );
}
