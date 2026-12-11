import { SceneShiftProposal } from "../screenplay/shift-proposal";
import { choose, t as tr, useLocale } from '@/features/localization/locale';
import { useId, useState } from "react";
import { AlertTriangle, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActorPhoto } from '../actor-photo';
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
  const detailsId = useId();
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
  const quotedRate = plan.costMode === 'fixed' ? plan.manualFee : plan.costMode === 'rate' ? plan.manualRate : finance.dayRate;
  return <article aria-label={`${tr("Смета: ")}${a.fullName}`} className="rounded-lg border border-border bg-card">
    <Button variant="ghost" aria-expanded={expanded} aria-controls={detailsId} aria-label={`${choose('Calculation details', 'Детали расчёта', 'Есеп мәліметтері')}: ${a.fullName}`} onClick={() => setExpanded(!expanded)} className="grid h-auto min-h-24 w-full grid-cols-[minmax(0,1fr)_auto] gap-3 whitespace-normal rounded-lg p-4 text-left hover:bg-muted/40">
      <span className="flex min-w-0 items-center gap-3">
        <ActorPhoto src={a.primaryPhotoUrl} name={a.fullName} className="hidden h-20 w-16 shrink-0 rounded-sm sm:block" />
        <span className="min-w-0"><strong className="block break-words text-sm font-semibold leading-relaxed">{a.fullName}</strong><span className="mt-1 block text-xs font-normal leading-relaxed text-muted-foreground">{tr(STATUS_LABELS[a.status])} · {tr(TAX_LABELS[finance.taxStatus])}</span></span>
      </span>
      <ChevronDown className={`size-4 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`} />
      <span className="col-span-2 grid min-w-0 grid-cols-2 items-end gap-3 border-t border-border/60 pt-3">
        <span className="min-w-0 text-xs font-normal leading-relaxed text-muted-foreground"><span className="block">{choose('Shifts', 'Смены', 'Ауысымдар')}: <span className="font-medium tabular-nums text-foreground">{plan.shifts + plan.nightShifts}</span></span><span className="mt-1 block break-words">{plan.costMode === 'fixed' ? tr('Фикс за проект') : tr('Ставка за смену, ₸')}: <span className="tabular-nums">{formatKzt(quotedRate)}</span></span>{warnings.length > 0 && <span className="mt-2 flex items-center gap-1.5 text-warning"><AlertTriangle className="size-3.5 shrink-0" />{choose('Check inputs', 'Проверьте данные', 'Деректерді тексеріңіз')} · {warnings.length}</span>}</span>
        <span className="min-w-0 text-right"><span className="block text-xs font-normal text-muted-foreground">{tr('Гонорар и расходы')}</span><strong className="mt-1 block break-words text-base leading-relaxed tabular-nums text-primary sm:text-lg">{formatKzt(c.total)}</strong></span>
      </span>
    </Button>
    <div id={detailsId} hidden={!expanded} className="border-t border-border px-4 pb-4">
    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="sm:col-span-3">
        <div role="radiogroup" aria-label={`${tr("Источник стоимости: ")}${a.fullName}`} className="pill-tabs text-xs">
          {([["profile", tr("Из анкеты")], ["rate", tr("Своя ставка")], ["fixed", tr("Фикс за проект")]] as const).map(([mode, label]) => <Button key={mode} type="button" role="radio" aria-checked={plan.costMode === mode} variant="ghost" className={`pill-tab h-auto min-h-12 min-w-0 whitespace-normal text-xs ${plan.costMode === mode ? "pill-tab-active" : ""}`} onClick={() => setPlan(a.id, { costMode: mode, ...(mode === "rate" && !plan.manualRate ? { manualRate: finance.dayRate } : {}) })}>{tr(label)}</Button>)}
        </div>
        {plan.costMode !== "profile" && <p className="mt-2 text-xs text-muted-foreground">{tr("Вручную · в анкете:")}{formatKzt(finance.dayRate)}{tr("/смена")}</p>}
      </div>
      {plan.costMode === "profile" && <Num label={tr("Ставка за смену, ₸")} value={finance.dayRate} onChange={dayRate => setFinance({ dayRate })} />}
      {plan.costMode === "rate" && <Num label={tr("Своя ставка за смену, ₸")} value={plan.manualRate} onChange={manualRate => setPlan(a.id, { manualRate })} />}
      {plan.costMode === "fixed" && <Num label={tr("Гонорар за проект, ₸")} value={plan.manualFee} onChange={manualFee => setPlan(a.id, { manualFee })} />}
      <Num label={tr("Дневные смены (12 ч)")} value={plan.shifts} onChange={shifts => setPlan(a.id, { shifts })} />
    </div>
    <h4 className="mt-5 border-t border-border pt-4 text-xs font-semibold">{tr('Ночные, переработка и поездки')}</h4>
    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Num label={tr("Ночные смены (дополнительно)")} value={plan.nightShifts} onChange={nightShifts => setPlan(a.id, { nightShifts })} />
      <Num label={tr("Переработка, ч")} value={plan.overtimeHours} onChange={overtimeHours => setPlan(a.id, { overtimeHours })} />
      <Num label={tr("Переработка, ₸/час")} value={finance.overtimeHourlyRate} onChange={overtimeHourlyRate => setFinance({ overtimeHourlyRate })} />
      <Num label={tr("Репетиции/примерки, дней")} value={plan.prepDays} onChange={prepDays => setPlan(a.id, { prepDays })} />
      <Num label={tr("Дней экспедиции")} value={plan.expeditionDays} onChange={expeditionDays => setPlan(a.id, { expeditionDays })} />
      <label><span className="field-label">{tr("Налоговый статус")}</span><select className="field rounded-lg" value={finance.taxStatus} onChange={e => setFinance({ taxStatus: e.target.value as TaxStatus })}>{(Object.keys(TAX_LABELS) as TaxStatus[]).map(key => <option key={key} value={key}>{tr(TAX_LABELS[key])}</option>)}</select></label>
    </div>
    <SceneShiftProposal actorId={a.id} plan={plan} />
    {warnings.length > 0 && <ul className="mt-3 space-y-1 text-xs text-warning">{warnings.map(warning => <li key={warning} className="flex items-start gap-2"><AlertTriangle className="size-3.5 shrink-0" />{tr(warning)}</li>)}</ul>}
    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs sm:grid-cols-3">
      {([[tr("Гонорар до удержаний"), c.fee], [tr("Налоги сверху"), c.taxes], [tr("Экспедиция"), c.logistics], [tr("Питание"), c.catering], [tr("Агентство"), c.agency]] as [string, number][]).map(([label, value]) => <div key={label} className="min-w-0"><dt className="leading-relaxed text-muted-foreground">{tr(label)}</dt><dd className="mt-1 break-words font-medium tabular-nums">{formatKzt(value)}</dd></div>)}
      {finance.taxStatus === "gph" && <div><dt className="text-muted-foreground">{tr("На руки · удержано")}</dt><dd className="mt-1 tabular-nums">{formatKzt(c.net)} · {formatKzt(c.withheld)}</dd></div>}
    </dl>
    </div>
  </article>;
}