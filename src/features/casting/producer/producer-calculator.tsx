import { useState } from "react";
import { AlertTriangle, Calculator, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useCastingStore } from "../store";
import { formatKzt } from "../matching";
import { ProducerNumberField as Num } from "./number-field";
import { useCalc } from "./calculator-store";
import { calculateBudget } from "./calculations";
import { ActorBudgetRow } from "./actor-budget-row";
import { BudgetSaveStatus } from "./budget-save-status";
import { useBudgetCloud } from "./budget-context";
export { actorCost } from "./calculations";
import { BudgetAnalytics } from "./budget-analytics";
const hasCost = (row: ReturnType<typeof calculateBudget>["rows"][number]) => row.plan.costMode === "fixed" ? row.plan.manualFee > 0 : row.plan.costMode === "rate" ? row.plan.manualRate > 0 : !!row.a.financials?.dayRate;

export function ProducerBudgetSummary() {
  const actors = useCastingStore(s => s.actors);
  const settings = useCalc(s => s.settings); const plans = useCalc(s => s.plans);
  const restoredActors = useCalc(c => c.budgetActors);
  const budget = calculateBudget(restoredActors ?? actors, plans, settings);
  const missing = budget.rows.filter(row => !hasCost(row)).length;
  return <section className="balance-card mb-5 p-5"><h2 className="text-sm">Бюджет актёрского департамента</h2><p className="mt-2 break-words text-2xl font-bold tabular-nums">{formatKzt(budget.grand)}</p><p className="mt-2 text-xs opacity-80">Шорт-лист и пробы · {budget.rows.length} актёров{missing > 0 && ` · без ставки: ${missing}`}</p></section>;
}

