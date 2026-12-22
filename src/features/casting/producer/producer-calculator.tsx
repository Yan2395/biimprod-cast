import { t as tr, useLocale, choose } from "@/features/localization/locale";
import { useState } from "react";
import { AlertTriangle, Calculator, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCastingStore } from "../store";
import { formatKzt } from "../matching";
import { useCalc } from "./calculator-store";
import type { calculateBudget } from "./calculations";
import { useProducerBudget } from "./use-producer-budget";
import { ActorBudgetRow } from "./actor-budget-row";
import { BudgetSaveStatus } from "./budget-save-status";
import { useBudgetCloud } from "./budget-context";
export { actorCost } from "./calculations";
import { BudgetAnalytics } from "./budget-analytics";
import { BudgetSettings } from "./budget-settings";
const hasCost = (row: ReturnType<typeof calculateBudget>["rows"][number]) =>
  row.plan.costMode === "fixed"
    ? row.plan.manualFee > 0
    : row.plan.costMode === "rate"
      ? row.plan.manualRate > 0
      : !!row.a.financials?.dayRate;

export function ProducerBudgetSummary() {
  useLocale();
  const budget = useProducerBudget();
  const missing = budget.rows.filter((row) => !hasCost(row)).length;
  return (
    <section className="balance-card relative mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-[#0d121a] px-5 py-4 shadow-lg">
      <div>
        <div className="flex items-center gap-2">
          <span
            className={`size-2 rounded-full ${
              budget.rows.length > 0 ? "bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-slate-600"
            }`}
          />
          <h2 className="font-mono text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
            {tr("Бюджет актёрского департамента")}
          </h2>
        </div>
        <p className="mt-1.5 break-words font-display text-3xl font-extrabold tracking-tight text-white tabular-nums">
          {formatKzt(budget.grand)}
        </p>
      </div>

      {missing > 0 && (
        <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] text-amber-400">
          {tr("Без ставки: ")}
          <strong>{missing}</strong>
        </span>
      )}
    </section>
  );
}

