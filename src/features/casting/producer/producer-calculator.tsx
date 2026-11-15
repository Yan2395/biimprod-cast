import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Calculator } from "lucide-react";
import { useCastingStore } from "../store";
import { formatKzt } from "../matching";
import { TAX_LABELS, type ActorProfile, type TaxStatus } from "../types";

/** Per-actor shooting plan. */
interface ActorPlan { shifts: number; nightShifts: number; overtimeHours: number; prepDays: number; expeditionDays: number }
interface CalcSettings {
  nightCoef: number; prepRatio: number; perDiem: number; hotel: number; travel: number; catering: number;
  wardrobe: number; agencyPct: number; buyout: number; contingencyPct: number; productionBudget: number;
  gphNet: boolean; taxRates: Record<TaxStatus, number>; gphEmployerPct: number;
}
interface CalcState { settings: CalcSettings; plans: Record<string, ActorPlan>; setSettings: (p: Partial<CalcSettings>) => void; setPlan: (id: string, p: Partial<ActorPlan>) => void }

const defaultPlan: ActorPlan = { shifts: 10, nightShifts: 0, overtimeHours: 0, prepDays: 1, expeditionDays: 0 };
const defaults: CalcSettings = {
  nightCoef: 1.5, prepRatio: 0.5, perDiem: 15000, hotel: 30000, travel: 60000, catering: 7000, wardrobe: 100000,
  agencyPct: 10, buyout: 0, contingencyPct: 7, productionBudget: 0, gphNet: false, gphEmployerPct: 5,
  // Approximate KZ rates (editable): ИП упрощёнка, самозанятый, ГПХ удержания (ИПН+ОПВ+ВОСМС), НДС ТОО.
  taxRates: { individual_entrepreneur: 4, self_employed: 4, gph: 22, llc: 16 },
};

const useCalc = create<CalcState>()(persist((set) => ({
  settings: defaults, plans: {},
  setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
  setPlan: (id, p) => set((s) => ({ plans: { ...s.plans, [id]: { ...defaultPlan, ...s.plans[id], ...p } } })),
}), { name: "casting-producer-calc-v1", merge: (persisted, current) => { const p = persisted as Partial<CalcState>; return { ...current, ...p, settings: { ...defaults, ...p.settings, taxRates: { ...defaults.taxRates, ...p.settings?.taxRates } } }; } }));

/** Cost of one actor in KZT: fee (gross), taxes in budget, logistics. */
export function actorCost(a: ActorProfile, plan: ActorPlan, s: CalcSettings) {
  const rate = a.financials?.dayRate ?? 0; const ot = a.financials?.overtimeHourlyRate ?? 0; const tax = a.financials?.taxStatus ?? "self_employed";
  const fee = rate * plan.shifts + rate * s.nightCoef * plan.nightShifts + rate * s.prepRatio * plan.prepDays + ot * plan.overtimeHours;
  const r = s.taxRates[tax] / 100;
  // ГПХ: withholdings from gross + employer social contribution; ТОО: VAT on top; ИП/самозанятый pay their own tax (inside fee).
  let gross = fee; let taxes = 0;
  if (tax === "gph") { gross = s.gphNet ? fee / (1 - r) : fee; taxes = gross * (s.gphEmployerPct / 100) + (s.gphNet ? gross - fee : 0); }
  if (tax === "llc") taxes = fee * r;
  const days = plan.expeditionDays;
  const logistics = days > 0 ? days * (s.perDiem + s.hotel) + s.travel : 0;
  const catering = (plan.shifts + plan.nightShifts) * s.catering;
  const agency = fee * (s.agencyPct / 100);
  return { fee, gross, taxes, logistics, catering, agency, total: (tax === "gph" ? gross - (s.gphNet ? gross - fee : 0) : fee) + taxes + logistics + catering + agency };
}

const Num = ({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (n: number) => void; step?: number }) => (
  <label className="min-w-0"><span className="field-label">{label}</span><input type="number" min={0} step={step} className="field" value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} /></label>
);

