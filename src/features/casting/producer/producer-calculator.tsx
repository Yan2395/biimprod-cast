import { t as tr, useLocale, choose } from '@/features/localization/locale';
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
  useLocale();
  const actors = useCastingStore(s => s.actors);
  const settings = useCalc(s => s.settings); const plans = useCalc(s => s.plans);
  const restoredActors = useCalc(c => c.budgetActors);
  const budget = calculateBudget(restoredActors ?? actors, plans, settings);
  const missing = budget.rows.filter(row => !hasCost(row)).length;
  return <section className="balance-card mb-5 p-5"><h2 className="text-sm">{tr("Бюджет актёрского департамента")}</h2><p className="mt-2 break-words text-2xl font-bold tabular-nums">{formatKzt(budget.grand)}</p><p className="mt-2 text-xs opacity-80">{tr("Шорт-лист и пробы · ")}{budget.rows.length} {tr("актёров")}{missing > 0 && `${tr(" · без ставки: ")}${missing}`}</p><p className="mt-2 text-xs leading-relaxed opacity-80">{choose('Only actors marked “Shortlisted” or “Audition”: fees, employer taxes, agency commissions, travel, catering and wardrobe; plus project rights buyout and contingency.', 'Только актёры со статусами «В шорт-листе» и «На пробах»: гонорары, налоги сверху, комиссии, логистика, питание и грим/костюм; плюс общий выкуп прав и резерв.', 'Тек «Қысқа тізімде» және «Сынақта» мәртебесіндегі актёрлер: гонорарлар, жұмыс беруші салықтары, комиссиялар, логистика, тамақ және грим/костюм; оған жобаның құқықтарын сатып алу мен резерв қосылады.')}</p></section>;
}