export function ProducerCalculator() {
  useLocale();
  const sourceName = useCastingStore((s) => s.sourceName);
  const { settings: s } = useCalc();
  const [tab, setTab] = useState<"lp" | "ep" | "bi">("lp");
  const [search, setSearch] = useState("");
  const restoredSource = useCalc((c) => c.budgetSource);
  const cloud = useBudgetCloud();
  const locked = cloud.status === "loading" || cloud.status === "error" || cloud.status === "conflict";
  const budget = useProducerBudget();
  const rows = budget.rows.filter((row) => row.a.fullName.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const missing = budget.rows.filter((row) => !hasCost(row)).length;
  const balance = s.productionBudget - budget.grand;
  const categories: [string, number][] = [
    [tr("Гонорары до удержаний"), budget.fees],
    [tr("Налоги и отчисления сверху"), budget.taxes],
    [tr("Агентские комиссии"), budget.agency],
    [tr("Экспедиции и логистика"), budget.logistics],
    [tr("Питание"), budget.catering],
    [tr("Грим и костюм"), budget.wardrobe],
    [tr("Выкуп прав"), budget.buyout],
  ];
  return (
    <div className="space-y-6 p-4 sm:p-5">
      <section className="border-b border-border pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              {tr("Актёрский департамент · с резервом ")}
              {s.contingencyPct}%
            </p>
            <p aria-label={tr("Итого смета")} className="mt-2 break-words text-3xl font-bold tabular-nums text-primary">
              {formatKzt(budget.grand)}
            </p>
          </div>
          <BudgetSaveStatus />
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span>
            {budget.rows.length} {tr("актёров")}
          </span>
          <span>
            {budget.totalShifts} {tr("смен")}
          </span>
          <span>
            {tr("Средняя смена: ")}
            {formatKzt(budget.totalShifts ? budget.grand / budget.totalShifts : 0)}
          </span>
        </div>
        {s.productionBudget > 0 && (
          <p className={`mt-3 text-sm ${balance < 0 ? "text-destructive" : "text-success"}`}>
            {balance < 0 ? tr("Превышение бюджета проекта") : tr("Остаток бюджета проекта")}:{" "}
            {formatKzt(Math.abs(balance))} {tr("· доля актёров")}
            {((budget.grand / s.productionBudget) * 100).toFixed(1)}%
          </p>
        )}
      </section>
      <div role="tablist" aria-label={tr("Режим калькулятора")} className="pill-tabs">
        <Button
          role="tab"
          aria-selected={tab === "lp"}
          aria-controls="producer-panel"
          variant="ghost"
          className={`pill-tab h-auto min-h-16 min-w-0 whitespace-normal px-2 text-xs leading-4 ${tab === "lp" ? "pill-tab-active" : ""}`}
          onClick={() => setTab("lp")}
        >
          {tr("Линейный · Смета")}
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "ep"}
          aria-controls="producer-panel"
          variant="ghost"
          className={`pill-tab h-auto min-h-16 min-w-0 whitespace-normal px-2 text-xs leading-4 ${tab === "ep" ? "pill-tab-active" : ""}`}
          onClick={() => setTab("ep")}
        >
          {tr("Исполнительный · Бюджет")}
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "bi"}
          aria-controls="producer-panel"
          variant="ghost"
          className={`pill-tab h-auto min-h-16 min-w-0 whitespace-normal px-2 text-xs leading-4 ${tab === "bi" ? "pill-tab-active" : ""}`}
          onClick={() => setTab("bi")}
        >
          {tr("Аналитика")}
        </Button>
      </div>
      {missing > 0 && (
        <div role="status" className="flex items-start gap-2 border-l-2 border-warning bg-warning/10 p-3 text-sm">
          <AlertTriangle className="size-4 shrink-0 text-warning" />
          <span>
            {tr("Без ставки:")}
            {missing}
            {tr(". Итог предварительный.")}
          </span>
        </div>
      )}
      <fieldset
        disabled={locked}
        id="producer-panel"
        role="tabpanel"
        aria-label={tab === "lp" ? tr("Смета актёров") : tab === "bi" ? tr("Аналитика бюджета") : tr("Сводный бюджет")}
        className="min-w-0 space-y-6 disabled:opacity-60"
      >
        {tab === "bi" ? (
          <BudgetAnalytics budget={budget} productionBudget={s.productionBudget} contingencyPct={s.contingencyPct} />
        ) : tab === "lp" ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">{tr("Актёры в расчёте")}</h3>
                <p className="mt-1 break-words text-xs text-muted-foreground">
                  {tr(restoredSource ?? sourceName)} {tr("· шорт-лист и пробы")}
                </p>
              </div>
              {budget.rows.length > 3 && (
                <input
                  aria-label={tr("Поиск актёра в смете")}
                  className="field w-full rounded-lg sm:w-64"
                  placeholder={tr("Имя актёра")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              )}
            </div>
            {!budget.rows.length ? (
              <div className="py-8 text-center">
                <Users className="mx-auto size-6 text-muted-foreground" />
                <h3 className="mt-3 text-sm font-medium">{tr("В расчёте пока нет актёров")}</h3>
                <p className="mt-2 text-xs text-muted-foreground">{tr("Шорт-лист и пробы пусты.")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {rows.map((row) => (
                  <ActorBudgetRow key={row.a.id} row={row} />
                ))}
                {!rows.length && <p className="text-sm text-muted-foreground">{tr("Актёр не найден.")}</p>}
              </div>
            )}
            <BudgetSettings />
          </>
        ) : (
          <>
            <section>
              <h3 className="mb-3 text-sm font-semibold">{tr("Структура расходов")}</h3>
              <dl className="divide-y divide-border">
                {categories.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 py-3 text-sm">
                    <dt className="text-muted-foreground">{tr(label)}</dt>
                    <dd className="break-words text-right font-medium tabular-nums">{formatKzt(value)}</dd>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-3 py-3 text-sm">
                  <dt>{tr("Подытог")}</dt>
                  <dd className="break-words text-right font-semibold tabular-nums">{formatKzt(budget.subtotal)}</dd>
                </div>
                <div className="grid grid-cols-2 gap-3 py-3 text-sm">
                  <dt className="text-muted-foreground">
                    {tr("Резерв")}
                    {s.contingencyPct}%
                  </dt>
                  <dd className="break-words text-right tabular-nums">{formatKzt(budget.contingency)}</dd>
                </div>
              </dl>
            </section>
            <BudgetSettings />
          </>
        )}
      </fieldset>
    </div>
  );
}
export const CalculatorIcon = Calculator;
