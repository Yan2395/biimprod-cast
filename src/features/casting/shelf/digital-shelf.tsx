import { useRef, type PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { ActorProfile } from "../types";

const RIBBON: Record<ActorProfile["status"], string> = {
  shortlist: "bg-foil",
  audition: "bg-[var(--ribbon-blue)]",
  rejected: "bg-[var(--ribbon-red)]",
  new: "bg-transparent",
};

function ActorBook({ actor, selected, onOpen, onToggle }: { actor: ActorProfile; selected: boolean; onOpen: () => void; onToggle: () => void }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className="relative shrink-0" style={{ perspective: 1200 }} {...(reduce ? {} : { layoutId: `book-${actor.id}` })}>
      <motion.button
        type="button"
        onClick={onOpen}
        aria-label={`Открыть досье: ${actor.fullName}`}
        whileHover={reduce ? {} : { y: -10, z: 30, rotateY: -14, scale: 1.04 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="book-spine relative flex h-56 w-14 flex-col items-center justify-between rounded-sm py-3 sm:h-64 sm:w-16"
      >
        <span className={`absolute left-1/2 top-0 h-10 w-3 -translate-x-1/2 ${RIBBON[actor.status]}`} style={{ clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} />
        <span className="mt-8 h-px w-9 bg-foil/60" />
        <span className="foil max-h-36 overflow-hidden font-display text-[11px] font-semibold uppercase tracking-wider [writing-mode:vertical-rl] rotate-180 sm:max-h-44">{actor.fullName}</span>
        <span className="foil flex flex-col items-center text-[9px] leading-tight opacity-80"><span>{actor.age}</span><span>{actor.height}</span><span className="mt-1 h-px w-9 bg-foil/60" /></span>
      </motion.button>
      <button type="button" onClick={onToggle} aria-label={selected ? "Убрать из выбранных" : "Выбрать"} className={`absolute -bottom-2 left-1/2 z-10 grid size-5 -translate-x-1/2 place-items-center rounded-full border text-[10px] ${selected ? "border-primary bg-primary text-primary-foreground" : "border-foil/50 bg-background/80 text-transparent hover:text-foil"}`}>
        <Check className="size-3" />
      </button>
    </motion.div>
  );
}

function ShelfRow({ actors, selectedIds, onOpen, onToggle }: { actors: ActorProfile[]; selectedIds: string[]; onOpen: (a: ActorProfile) => void; onToggle: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.pointerType !== "mouse" || !ref.current) return; drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }; };
  const move = (e: PointerEvent<HTMLDivElement>) => { if (!drag.current || !ref.current) return; const dx = e.clientX - drag.current.x; if (Math.abs(dx) > 4) drag.current.moved = true; ref.current.scrollLeft = drag.current.left - dx; };
  const up = () => { setTimeout(() => { drag.current = null; }, 0); };
  return (
    <div className="relative">
      <button type="button" aria-label="Листать влево" onClick={() => scroll(-1)} className="absolute left-1 top-1/2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-background/70 text-foil backdrop-blur"><ChevronLeft className="size-4" /></button>
      <div
        ref={ref}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        onClickCapture={(e) => { if (drag.current?.moved) { e.stopPropagation(); e.preventDefault(); } }}
        className="flex cursor-grab items-end gap-1.5 overflow-x-auto px-12 pb-3 pt-8 [scrollbar-width:none] active:cursor-grabbing"
      >
        {actors.map((a) => <ActorBook key={a.id} actor={a} selected={selectedIds.includes(a.id)} onOpen={() => onOpen(a)} onToggle={() => onToggle(a.id)} />)}
      </div>
      <button type="button" aria-label="Листать вправо" onClick={() => scroll(1)} className="absolute right-1 top-1/2 z-20 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-background/70 text-foil backdrop-blur"><ChevronRight className="size-4" /></button>
      <div className="shelf-plank rounded-sm" />
    </div>
  );
}

export function DigitalShelf({ actors, selectedIds, onOpen, onToggle }: { actors: ActorProfile[]; selectedIds: string[]; onOpen: (a: ActorProfile) => void; onToggle: (id: string) => void }) {
  const perRow = 14;
  const rows: ActorProfile[][] = [];
  for (let i = 0; i < actors.length; i += perRow) rows.push(actors.slice(i, i + perRow));
  return (
    <div className="shelf-room space-y-10 overflow-hidden rounded-xl px-2 py-6 sm:px-4">
      {rows.map((row, i) => <ShelfRow key={i} actors={row} selectedIds={selectedIds} onOpen={onOpen} onToggle={onToggle} />)}
    </div>
  );
}