export function ProducerCalculator() {
  useLocale();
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
    [tr("Гонорары до удержаний"), budget.fees], [tr("Налоги и отчисления сверху"), budget.taxes], [tr("Агентские комиссии"), budget.agency],
    [tr("Экспедиции и логистика"), budget.logistics], [tr("Питание"), budget.catering], [tr("Грим и костюм"), budget.wardrobe], [tr("Выкуп прав"), budget.buyout],
  ];
  return <div className="space-y-6 p-4 sm:p-5">
    <section className="border-b border-border pb-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted-foreground">{tr("Актёрский департамент · с резервом ")}{s.contingencyPct}%</p><p aria-label={tr("Итого смета")} className="mt-2 break-words text-3xl font-bold tabular-nums">{formatKzt(budget.grand)}</p></div><BudgetSaveStatus /></div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span>{budget.rows.length} {tr("актёров")}</span><span>{budget.totalShifts} {tr("смен")}</span><span>{tr("Средняя смена: ")}{formatKzt(budget.totalShifts ? budget.grand / budget.totalShifts : 0)}</span></div>
      {s.productionBudget > 0 && <p className={`mt-3 text-sm ${balance < 0 ? "text-destructive" : "text-success"}`}>{balance < 0 ? tr("Превышение бюджета проекта") : tr("Остаток бюджета проекта")}: {formatKzt(Math.abs(balance))} {tr("· доля актёров")}{((budget.grand / s.productionBudget) * 100).toFixed(1)}%</p>}
    </section>
    <div role="tablist" aria-label={tr("Режим калькулятора")} className="pill-tabs"><Button role="tab" aria-selected={tab === "lp"} aria-controls="producer-panel" variant="ghost" className={`pill-tab h-auto min-h-16 min-w-0 whitespace-normal px-2 text-xs leading-4 ${tab === "lp" ? "pill-tab-active" : ""}`} onClick={() => setTab("lp")}>{tr("Линейный · Смета")}</Button><Button role="tab" aria-selected={tab === "ep"} aria-controls="producer-panel" variant="ghost" className={`pill-tab h-auto min-h-16 min-w-0 whitespace-normal px-2 text-xs leading-4 ${tab === "ep" ? "pill-tab-active" : ""}`} onClick={() => setTab("ep")}>{tr("Исполнительный · Бюджет")}</Button><Button role="tab" aria-selected={tab === "bi"} aria-controls="producer-panel" variant="ghost" className={`pill-tab h-auto min-h-16 min-w-0 whitespace-normal px-2 text-xs leading-4 ${tab === "bi" ? "pill-tab-active" : ""}`} onClick={() => setTab("bi")}>{tr("Аналитика")}</Button></div>
    {missing > 0 && <div role="status" className="flex items-start gap-2 border-l-2 border-warning bg-warning/10 p-3 text-sm"><AlertTriangle className="size-4 shrink-0 text-warning" /><span>{tr("Без ставки:")}{missing}{tr(". Итог предварительный.")}</span></div>}
    <fieldset disabled={locked} id="producer-panel" role="tabpanel" aria-label={tab === "lp" ? tr("Смета актёров") : tab === "bi" ? tr("Аналитика бюджета") : tr("Сводный бюджет")} className="min-w-0 space-y-6 disabled:opacity-60">
      {tab === "bi" ? <BudgetAnalytics budget={budget} productionBudget={s.productionBudget} contingencyPct={s.contingencyPct} /> : tab === "lp" ? <>
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h3 className="text-sm font-semibold">{tr("Актёры в расчёте")}</h3><p className="mt-1 break-words text-xs text-muted-foreground">{tr(restoredSource ?? sourceName)} {tr("· шорт-лист и пробы")}</p></div>{budget.rows.length > 3 && <input aria-label={tr("Поиск актёра в смете")} className="field w-full rounded-lg sm:w-64" placeholder={tr("Имя актёра")} value={search} onChange={e => setSearch(e.target.value)} />}</div>
        {!budget.rows.length ? <div className="py-8 text-center"><Users className="mx-auto size-6 text-muted-foreground" /><h3 className="mt-3 text-sm font-medium">{tr("В расчёте пока нет актёров")}</h3><p className="mt-2 text-xs text-muted-foreground">{tr("Шорт-лист и пробы пусты.")}</p></div> : <div className="space-y-3">{rows.map(row => <ActorBudgetRow key={row.a.id} row={row} />)}{!rows.length && <p className="text-sm text-muted-foreground">{tr("Актёр не найден.")}</p>}</div>}
        <details className="border-t border-border pt-4"><summary className="cursor-pointer text-sm font-semibold">{tr("Нормативы площадки и поездок")}</summary><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Num label={tr("Коэф. ночной смены")} value={s.nightCoef} onChange={nightCoef => setSettings({ nightCoef })} />
          <Num label={tr("Доля ставки за репетицию")} value={s.prepRatio} onChange={prepRatio => setSettings({ prepRatio })} />
          <Num label={tr("Питание, ₸/смена")} value={s.catering} onChange={catering => setSettings({ catering })} />
          <Num label={tr("Суточные, ₸/день")} value={s.perDiem} onChange={perDiem => setSettings({ perDiem })} />
          <Num label={tr("Проживание, ₸/сутки")} value={s.hotel} onChange={hotel => setSettings({ hotel })} />
          <Num label={tr("Билеты/трансфер на актёра, ₸")} value={s.travel} onChange={travel => setSettings({ travel })} />
          <Num label={tr("Грим/костюм на актёра, ₸")} value={s.wardrobe} onChange={wardrobe => setSettings({ wardrobe })} />
        </div></details>
      </> : <>
        <section><h3 className="mb-3 text-sm font-semibold">{tr("Структура расходов")}</h3><dl className="divide-y divide-border">{categories.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-3 text-sm"><dt className="text-muted-foreground">{tr(label)}</dt><dd className="break-words text-right font-medium tabular-nums">{formatKzt(value)}</dd></div>)}<div className="grid grid-cols-2 gap-3 py-3 text-sm"><dt>{tr("Подытог")}</dt><dd className="break-words text-right font-semibold tabular-nums">{formatKzt(budget.subtotal)}</dd></div><div className="grid grid-cols-2 gap-3 py-3 text-sm"><dt className="text-muted-foreground">{tr("Резерв")}{s.contingencyPct}%</dt><dd className="break-words text-right tabular-nums">{formatKzt(budget.contingency)}</dd></div></dl></section>
        <section className="border-t border-border pt-4"><h3 className="mb-3 text-sm font-semibold">{tr("Параметры бюджета")}</h3><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Num label={tr("Бюджет проекта, ₸")} value={s.productionBudget} onChange={productionBudget => setSettings({ productionBudget })} />
          <Num label={tr("Выкуп прав, ₸")} value={s.buyout} onChange={buyout => setSettings({ buyout })} />
          <Num label={tr("Агентство, %")} value={s.agencyPct} onChange={agencyPct => setSettings({ agencyPct })} />
          <Num label={tr("Резерв, %")} value={s.contingencyPct} onChange={contingencyPct => setSettings({ contingencyPct })} />
        </div></section>
        <details className="border-t border-border pt-4"><summary className="cursor-pointer text-sm font-semibold">{tr("Налоги Казахстана · ориентировочные ставки")}</summary><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Num label={tr("ИП упрощёнка, %")} value={s.taxRates.individual_entrepreneur} onChange={n => setSettings({ taxRates: { ...s.taxRates, individual_entrepreneur: n } })} />
          <Num label={tr("Самозанятый, %")} value={s.taxRates.self_employed} onChange={n => setSettings({ taxRates: { ...s.taxRates, self_employed: n } })} />
          <Num label={tr("ГПХ удержания, %")} max={99} value={s.taxRates.gph} onChange={n => setSettings({ taxRates: { ...s.taxRates, gph: n } })} />
          <Num label={tr("ГПХ соцотчисления сверху, %")} value={s.gphEmployerPct} onChange={gphEmployerPct => setSettings({ gphEmployerPct })} />
          <Num label={tr("НДС ТОО, %")} value={s.taxRates.llc} onChange={n => setSettings({ taxRates: { ...s.taxRates, llc: n } })} />
        </div><label className="mt-4 flex items-start gap-3 text-sm"><Switch checked={s.gphNet} onCheckedChange={gphNet => setSettings({ gphNet })} /><span>{tr("Ставки ГПХ «на руки»")}</span></label><p className="mt-3 text-xs leading-relaxed text-muted-foreground">{tr("ИП и самозанятые: налог внутри гонорара. ТОО: НДС сверху. ГПХ: удержания входят в начисленный гонорар, соцотчисления добавляются сверху. Агентская комиссия — от договорной ставки. Ставки и применимость НДС сверьте с бухгалтером.")}</p></details>
      </>}
    </fieldset>
  </div>;
}
export const CalculatorIcon = Calculator;
