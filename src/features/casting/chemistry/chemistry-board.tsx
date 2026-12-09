import { formatAge } from '@/features/localization/plurals';
import { t as tr, useLocale } from '@/features/localization/locale';
import { Button } from '@/components/ui/button';
import { useState } from "react";
import { UserRound } from "lucide-react";
import { pairKey, useCastingStore } from "../store";
import type { ActorProfile } from "../types";

export function ChemistryBoard({ actors }: { actors: ActorProfile[] }) {
  useLocale();
  const pairNotes = useCastingStore((s) => s.pairNotes); const setPairNote = useCastingStore((s) => s.setPairNote);
  const pitching = useCastingStore((s) => s.pitchingMode);
  const selectedIds = useCastingStore((s) => s.selectedIds);
  const [picked, setPicked] = useState<string[]>(() => selectedIds.filter((id) => actors.some((a) => a.id === id)).slice(0, 4));
  const toggle = (id: string) => setPicked((p) => p.includes(id) ? p.filter((x) => x !== id) : p.length >= 4 ? p : [...p, id]);
  const chosen = picked.map((id) => actors.find((a) => a.id === id)).filter((a): a is ActorProfile => Boolean(a));
  const maxH = Math.max(200, ...chosen.map((a) => a.height));
  const minH = chosen.length ? Math.min(...chosen.map((a) => a.height)) : 0;
  const pairs: [ActorProfile, ActorProfile][] = [];
  chosen.forEach((a, i) => chosen.slice(i + 1).forEach((b) => pairs.push([a, b])));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <span className="self-center text-xs text-muted-foreground">{tr("Выберите 2–4 актёров:")}</span>
        {actors.map((a) => <Button variant="ghost" key={a.id} onClick={() => toggle(a.id)} className={picked.includes(a.id) ? "chip chip-active" : "chip"}>{a.fullName}</Button>)}
      </div>
      {chosen.length < 2 ? <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">{tr("Выберите хотя бы двух актёров для сравнения")}</div> : <>
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-display text-sm font-medium">{tr("Сравнение роста")}</h3>
          <div className="relative mt-4 flex h-80 items-end justify-around gap-4 border-b border-border-strong">
            {[150, 160, 170, 180, 190, 200].filter((t) => t <= maxH).map((t) => <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border" style={{ bottom: `${(t / maxH) * 100}%` }}><span className="absolute -top-2 left-0 bg-card pr-1 text-[10px] text-muted-foreground">{t}</span></div>)}
            {chosen.map((a) => (
              <div key={a.id} className="relative z-10 flex w-24 flex-col items-center justify-end" style={{ height: `${(a.height / maxH) * 100}%` }}>
                <div className="size-14 shrink-0 overflow-hidden rounded-full border-2 border-primary/60 bg-muted">{a.primaryPhotoUrl ? <img src={a.primaryPhotoUrl} alt={a.fullName} className="h-full w-full object-cover" /> : <UserRound className="m-3 size-8 text-muted-foreground" />}</div>
                <div className="w-12 flex-1 rounded-t-3xl bg-gradient-to-b from-primary/50 to-primary/10" />
              </div>
            ))}
          </div>
          <div className="flex justify-around gap-4 pt-2 text-center text-xs">{chosen.map((a) => <div key={a.id} className="w-24"><strong className="block truncate">{a.fullName}</strong><span className="text-muted-foreground">{a.height} {tr("см")}{a.height > minH ? ` · +${a.height - minH}` : ""}</span></div>)}</div>
        </section>
        <section className="grid gap-3" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0, 1fr))` }}>
          {chosen.map((a) => <div key={a.id} className="overflow-hidden rounded-xl border border-border bg-card text-xs"><div className="aspect-[4/5] bg-muted">{a.primaryPhotoUrl && <img src={a.primaryPhotoUrl} alt={a.fullName} className="h-full w-full object-cover" />}</div><div className="space-y-1 p-3"><strong className="block font-display text-sm">{a.fullName}</strong><p className="text-muted-foreground">{formatAge(a.age)} · {a.location}</p><p className="text-rating">★ {a.rating.toFixed(1)}</p>{!pitching && a.directorNotes && <p className="line-clamp-3">{a.directorNotes}</p>}</div></div>)}
        </section>
        {!pitching && <section className="space-y-3"><h3 className="font-display text-sm font-medium">{tr("Заметки о парах")}</h3>
          {pairs.map(([a, b]) => { const k = pairKey(a.id, b.id); return <label key={k} className="block rounded-xl border border-border bg-card p-3"><span className="field-label">{a.fullName} × {b.fullName} {tr("· разница")}{Math.abs(a.height - b.height)} {tr("см,")}{formatAge(Math.abs(a.age - b.age))}</span><textarea className="field min-h-16 resize-y" maxLength={1000} value={pairNotes[k] ?? ""} placeholder={tr("Как смотрятся вместе?")} onChange={(e) => setPairNote(a.id, b.id, e.target.value)} /></label>; })}
        </section>}
      </>}
    </div>
  );
}
