import { ScreenplayImportModal } from "@/features/casting/screenplay/import-modal";
import { scriptLabel } from "@/features/casting/screenplay/labels";
import { formatAge } from '@/features/localization/plurals';
import { profileFields } from '@/features/casting/profile-fields';
import { t as tr, useLocale } from '@/features/localization/locale';
import { Button } from '@/components/ui/button';
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, Plus, Sparkles, Star, Trash2, UserPlus } from "lucide-react";
import { matchActorsToRole, type AiMatchResult } from "@/lib/ai-match.functions";
import { useCastingStore } from "@/features/casting/store";
import { TONE_CLASS, TONE_LABELS, newId, type PipelineStage } from "@/features/casting/pipeline";
import { STATUS_LABELS, type ActorProfile } from "@/features/casting/types";
import { ActorImage } from "./casting-dashboard";
import { Modal } from "./casting-modal";

const GENDER: Record<string, string> = { male: "Мужской", female: "Женский", other: "Другой" };

function StageEditor({ onDone }: { onDone: () => void }) {
  useLocale();
  const { stages, setStages } = useCastingStore();
  const [draft, setDraft] = useState<PipelineStage[]>(stages);
  const move = (i: number, d: number) => setDraft((s) => { const n = [...s]; const j = i + d; if (j < 0 || j >= n.length) return s; const a=n[i],b=n[j];if(!a||!b)return s;[n[i],n[j]]=[b,a]; return n; });
  return <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
    <p className="text-sm text-muted-foreground">{tr("Настройте этапы воронки. Кандидаты с удалённого этапа переедут на первый.")}</p>
    {draft.map((st, i) => <div key={st.id} className="flex items-center gap-2">
      <input className="field" value={st.label} maxLength={40} onChange={(e) => setDraft((s) => s.map((x) => x.id === st.id ? { ...x, label: e.target.value } : x))} />
      <select aria-label={tr("Цвет этапа")} className="field w-32" value={st.tone} onChange={(e) => setDraft((s) => s.map((x) => x.id === st.id ? { ...x, tone: e.target.value as PipelineStage["tone"] } : x))}>{Object.entries(TONE_LABELS).map(([v, l]) => <option key={v} value={v}>{tr(l)}</option>)}</select>
      <Button variant="ghost" aria-label={tr("Выше")} className="icon-button" onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
      <Button variant="ghost" aria-label={tr("Ниже")} className="icon-button" onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
      <Button variant="ghost" aria-label={tr("Удалить этап")} className="icon-button" disabled={draft.length <= 1} onClick={() => setDraft((s) => s.filter((x) => x.id !== st.id))}><Trash2 className="size-4" /></Button>
    </div>)}
    <div className="flex flex-wrap gap-2">
      <Button variant="ghost" className="secondary-button flex items-center gap-2" onClick={() => setDraft((s) => [...s, { id: newId("stage"), label: tr("Новый этап"), tone: "neutral" }])}><Plus className="size-4" />{tr("Добавить этап")}</Button>
      <Button variant="ghost" className="primary-button ml-auto" onClick={() => { setStages(draft.map((s) => ({ ...s, label: s.label.trim() || tr("Без названия") }))); onDone(); }}>{tr("Сохранить этапы")}</Button>
    </div>
  </div>;
}