export function ProducerCalculator() {
  const actors = useCastingStore(s => s.actors); const sourceName = useCastingStore(s => s.sourceName);
  const { settings: s, plans, setSettings } = useCalc();
  const [tab, setTab] = useState<"lp" | "ep" | "bi">("lp");
  const [search, setSearch] = useState("");
  const restoredActors = useCalc(c => c.budgetActors); const restoredSource = useCalc(c => c.budgetSource);
  const cloud = useBudgetCloud();
  const locked = cloud.status === "loading" || cloud.status === "error" || cloud.status === "conflict";
  const budget = calculateBudget(restoredActors ?? actors, plans, s);
  const rows = budget.rows.filter(row => row.a.fullName.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const missing = budget.rows.filter(row => !hasCost(row)).length;
  const balance = s.productionBudget - budget.grand;
  const categories: [string, number][] = [
    ["Гонорары до удержаний", budget.fees], ["Налоги и отчисления сверху", budget.taxes], ["Агентские комиссии", budget.agency],
    ["Экспедиции и логистика", budget.logistics], ["Питание", budget.catering], ["Грим и костюм", budget.wardrobe], ["Выкуп прав", budget.buyout],
  ];
  return <div className="space-y-6 p-4 sm:p-5">
    <section className="border-b border-border pb-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted-foreground">Актёрский департамент · с резервом {s.contingencyPct}%</p><p aria-label="Итого смета" className="mt-2 break-words text-3xl font-bold tabular-nums">{formatKzt(budget.grand)}</p></div><BudgetSaveStatus /></div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span>{budget.rows.length} актёров</span><span>{budget.totalShifts} смен</span><span>Средняя смена: {formatKzt(budget.totalShifts ? budget.grand / budget.totalShifts : 0)}</span></div>
      {s.productionBudget > 0 && <p className={`mt-3 text-sm ${balance < 0 ? "text-destructive" : "text-success"}`}>{balance < 0 ? "Превышение бюджета проекта" : "Остаток бюджета проекта"}: {formatKzt(Math.abs(balance))} · доля актёров {((budget.grand / s.productionBudget) * 100).toFixed(1)}%</p>}
    </section>
    <div role="tablist" aria-label="Режим калькулятора" className="pill-tabs"><Button role="tab" aria-selected={tab === "lp"} aria-controls="producer-panel" variant="ghost" className={`pill-tab whitespace-normal ${tab === "lp" ? "pill-tab-active" : ""}`} onClick={() => setTab("lp")}>Линейный · Смета</Button><Button role="tab" aria-selected={tab === "ep"} aria-controls="producer-panel" variant="ghost" className={`pill-tab whitespace-normal ${tab === "ep" ? "pill-tab-active" : ""}`} onClick={() => setTab("ep")}>Исполнительный · Бюджет</Button><Button role="tab" aria-selected={tab === "bi"} aria-controls="producer-panel" variant="ghost" className={`pill-tab whitespace-normal ${tab === "bi" ? "pill-tab-active" : ""}`} onClick={() => setTab("bi")}>Аналитика</Button></div>
    {missing > 0 && <div role="status" className="flex items-start gap-2 border-l-2 border-warning bg-warning/10 p-3 text-sm"><AlertTriangle className="size-4 shrink-0 text-warning" /><span>Без ставки: {missing}. Итог предварительный.</span></div>}
    <fieldset disabled={locked} id="producer-panel" role="tabpanel" aria-label={tab === "lp" ? "Смета актёров" : tab === "bi" ? "Аналитика бюджета" : "Сводный бюджет"} className="min-w-0 space-y-6 disabled:opacity-60">
      {tab === "bi" ? <BudgetAnalytics budget={budget} productionBudget={s.productionBudget} contingencyPct={s.contingencyPct} /> : tab === "lp" ? <>
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-semibold">Актёры в расчёте</h3><p className="mt-1 break-words text-xs text-muted-foreground">{restoredSource ?? sourceName} · шорт-лист и пробы</p></div>{budget.rows.length > 3 && <input aria-label="Поиск актёра в смете" className="field w-full rounded-lg sm:w-64" placeholder="Имя актёра" value={search} onChange={e => setSearch(e.target.value)} />}</div>
        {!budget.rows.length ? <div className="py-8 text-center"><Users className="mx-auto size-6 text-muted-foreground" /><h3 className="mt-3 text-sm font-medium">В расчёте пока нет актёров</h3><p className="mt-2 text-xs text-muted-foreground">Шорт-лист и пробы пусты.</p></div> : <div className="space-y-3">{rows.map(row => <ActorBudgetRow key={row.a.id} row={row} />)}{!rows.length && <p className="text-sm text-muted-foreground">Актёр не найден.</p>}</div>}
        <details className="border-t border-border pt-4"><summary className="cursor-pointer text-sm font-semibold">Нормативы площадки и поездок</summary><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Num label="Коэф. ночной смены" value={s.nightCoef} onChange={nightCoef => setSettings({ nightCoef })} />
          <Num label="Доля ставки за репетицию" value={s.prepRatio} onChange={prepRatio => setSettings({ prepRatio })} />
          <Num label="Питание, ₸/смена" value={s.catering} onChange={catering => setSettings({ catering })} />
          <Num label="Суточные, ₸/день" value={s.perDiem} onChange={perDiem => setSettings({ perDiem })} />
          <Num label="Проживание, ₸/сутки" value={s.hotel} onChange={hotel => setSettings({ hotel })} />
          <Num label="Билеты/трансфер на актёра, ₸" value={s.travel} onChange={travel => setSettings({ travel })} />
          <Num label="Грим/костюм на актёра, ₸" value={s.wardrobe} onChange={wardrobe => setSettings({ wardrobe })} />
        </div></details>
      </> : <>
        <section><h3 className="mb-3 text-sm font-semibold">Структура расходов</h3><dl className="divide-y divide-border">{categories.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-3 text-sm"><dt className="text-muted-foreground">{label}</dt><dd className="break-words text-right font-medium tabular-nums">{formatKzt(value)}</dd></div>)}<div className="grid grid-cols-2 gap-3 py-3 text-sm"><dt>Подытог</dt><dd className="break-words text-right font-semibold tabular-nums">{formatKzt(budget.subtotal)}</dd></div><div className="grid grid-cols-2 gap-3 py-3 text-sm"><dt className="text-muted-foreground">Резерв {s.contingencyPct}%</dt><dd className="break-words text-right tabular-nums">{formatKzt(budget.contingency)}</dd></div></dl></section>
        <section className="border-t border-border pt-4"><h3 className="mb-3 text-sm font-semibold">Параметры бюджета</h3><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Num label="Бюджет проекта, ₸" value={s.productionBudget} onChange={productionBudget => setSettings({ productionBudget })} />
          <Num label="Выкуп прав, ₸" value={s.buyout} onChange={buyout => setSettings({ buyout })} />
          <Num label="Агентство, %" value={s.agencyPct} onChange={agencyPct => setSettings({ agencyPct })} />
          <Num label="Резерв, %" value={s.contingencyPct} onChange={contingencyPct => setSettings({ contingencyPct })} />
        </div></section>
        <details className="border-t border-border pt-4"><summary className="cursor-pointer text-sm font-semibold">Налоги Казахстана · ориентировочные ставки</summary><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Num label="ИП упрощёнка, %" value={s.taxRates.individual_entrepreneur} onChange={n => setSettings({ taxRates: { ...s.taxRates, individual_entrepreneur: n } })} />
          <Num label="Самозанятый, %" value={s.taxRates.self_employed} onChange={n => setSettings({ taxRates: { ...s.taxRates, self_employed: n } })} />
          <Num label="ГПХ удержания, %" max={99} value={s.taxRates.gph} onChange={n => setSettings({ taxRates: { ...s.taxRates, gph: n } })} />
          <Num label="ГПХ соцотчисления сверху, %" value={s.gphEmployerPct} onChange={gphEmployerPct => setSettings({ gphEmployerPct })} />
          <Num label="НДС ТОО, %" value={s.taxRates.llc} onChange={n => setSettings({ taxRates: { ...s.taxRates, llc: n } })} />
        </div><label className="mt-4 flex items-start gap-3 text-sm"><Switch checked={s.gphNet} onCheckedChange={gphNet => setSettings({ gphNet })} /><span>Ставки ГПХ «на руки»</span></label><p className="mt-3 text-xs leading-relaxed text-muted-foreground">ИП и самозанятые: налог внутри гонорара. ТОО: НДС сверху. ГПХ: удержания входят в начисленный гонорар, соцотчисления добавляются сверху. Агентская комиссия — от договорной ставки. Ставки и применимость НДС сверьте с бухгалтером.</p></details>
      </>}
    </fieldset>
  </div>;
}
export const CalculatorIcon = Calculator;
