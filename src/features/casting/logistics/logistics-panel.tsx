import { t as tr, useLocale } from '@/features/localization/locale';
import { useState } from "react";
import { Wallet } from "lucide-react";
import { NumericInput } from "@/components/numeric-input";
import { useCastingStore } from "../store";
import { formatKzt } from "../matching";
import { TAX_LABELS, type ActorProfile, type Financials, type Logistics, type TaxStatus, type Wardrobe } from "../types";

const defWardrobe: Wardrobe = { hairModificationAllowed: false };
const defFin: Financials = { dayRate: 0, overtimeHourlyRate: 0, taxStatus: "self_employed", buyoutRights: "" };
const defLog: Logistics = { cityOfOrigin: "", readyForExpeditions: false, unavailabilityDates: [] };

/** Editable wardrobe / finance / logistics fields. `paper` restyles for the book dossier. */
export function LogisticsPanel({ actor, paper = false }: { actor: ActorProfile; paper?: boolean }) {
  useLocale();
  const updateActor = useCastingStore((s) => s.updateActor);
  const pitching = useCastingStore((s) => s.pitchingMode);
  const w = { ...defWardrobe, ...actor.wardrobe }; const f = { ...defFin, ...actor.financials }; const l = { ...defLog, ...actor.logistics };
  const [dates, setDates] = useState(l.unavailabilityDates.join(", "));
  const field = paper ? "w-full rounded border border-paper-ink/30 bg-transparent px-2 py-1 text-xs text-paper-ink outline-none" : "field";
  const label = paper ? "font-typewriter text-[11px] opacity-60" : "field-label";
  const setW = (p: Partial<Wardrobe>) => updateActor(actor.id, { wardrobe: { ...w, ...p } });
  const setF = (p: Partial<Financials>) => updateActor(actor.id, { financials: { ...f, ...p } });
  const setL = (p: Partial<Logistics>) => updateActor(actor.id, { logistics: { ...l, ...p } });
  const text = (k: keyof Omit<Wardrobe, "hairModificationAllowed">, title: string) => <label key={k}><span className={label}>{tr(title)}</span><input className={field} value={w[k] ?? ""} maxLength={100} onChange={(e) => setW({ [k]: e.target.value })} /></label>;
  const heading = paper ? "font-typewriter text-xs uppercase tracking-wider" : "font-display text-sm font-medium";

  return (
    <div className="space-y-4">
      <section><h4 className={heading}>{tr("Гардероб")}</h4><div className="mt-2 grid grid-cols-2 gap-2">
        <label><span className={label}>{tr("Вес, кг")}</span><NumericInput max={250} className={field} value={actor.weight} onChange={weight=>{if(weight>0)updateActor(actor.id,{weight});}} /></label>
        {text("shoeSize", tr("Размер обуви"))}{text("clothingSize", tr("Размер одежды"))}{text("headSize", tr("Размер головы"))}{text("bustWaistHips", tr("Объёмы (ОГ-ОТ-ОБ)"))}
        <div className="col-span-2">{text("tattoosOrScars", tr("Тату / шрамы"))}</div>
        <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={w.hairModificationAllowed} onChange={(e) => setW({ hairModificationAllowed: e.target.checked })} />{tr("Можно менять причёску / цвет волос")}</label>
      </div></section>
      {!pitching && <section><h4 className={heading}>{tr("Финансы")}</h4><div className="mt-2 grid grid-cols-2 gap-2">
        <label><span className={label}>{tr("Ставка за смену 12 ч, ₸")}</span><NumericInput className={field} value={f.dayRate || undefined} onChange={(dayRate) => setF({ dayRate })} /></label>
        <label><span className={label}>{tr("Переработка, ₸/час")}</span><NumericInput className={field} value={f.overtimeHourlyRate || undefined} onChange={(overtimeHourlyRate) => setF({ overtimeHourlyRate })} /></label>
        <label><span className={label}>{tr("Налоговый статус")}</span><select className={field} value={f.taxStatus} onChange={(e) => setF({ taxStatus: e.target.value as TaxStatus })}>{(Object.keys(TAX_LABELS) as TaxStatus[]).map((t) => <option key={t} value={t}>{tr(TAX_LABELS[t])}</option>)}</select></label>
        <label><span className={label}>{tr("Права выкупа")}</span><input className={field} maxLength={200} placeholder={tr("Казахстан / Интернет / 1 год")} value={f.buyoutRights} onChange={(e) => setF({ buyoutRights: e.target.value })} /></label>
      </div></section>}
      <section><h4 className={heading}>{tr("Логистика")}</h4><div className="mt-2 grid grid-cols-2 gap-2">
        <label><span className={label}>{tr("Город отправления")}</span><input className={field} maxLength={100} value={l.cityOfOrigin} onChange={(e) => setL({ cityOfOrigin: e.target.value })} /></label>
        <label><span className={label}>{tr("Паспорт действителен до")}</span><input type="date" className={field} value={l.passportValidUntil ?? ""} onChange={(e) => setL(e.target.value ? { passportValidUntil: e.target.value } : {})} /></label>
        <label className="col-span-2"><span className={label}>{tr("Даты недоступности (через запятую, ГГГГ-ММ-ДД)")}</span><input className={field} value={dates} onChange={(e) => setDates(e.target.value)} onBlur={() => setL({ unavailabilityDates: dates.split(/[,;\s]+/).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) })} /></label>
        <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={l.readyForExpeditions} onChange={(e) => setL({ readyForExpeditions: e.target.checked })} />{tr("Готов(а) к экспедициям")}</label>
      </div></section>
    </div>
  );
}

/** Total shortlist cost = Σ(dayRate × shifts + overtime hours × hourly rate). */
export function BudgetWidget() {
  useLocale();
  const actors = useCastingStore((s) => s.actors); const shifts = useCastingStore((s) => s.budgetShifts); const ot = useCastingStore((s) => s.budgetOvertime);
  const setShifts = useCastingStore((s) => s.setBudgetShifts); const setOt = useCastingStore((s) => s.setBudgetOvertime);
  const list = actors.filter((a) => a.status === "shortlist");
  const rows = list.map((a) => ({ a, cost: (a.financials?.dayRate ?? 0) * shifts + (a.financials?.overtimeHourlyRate ?? 0) * ot }));
  const total = rows.reduce((s, r) => s + r.cost, 0);
  return (
    <section className="mb-5 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-3"><Wallet className="size-4 text-rating" /><h2 className="font-display text-sm font-medium">{tr("Бюджет шорт-листа")}</h2>
        <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">{tr("Смен")}<NumericInput className="field h-8 w-20" value={shifts} onChange={setShifts} /></label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{tr("Часов переработки на актёра")}<NumericInput className="field h-8 w-20" value={ot} onChange={setOt} /></label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">{rows.map(({ a, cost }) => <span key={a.id} className="chip">{a.fullName}: {a.financials?.dayRate ? formatKzt(cost) : tr("ставка не указана")}</span>)}{!rows.length && <span className="text-muted-foreground">{tr("Шорт-лист пуст.")}</span>}</div>
      <p className="mt-3 font-display text-xl text-rating">{formatKzt(total)}</p>
    </section>
  );
}