export function PipelineModal({ onClose, onOpenActor, onAiMatch }: { onClose: () => void; onOpenActor: (a: ActorProfile) => void; onAiMatch: (roleId: string) => void }) {
  useLocale();
  const { roles, stages, assignments, actors, addRole, updateRole, removeRole, assign } = useCastingStore();
  const [roleId, setRoleId] = useState(roles[0]?.id ?? "");
  const [scriptOpen, setScriptOpen] = useState(false);
  const [editStages, setEditStages] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState("");
  const role = roles.find((r) => r.id === roleId);
  const map = role ? assignments[role.id] ?? {} : {};
  const unassigned = actors.filter((a) => !map[a.id]);

  if (scriptOpen) return <ScreenplayImportModal onClose={() => setScriptOpen(false)} onAdded={id => { setRoleId(id); setScriptOpen(false); }} />;
  return <Modal title={tr("Роли и этапы кастинга")} onClose={onClose} wide><div className="space-y-4 p-5">
    <div className="flex flex-wrap items-center gap-2">
      {roles.map((r) => <Button variant="ghost" key={r.id} onClick={() => setRoleId(r.id)} className={`chip ${r.id === roleId ? "chip-active" : ""}`}>{r.title} <span className="counter">{Object.keys(assignments[r.id] ?? {}).length}</span></Button>)}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!newTitle.trim()) return; setRoleId(addRole(newTitle.trim().slice(0, 80), "")); setNewTitle(""); }}>
        <input className="field h-9 w-44" placeholder={tr("Новая роль…")} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
        <Button variant="ghost" aria-label={tr("Добавить роль")} className="icon-button"><Plus className="size-4" /></Button>
      </form>
      <Button variant="outline" onClick={() => setScriptOpen(true)}><Sparkles className="size-4" />{scriptLabel("title")}</Button>
      <Button variant="ghost" className="secondary-button ml-auto" onClick={() => setEditStages((v) => !v)}>{editStages ? tr("Скрыть настройку") : tr("Настроить этапы")}</Button>
    </div>
    {editStages && <StageEditor onDone={() => setEditStages(false)} />}
    {!role ? <div className="grid min-h-48 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">{tr("Создайте первую роль, чтобы отслеживать кандидатов")}</div> : <>
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          <input className="field font-display" value={role.title} maxLength={80} onChange={(e) => updateRole(role.id, { title: e.target.value })} aria-label={tr("Название роли")} />
          {role.scriptScenes && <p className="text-xs text-muted-foreground">{scriptLabel("scenes")}: {new Set(role.scriptScenes.sceneNumbers).size} · {role.scriptScenes.label}</p>}
          <textarea className="field min-h-20" placeholder={tr("Описание роли: возраст, типаж, характер, навыки…")} maxLength={4000} value={role.description} onChange={(e) => updateRole(role.id, { description: e.target.value })} />
        </div>
        <div className="flex flex-col gap-2 md:w-48">
          <Button variant="ghost" className="primary-button flex items-center justify-center gap-2" onClick={() => onAiMatch(role.id)}><Sparkles className="size-4" />{tr("AI-подбор")}</Button>
          <select aria-label={tr("Добавить кандидата")} className="field" value={adding} onChange={(e) => { if (e.target.value) { const first=stages[0];if(first)assign(role.id, e.target.value, first.id); setAdding(""); } }}><option value="">{tr("+ Добавить кандидата")}</option>{unassigned.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}</select>
          <Button variant="ghost" className="secondary-button flex items-center justify-center gap-2 text-destructive" onClick={() => { if (confirm(`${tr("Удалить роль «")}${role.title}»?`)) { removeRole(role.id); setRoleId(roles.find((r) => r.id !== role.id)?.id ?? ""); } }}><Trash2 className="size-4" />{tr("Удалить роль")}</Button>
        </div>
      </div>
      <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2">
        {stages.map((st) => { const list = actors.filter((a) => map[a.id] === st.id); return <section key={st.id} className="w-60 shrink-0 rounded-xl border border-border bg-muted/20 p-2">
          <header className="mb-2 flex items-center justify-between px-1"><span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${TONE_CLASS[st.tone]}`}>{tr(st.label)}</span><span className="text-xs text-muted-foreground">{list.length}</span></header>
          <div className="space-y-2">{list.length === 0 && <p className="px-1 py-4 text-center text-xs text-muted-foreground">{tr("Пусто")}</p>}
            {list.map((a) => <div key={a.id} className="rounded-lg border border-border bg-card p-2">
              <Button variant="ghost" className="flex w-full items-center gap-2 text-left" onClick={() => onOpenActor(a)}><ActorImage actor={a} className="size-10 shrink-0 rounded-md" /><span className="min-w-0"><strong className="block truncate text-xs">{a.fullName}</strong><span className="text-[11px] text-muted-foreground">{formatAge(a.age)} · {a.location}</span></span></Button>
              <div className="mt-2 flex gap-1"><select aria-label={`${tr("Этап: ")}${a.fullName}`} className="field h-8 text-xs" value={st.id} onChange={(e) => assign(role.id, a.id, e.target.value)}>{stages.map((s) => <option key={s.id} value={s.id}>{tr(s.label)}</option>)}</select><Button variant="ghost" aria-label={tr("Убрать с роли")} title={tr("Убрать с роли")} className="icon-button size-8" onClick={() => assign(role.id, a.id, null)}><Trash2 className="size-3.5" /></Button></div>
            </div>)}
          </div>
        </section>; })}
      </div>
    </>}
  </div></Modal>;
}

export function CompareModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  useLocale();
  const { actors, roles, stages, assignments, updateActor, toggleSelected } = useCastingStore();
  const list = actors.filter((a) => ids.includes(a.id)).slice(0, 4);
  const pitching = useCastingStore(s=>s.pitchingMode);
  const cleanFields = new Map(list.map(a=>[a.id, Object.fromEntries(profileFields(a.customFields,pitching))]));
  const customKeys = [...new Set([...cleanFields.values()].flatMap(a=>Object.keys(a)))];
  const best = (vals: number[], v: number) => list.length > 1 && v === Math.max(...vals);
  const stageLabel = (a: ActorProfile) => roles.map((r) => { const s = assignments[r.id]?.[a.id]; const st = stages.find((x) => x.id === s); return st ? `${r.title}: ${st.label}` : null; }).filter(Boolean).join("\n") || "—";
  const rows: { label: string; render: (a: ActorProfile) => React.ReactNode }[] = [
    { label: tr("Возраст"), render: (a) => formatAge(a.age) },
    { label: tr("Рост"), render: (a) => <span className={best(list.map((x) => x.height), a.height) ? "font-semibold text-primary" : ""}>{a.height} {tr("см")}</span> },
    { label: tr("Пол"), render: (a) => tr(GENDER[a.gender] ?? "Другой") },
    { label: tr("Город"), render: (a) => a.location },
    { label: tr("Рейтинг"), render: (a) => <span className={`flex items-center gap-1 text-rating ${best(list.map((x) => x.rating), a.rating) ? "font-semibold" : ""}`}><Star className="size-3.5 fill-current" />{a.rating.toFixed(1)}</span> },
    { label: tr("Статус"), render: (a) => tr(STATUS_LABELS[a.status]) },
    { label: tr("Этапы по ролям"), render: (a) => <span className="whitespace-pre-line text-xs">{stageLabel(a)}</span> },
    { label: tr("Видеовизитка"), render: (a) => a.videoShowreelUrl ? <a className="text-primary" href={a.videoShowreelUrl} target="_blank" rel="noreferrer">{tr("Смотреть")}</a> : "—" },
    { label: tr("Опыт"), render: (a) => <span className="text-xs">{a.experienceText || "—"}</span> },
    ...customKeys.map((k) => ({ label: k, render: (a: ActorProfile) => cleanFields.get(a.id)?.[k] || "—" })),
    { label: tr("Заметки"), render: (a) => <textarea className="field min-h-24 text-xs" value={a.directorNotes} maxLength={3000} onChange={(e) => updateActor(a.id, { directorNotes: e.target.value })} aria-label={`${tr("Заметки: ")}${a.fullName}`} /> },
  ];
  return <Modal title={`${tr("Сравнение кандидатов (")}${list.length})`} onClose={onClose} wide>
    {list.length < 2 ? <p className="p-8 text-center text-sm text-muted-foreground">{tr("Выберите от 2 до 4 актёров для сравнения.")}</p> :
    <div className="overflow-x-auto p-5"><table className="w-full min-w-[640px] table-fixed text-left text-sm">
      <thead><tr><th className="w-36" />{list.map((a) => <th key={a.id} className="p-2 align-top"><ActorImage actor={a} className="aspect-[4/5] rounded-lg" /><strong className="mt-2 block font-display text-sm">{a.fullName}</strong><Button variant="ghost" className="mt-1 text-xs text-muted-foreground hover:text-destructive" onClick={() => toggleSelected(a.id)}>{tr("Убрать из сравнения")}</Button></th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.label} className="border-t border-border"><th className="p-2 align-top text-xs font-medium text-muted-foreground">{tr(r.label)}</th>{list.map((a) => <td key={a.id} className="p-2 align-top">{r.render(a)}</td>)}</tr>)}</tbody>
    </table>{ids.length > 4 && <p className="mt-3 text-xs text-muted-foreground">{tr("Показаны первые 4 из")}{ids.length} {tr("выбранных.")}</p>}</div>}
  </Modal>;
}

export function AiMatchModal({ initialRoleId, onClose, onOpenActor }: { initialRoleId?: string; onClose: () => void; onOpenActor: (a: ActorProfile) => void }) {
  useLocale();
  const { actors, roles, stages, assignments, assign } = useCastingStore();
  const runMatch = useServerFn(matchActorsToRole);
  const [roleId, setRoleId] = useState(initialRoleId ?? "");
  const [text, setText] = useState(roles.find((r) => r.id === initialRoleId)?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AiMatchResult | null>(null);

  const run = async () => {
    setBusy(true); setResult(null);
    try {
      const payload = actors.slice(0, 150).map((a) => ({ id: a.id, fullName: a.fullName, gender: a.gender, age: a.age, height: a.height, location: a.location, experience: (a.experienceText ?? "").slice(0, 2000), notes: a.directorNotes.slice(0, 2000), rating: a.rating, extra: Object.entries(a.customFields).map(([k, v]) => `${k}: ${v}`).join("; ").slice(0, 2000) }));
      setResult(await runMatch({ data: { roleDescription: text, actors: payload, language: useLocale.getState().lang } }));
    } catch { setResult({ matches: [], summary: "", error: tr("Не удалось выполнить подбор. Проверьте описание и попробуйте снова.") }); }
    finally { setBusy(false); }
  };

  return <Modal title={tr("AI-подбор актёров на роль")} onClose={onClose} wide><div className="grid lg:grid-cols-[380px_1fr]">
    <div className="space-y-4 border-b border-border p-5 lg:border-b-0 lg:border-r">
      <label><span className="field-label">{tr("Роль (необязательно)")}</span><select className="field" value={roleId} onChange={(e) => { setRoleId(e.target.value); const r = roles.find((x) => x.id === e.target.value); if (r?.description) setText(r.description); }}><option value="">{tr("Без привязки к роли")}</option>{roles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
      <label><span className="field-label">{tr("Описание роли")}</span><textarea className="field min-h-48" maxLength={4000} placeholder={tr("Например: мужчина 30–40 лет, спортивный, уставший взгляд, бывший военный, нужен опыт трюков…")} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <Button variant="ghost" disabled={busy || text.trim().length < 10} className="primary-button flex w-full items-center justify-center gap-2" onClick={run}><Sparkles className="size-4" />{busy ? tr("Анализирую профили…") : `${tr("Подобрать среди ")}${actors.length}`}</Button>
      <p className="text-xs text-muted-foreground">{tr("Модель анализирует только данные профилей: параметры, опыт, навыки и ваши заметки.")}</p>
    </div>
    <div className="bg-workspace p-5">
      {busy && <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted/40" />)}</div>}
      {!busy && !result && <div className="grid min-h-80 place-items-center text-center text-sm text-muted-foreground">{tr("Опишите роль — здесь появятся подходящие кандидаты")}<br />{tr("с объяснением совпадений")}</div>}
      {result?.error && <p role="alert" className="rounded-lg bg-destructive/15 p-3 text-sm text-destructive">{tr(result.error)}</p>}
      {result && !result.error && <div className="space-y-3">
        {result.summary && <p className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm">{result.summary}</p>}
        {result.matches.length === 0 && <p className="text-sm text-muted-foreground">{tr("Подходящих кандидатов не найдено.")}</p>}
        {result.matches.map((m) => { const a = actors.find((x) => x.id === m.actorId); if (!a) return null; const current = roleId ? assignments[roleId]?.[a.id] : undefined; return <article key={m.actorId} className="flex gap-3 rounded-xl border border-border bg-card p-3">
          <Button variant="ghost" onClick={() => onOpenActor(a)}><ActorImage actor={a} className="aspect-[4/5] w-20 shrink-0 rounded-lg" /></Button>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2"><div><strong className="font-display text-sm">{a.fullName}</strong><p className="text-xs text-muted-foreground">{formatAge(a.age)} · {a.height} {tr("см ·")}{a.location}</p></div><span className="rounded-lg border border-primary/40 bg-primary/15 px-2 py-1 font-display text-sm font-semibold text-primary">{m.score}%</span></div>
            <ul className="mt-2 space-y-1 text-xs">{m.reasons.map((r, i) => <li key={i} className="text-success">✓ <span className="text-foreground">{r}</span></li>)}{m.concerns.map((c, i) => <li key={`c${i}`} className="text-warning">! <span className="text-muted-foreground">{c}</span></li>)}</ul>
            {roleId && <Button variant="ghost" disabled={Boolean(current)} className="secondary-button mt-2 flex items-center gap-2 text-xs" onClick={() => { const first=stages[0];if(first)assign(roleId,a.id,first.id); }}><UserPlus className="size-3.5" />{current ? `${tr("Уже на роли: ")}${stages.find((s) => s.id === current)?.label ?? ""}` : tr("Добавить на роль")}</Button>}
          </div>
        </article>; })}
      </div>}
    </div>
  </div></Modal>;
}
