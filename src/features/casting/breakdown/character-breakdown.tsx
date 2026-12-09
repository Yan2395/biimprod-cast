import { formatAge } from '@/features/localization/plurals';
import { t as tr, useLocale } from '@/features/localization/locale';
import { Button } from '@/components/ui/button';
import { useState, type DragEvent } from "react";
import { Check, Plus, Trash2, UserPlus } from "lucide-react";
import { NumericInput } from "@/components/numeric-input";
import { useCastingStore } from "../store";
import { scoreActorForRole } from "../matching";
import type { CastingRole } from "../pipeline";
import type { ActorProfile } from "../types";

function Thumb({ actor }: { actor: ActorProfile }) {
  useLocale();
  return actor.primaryPhotoUrl ? <img src={actor.primaryPhotoUrl} alt={actor.fullName} className="size-10 shrink-0 rounded-lg object-cover" /> : <div className="size-10 shrink-0 rounded-lg bg-muted" />;
}

function RoleCard({ role, onOpenActor }: { role: CastingRole; onOpenActor: (a: ActorProfile) => void }) {
  useLocale();
  const { actors, assignments, stages, updateRole, removeRole, assign } = useCastingStore();
  const [over, setOver] = useState(false);
  const assigned = assignments[role.id] ?? {};
  const firstStage = stages[0]?.id ?? "applied";
  const ranked = actors.map((a) => ({ a, score: scoreActorForRole(a, role) })).sort((x, y) => y.score - x.score);
  const age = role.targetAgeRange ?? [18, 60]; const height = role.targetHeightRange ?? [150, 200];
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); const id = e.dataTransfer.getData("text/actor-id"); if (id) assign(role.id, id, firstStage); };

  return (
    <article onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop} className={`rounded-xl border bg-card p-4 transition ${over ? "border-primary shadow-glow" : "border-border"}`}>
      <div className="flex items-start gap-2">
        <input className="field font-display text-sm" value={role.title} maxLength={120} onChange={(e) => updateRole(role.id, { title: e.target.value })} aria-label={tr("Название роли")} />
        <Button variant="ghost" className="icon-button shrink-0" title={tr("Удалить роль")} aria-label={tr("Удалить роль")} onClick={() => removeRole(role.id)}><Trash2 className="size-4" /></Button>
      </div>
      <textarea className="field mt-2 min-h-16 resize-y text-xs" maxLength={1000} value={role.description} placeholder={tr("Описание персонажа")} onChange={(e) => updateRole(role.id, { description: e.target.value })} />
      <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 [&_label]:min-w-0 [&_input]:min-w-0">
        <label><span className="field-label">{tr("Пол")}</span><select className="field" value={role.targetGender ?? "any"} onChange={(e) => updateRole(role.id, { targetGender: e.target.value as "male" | "female" | "any" })}><option value="any">{tr("Любой")}</option><option value="male">{tr("Мужской")}</option><option value="female">{tr("Женский")}</option></select></label>
        <div><span className="field-label">{tr("Возраст")}</span><span className="flex gap-1"><NumericInput aria-label={tr("Возраст от")} max={250} className="field px-2" value={age[0]} onChange={(n) => updateRole(role.id, { targetAgeRange: [n, age[1]] })} /><NumericInput aria-label={tr("Возраст до")} max={250} className="field px-2" value={age[1]} onChange={(n) => updateRole(role.id, { targetAgeRange: [age[0], n] })} /></span></div>
        <div><span className="field-label">{tr("Рост, см")}</span><span className="flex gap-1"><NumericInput aria-label={tr("Рост от, см")} max={250} className="field px-2" value={height[0]} onChange={(n) => updateRole(role.id, { targetHeightRange: [n, height[1]] })} /><NumericInput aria-label={tr("Рост до, см")} max={250} className="field px-2" value={height[1]} onChange={(n) => updateRole(role.id, { targetHeightRange: [height[0], n] })} /></span></div>
      </div>
      <h4 className="mt-4 text-xs text-muted-foreground">{tr("Назначены (")}{Object.keys(assigned).length}{tr(") — перетащите актёра сюда")}</h4>
      <div className="mt-2 flex min-h-12 flex-wrap gap-2 rounded-lg border border-dashed border-border p-2">
        {actors.filter((a) => assigned[a.id]).map((a) => <span key={a.id} className="chip flex items-center gap-1"><Button variant="ghost" onClick={() => onOpenActor(a)}>{a.fullName}</Button><Button variant="ghost" aria-label={tr("Снять с роли")} onClick={() => assign(role.id, a.id, null)}>×</Button></span>)}
      </div>
      <h4 className="mt-4 text-xs text-muted-foreground">{tr("Автоподбор")}</h4>
      <ul className="mt-2 space-y-1.5">
        {ranked.slice(0, 6).map(({ a, score }) => (
          <li key={a.id} className="flex items-center gap-2 text-sm">
            <Thumb actor={a} />
            <Button variant="ghost" className="min-w-0 flex-1 truncate text-left" onClick={() => onOpenActor(a)}>{a.fullName}<span className="block text-[11px] text-muted-foreground">{formatAge(a.age)} · {a.height} {tr("см")}</span></Button>
            <span className="w-20"><span className="block h-1.5 overflow-hidden rounded-full bg-muted"><span className={`block h-full ${score >= 75 ? "bg-success" : score >= 45 ? "bg-rating" : "bg-destructive"}`} style={{ width: `${score}%` }} /></span><span className="text-[11px] text-muted-foreground">{score}%</span></span>
            {assigned[a.id] ? <Check className="size-4 text-success" aria-label={tr("Назначен")} /> : <Button variant="ghost" className="icon-button" title={tr("Назначить на роль")} aria-label={`${tr("Назначить ")}${a.fullName}`} onClick={() => assign(role.id, a.id, firstStage)}><UserPlus className="size-4" /></Button>}
          </li>
        ))}
      </ul>
    </article>
  );
}

export function CharacterBreakdown({ actors, onOpenActor }: { actors: ActorProfile[]; onOpenActor: (a: ActorProfile) => void }) {
  useLocale();
  const roles = useCastingStore((s) => s.roles); const addRole = useCastingStore((s) => s.addRole); const updateRole = useCastingStore((s) => s.updateRole);
  const add = () => { const id = addRole(tr("Новый персонаж"), ""); updateRole(id, { targetGender: "any", targetAgeRange: [20, 40], targetHeightRange: [160, 190] }); };
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[220px_1fr] [&_article]:min-w-0">
      <aside className="min-w-0 rounded-xl border border-border bg-card p-3 xl:sticky xl:top-44 xl:self-start">
        <h3 className="mb-2 text-xs text-muted-foreground">{tr("Актёры — перетащите на карточку роли")}</h3>
        <div className="flex gap-2 overflow-x-auto xl:max-h-[60vh] xl:flex-col xl:overflow-y-auto">
          {actors.map((a) => <div key={a.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/actor-id", a.id)} className="flex shrink-0 cursor-grab items-center gap-2 rounded-lg border border-border p-1.5 text-xs active:cursor-grabbing"><Thumb actor={a} /><span className="truncate">{a.fullName}</span></div>)}
        </div>
      </aside>
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {roles.map((r) => <RoleCard key={r.id} role={r} onOpenActor={onOpenActor} />)}
        <Button variant="ghost" onClick={add} className="grid min-h-48 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:border-primary hover:text-primary"><span className="flex items-center gap-2"><Plus className="size-4" />{tr("Новый персонаж")}</span></Button>
      </div>
    </div>
  );
}