export function ProducerBudgetSummary() {
  const actors=useCastingStore(s=>s.actors); const {settings:s,plans}=useCalc();
  const list=actors.filter(a=>a.status==="shortlist"||a.status==="audition");
  const subtotal=list.reduce((sum,a)=>sum+actorCost(a,{...defaultPlan,...plans[a.id]},s).total+s.wardrobe,0)+s.buyout;
  return <section className="balance-card mb-5 p-5"><h2 className="text-sm">Бюджет актёрского департамента</h2><p className="mt-2 text-2xl font-bold">{formatKzt(subtotal*(1+s.contingencyPct/100))}</p><p className="mt-2 text-xs opacity-80">Шорт-лист и пробы · {list.length} актёров</p></section>;
}

export function ProducerCalculator() {
  const actors = useCastingStore((s) => s.actors);
  const { settings: s, plans, setSettings, setPlan } = useCalc();
  const [tab, setTab] = useState<"lp" | "ep">("lp");
  const list = actors.filter((a) => a.status === "shortlist" || a.status === "audition");
  const rows = list.map((a) => { const plan = { ...defaultPlan, ...plans[a.id] }; return { a, plan, c: actorCost(a, plan, s) }; });
  const sum = (k: keyof ReturnType<typeof actorCost>) => rows.reduce((t, r) => t + r.c[k], 0);
  const fees = sum("fee"); const taxes = sum("taxes"); const logistics = sum("logistics"); const catering = sum("catering"); const agency = sum("agency");
  const subtotal = sum("total") + s.wardrobe * rows.length + s.buyout;
  const contingency = subtotal * (s.contingencyPct / 100); const grand = subtotal + contingency;
  const totalShifts = rows.reduce((t, r) => t + r.plan.shifts + r.plan.nightShifts, 0);

  return (
    <div className="space-y-5 p-5">
      <div className="balance-card p-5"><span className="text-xs opacity-80">Итого актёрский департамент</span><p className="mt-1 font-display text-3xl font-bold">{formatKzt(grand)}</p><p className="mt-2 text-xs opacity-80">Актёров: {rows.length} · смен: {totalShifts}</p></div>
      <div className="pill-tabs"><Button variant="ghost" className={`pill-tab ${tab === "lp" ? "pill-tab-active" : ""}`} onClick={() => setTab("lp")}>ЛП · Смета</Button><Button variant="ghost" className={`pill-tab ${tab === "ep" ? "pill-tab-active" : ""}`} onClick={() => setTab("ep")}>ИП · Сводный бюджет</Button></div>
      {tab === "lp" ? <>
        <p className="text-xs text-muted-foreground">В расчёт попадают актёры в шорт-листе и на пробах. Ставки берутся из вкладки «Логистика и финансы» в карточке актёра. Все суммы — в тенге (₸).</p>
        {!rows.length && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Добавьте актёров в шорт-лист, чтобы рассчитать смету.</p>}
        <div className="space-y-3">{rows.map(({ a, plan, c }) => (
          <div key={a.id} className="bank-card p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><strong className="font-display text-sm">{a.fullName}</strong><span className="text-xs text-muted-foreground">{formatKzt(a.financials?.dayRate ?? 0)} / смена · {TAX_LABELS[a.financials?.taxStatus ?? "self_employed"]}</span></div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <Num label="Смены (12 ч)" value={plan.shifts} onChange={(n) => setPlan(a.id, { shifts: n })} />
              <Num label="Ночные смены" value={plan.nightShifts} onChange={(n) => setPlan(a.id, { nightShifts: n })} />
              <Num label="Переработка, ч" value={plan.overtimeHours} onChange={(n) => setPlan(a.id, { overtimeHours: n })} />
              <Num label="Репетиции/примерки" value={plan.prepDays} onChange={(n) => setPlan(a.id, { prepDays: n })} />
              <Num label="Дней экспедиции" value={plan.expeditionDays} onChange={(n) => setPlan(a.id, { expeditionDays: n })} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs"><span className="chip">Гонорар {formatKzt(c.fee)}</span>{c.taxes > 0 && <span className="chip">Налоги {formatKzt(c.taxes)}</span>}{c.logistics > 0 && <span className="chip">Экспедиция {formatKzt(c.logistics)}</span>}<span className="chip">Питание {formatKzt(c.catering)}</span>{c.agency > 0 && <span className="chip">Агентство {formatKzt(c.agency)}</span>}<span className="chip chip-active">Итого {formatKzt(c.total)}</span></div>
          </div>))}</div>
        <section className="bank-card p-3"><h3 className="mb-2 font-display text-sm">Нормативы площадки</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Num label="Коэф. ночной смены" step={0.1} value={s.nightCoef} onChange={(n) => setSettings({ nightCoef: n })} />
          <Num label="Доля ставки за репетицию" step={0.1} value={s.prepRatio} onChange={(n) => setSettings({ prepRatio: n })} />
          <Num label="Суточные, ₸/день" value={s.perDiem} onChange={(n) => setSettings({ perDiem: n })} />
          <Num label="Проживание, ₸/сутки" value={s.hotel} onChange={(n) => setSettings({ hotel: n })} />
          <Num label="Билеты/трансфер, ₸" value={s.travel} onChange={(n) => setSettings({ travel: n })} />
          <Num label="Питание, ₸/смена" value={s.catering} onChange={(n) => setSettings({ catering: n })} />
          <Num label="Грим/костюм на актёра, ₸" value={s.wardrobe} onChange={(n) => setSettings({ wardrobe: n })} />
        </div></section>
      </> : <>
        <div className="grid gap-2 sm:grid-cols-2">{([
          ["Гонорары актёров (ФОТ)", fees], ["Налоги и отчисления РК", taxes], ["Агентские комиссии", agency], ["Экспедиции и логистика", logistics],
          ["Питание на площадке", catering], ["Грим и костюм", s.wardrobe * rows.length], ["Выкуп прав (байауты)", s.buyout], [`Резерв ${s.contingencyPct}%`, contingency],
        ] as [string, number][]).map(([l, v]) => <div key={l} className="flex justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm"><span className="text-muted-foreground">{l}</span><strong>{formatKzt(v)}</strong></div>)}</div>
        <div className="bank-card p-4"><span className="text-xs text-muted-foreground">Итого актёрский департамент</span><p className="font-display text-2xl text-primary">{formatKzt(grand)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Актёров: {rows.length} · смен: {totalShifts} · средняя стоимость смены: {formatKzt(totalShifts ? grand / totalShifts : 0)}{s.productionBudget > 0 && ` · доля в бюджете проекта: ${((grand / s.productionBudget) * 100).toFixed(1)}%`}</p></div>
        <section className="bank-card p-3"><h3 className="mb-2 font-display text-sm">Параметры бюджета</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Num label="Бюджет проекта, ₸" value={s.productionBudget} onChange={(n) => setSettings({ productionBudget: n })} />
          <Num label="Выкуп прав, ₸" value={s.buyout} onChange={(n) => setSettings({ buyout: n })} />
          <Num label="Агентство, %" value={s.agencyPct} onChange={(n) => setSettings({ agencyPct: n })} />
          <Num label="Резерв, %" value={s.contingencyPct} onChange={(n) => setSettings({ contingencyPct: n })} />
        </div></section>
        <section className="bank-card p-3"><h3 className="mb-2 font-display text-sm">Налоги Казахстана (ставки можно изменить)</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Num label="ИП упрощёнка, %" value={s.taxRates.individual_entrepreneur} onChange={(n) => setSettings({ taxRates: { ...s.taxRates, individual_entrepreneur: n } })} />
          <Num label="Самозанятый, %" value={s.taxRates.self_employed} onChange={(n) => setSettings({ taxRates: { ...s.taxRates, self_employed: n } })} />
          <Num label="ГПХ удержания, %" value={s.taxRates.gph} onChange={(n) => setSettings({ taxRates: { ...s.taxRates, gph: Math.min(99,n) } })} />
          <Num label="ГПХ соцотчисления, %" value={s.gphEmployerPct} onChange={(n) => setSettings({ gphEmployerPct: n })} />
          <Num label="НДС ТОО, %" value={s.taxRates.llc} onChange={(n) => setSettings({ taxRates: { ...s.taxRates, llc: n } })} />
        </div>
          <label className="mt-3 flex items-center gap-2 text-sm"><Switch checked={s.gphNet} onCheckedChange={(gphNet) => setSettings({ gphNet })} />Ставки ГПХ указаны «на руки» — добавить удержания сверху</label>
          <p className="mt-2 text-xs text-muted-foreground">ИП и самозанятые платят налог сами — он уже внутри ставки. Для ТОО НДС добавляется сверху. Ставки ориентировочные — сверьте с бухгалтером.</p></section>
      </>}
    </div>
  );
}

export const CalculatorIcon = Calculator;
