import { SceneShiftProposal } from "../screenplay/shift-proposal";
import { t as tr, useLocale } from '@/features/localization/locale';
import { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCastingStore } from "../store";
import { TAX_LABELS, STATUS_LABELS, type Financials, type TaxStatus } from "../types";
import { formatKzt } from "../matching";
import { ProducerNumberField as Num } from "./number-field";
import { useCalc } from "./calculator-store";
import type { calculateBudget } from "./calculations";

export function ActorBudgetRow({ row }: { row: ReturnType<typeof calculateBudget>["rows"][number] }) {
  useLocale();
  const { a, plan, c } = row;
  const [expanded, setExpanded] = useState(false);
  const setPlan = useCalc(s => s.setPlan); const updateActor = useCastingStore(s => s.updateActor);
  const finance: Financials = { dayRate: 0, overtimeHourlyRate: 0, taxStatus: "self_employed", buyoutRights: "", ...a.financials };
  const setFinance = (patch: Partial<Financials>) => {
    const restored = useCalc.getState().budgetActors;
    if (restored) useCalc.setState({ budgetActors: restored.map(actor => actor.id === a.id ? { ...actor, financials: { ...finance, ...patch } } : actor) });
    if (useCastingStore.getState().actors.some(actor => actor.id === a.id)) updateActor(a.id, { financials: { ...finance, ...patch } });
  };
  const warnings = [
    (plan.costMode === "profile" ? finance.dayRate : plan.costMode === "rate" ? plan.manualRate : plan.manualFee) === 0 ? tr("Ставка за смену не указана или равна нулю") : "",
    plan.costMode !== "fixed" && plan.overtimeHours > 0 && finance.overtimeHourlyRate === 0 ? tr("Не указана ставка переработки") : "",
    plan.expeditionDays > 0 && !a.logistics?.readyForExpeditions ? tr("Готовность к экспедиции не подтверждена") : "",
  ].filter(Boolean);
  return <article aria-label={`${tr("Смета: ")}${a.fullName}`} className="rounded-lg border border-border bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0"><h3 className="break-words text-sm font-semibold">{a.fullName}</h3><p className="mt-1 text-xs text-muted-foreground">{tr(STATUS_LABELS[a.status])} · {tr(TAX_LABELS[finance.taxStatus])}</p></div>
      <div className="text-right"><p className="text-xs text-muted-foreground">{tr("Гонорар и расходы")}</p><strong className="block break-words text-base tabular-nums">{formatKzt(c.total)}</strong></div>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="col-span-2 sm:col-span-3">
        <div role="radiogroup" aria-label={`${tr("Источник стоимости: ")}${a.fullName}`} className="pill-tabs text-xs">
          {([["profile", tr("Из анкеты")], ["rate", tr("Своя ставка")], ["fixed", tr("Фикс за проект")]] as const).map(([mode, label]) => <Button key={mode} type="button" role="radio" aria-checked={plan.costMode === mode} variant="ghost" className={`pill-tab h-auto min-h-12 min-w-0 whitespace-normal text-xs ${plan.costMode === mode ? "pill-tab-active" : ""}`} onClick={() => setPlan(a.id, { costMode: mode, ...(mode === "rate" && !plan.manualRate ? { manualRate: finance.dayRate } : {}) })}>{tr(label)}</Button>)}
        </div>
        {plan.costMode !== "profile" && <p className="mt-2 text-xs text-muted-foreground">{tr("Вручную · в анкете:")}{formatKzt(finance.dayRate)}{tr("/смена")}</p>}
      </div>
      {plan.costMode === "profile" && <Num label={tr("Ставка за смену, ₸")} value={finance.dayRate} onChange={dayRate => setFinance({ dayRate })} />}
      {plan.costMode === "rate" && <Num label={tr("Своя ставка за смену, ₸")} value={plan.manualRate} onChange={manualRate => setPlan(a.id, { manualRate })} />}
      {plan.costMode === "fixed" && <Num label={tr("Гонорар за проект, ₸")} value={plan.manualFee} onChange={manualFee => setPlan(a.id, { manualFee })} />}
      <Num label={tr("Дневные смены (12 ч)")} value={plan.shifts} onChange={shifts => setPlan(a.id, { shifts })} />
      <div className="col-span-2 flex items-end sm:col-span-1"><Button variant="ghost" aria-expanded={expanded} className="h-11 w-full justify-between whitespace-normal text-left text-xs" onClick={() => setExpanded(!expanded)}>{tr("Ночные, переработка и поездки")}{expanded ? <ChevronUp /> : <ChevronDown />}</Button></div>
    </div>
    {expanded && <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-3">
      <Num label={tr("Ночные смены (дополнительно)")} value={plan.nightShifts} onChange={nightShifts => setPlan(a.id, { nightShifts })} />
      <Num label={tr("Переработка, ч")} value={plan.overtimeHours} onChange={overtimeHours => setPlan(a.id, { overtimeHours })} />
      <Num label={tr("Переработка, ₸/час")} value={finance.overtimeHourlyRate} onChange={overtimeHourlyRate => setFinance({ overtimeHourlyRate })} />
      <Num label={tr("Репетиции/примерки, дней")} value={plan.prepDays} onChange={prepDays => setPlan(a.id, { prepDays })} />
      <Num label={tr("Дней экспедиции")} value={plan.expeditionDays} onChange={expeditionDays => setPlan(a.id, { expeditionDays })} />
      <label><span className="field-label">{tr("Налоговый статус")}</span><select className="field rounded-lg" value={finance.taxStatus} onChange={e => setFinance({ taxStatus: e.target.value as TaxStatus })}>{(Object.keys(TAX_LABELS) as TaxStatus[]).map(key => <option key={key} value={key}>{tr(TAX_LABELS[key])}</option>)}</select></label>
    </div>}
    <SceneShiftProposal actorId={a.id} plan={plan} />
    {warnings.length > 0 && <ul className="mt-3 space-y-1 text-xs text-warning">{warnings.map(warning => <li key={warning} className="flex items-start gap-2"><AlertTriangle className="size-3.5 shrink-0" />{tr(warning)}</li>)}</ul>}
    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs sm:grid-cols-3">
      {([[tr("Гонорар до удержаний"), c.fee], [tr("Налоги сверху"), c.taxes], [tr("Экспедиция"), c.logistics], [tr("Питание"), c.catering], [tr("Агентство"), c.agency]] as [string, number][]).map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{tr(label)}</dt><dd className="mt-1 font-medium tabular-nums">{formatKzt(value)}</dd></div>)}
      {finance.taxStatus === "gph" && <div><dt className="text-muted-foreground">{tr("На руки · удержано")}</dt><dd className="mt-1 tabular-nums">{formatKzt(c.net)} · {formatKzt(c.withheld)}</dd></div>}
    </dl>
  </article>;
}