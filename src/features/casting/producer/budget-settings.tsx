import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Switch } from '@/components/ui/switch';
import { choose, t as tr, useLocale } from '@/features/localization/locale';
import { useCalc } from './calculator-store';
import { ProducerNumberField as Num } from './number-field';

export function BudgetSettings() {
  useLocale();
  const { settings: s, setSettings } = useCalc();
  return <section className="border-t border-border pt-4">
    <h3 className="text-sm font-semibold">{tr('Параметры бюджета')}</h3>
    <Accordion type="multiple" className="mt-2">
      <AccordionItem value="set"><AccordionTrigger className="gap-3 text-foreground">{choose('Shifts and set', 'Смены и площадка', 'Ауысымдар және түсірілім алаңы')}</AccordionTrigger><AccordionContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Num label={tr('Коэф. ночной смены')} value={s.nightCoef} onChange={nightCoef => setSettings({ nightCoef })} />
          <Num label={tr('Доля ставки за репетицию')} value={s.prepRatio} onChange={prepRatio => setSettings({ prepRatio })} />
          <Num label={tr('Питание, ₸/смена')} value={s.catering} onChange={catering => setSettings({ catering })} />
          <Num label={tr('Грим/костюм на актёра, ₸')} value={s.wardrobe} onChange={wardrobe => setSettings({ wardrobe })} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{choose('Night shifts are additional to day shifts. Coefficients and preparation fees are agreed in the contract, not universal industry rates.', 'Ночные смены считаются отдельно от дневных. Коэффициенты и оплата подготовки согласуются в договоре, а не являются универсальными отраслевыми нормами.', 'Түнгі ауысымдар күндізгі ауысымдардан бөлек есептеледі. Коэффициенттер мен дайындық ақысы шартта келісіледі, олар жалпыға бірдей салалық нормалар емес.')}</p>
      </AccordionContent></AccordionItem>
      <AccordionItem value="travel"><AccordionTrigger className="gap-3 text-foreground">{choose('Travel and logistics', 'Поездки и логистика', 'Сапарлар және логистика')}</AccordionTrigger><AccordionContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Num label={tr('Суточные, ₸/день')} value={s.perDiem} onChange={perDiem => setSettings({ perDiem })} />
          <Num label={tr('Проживание, ₸/сутки')} value={s.hotel} onChange={hotel => setSettings({ hotel })} />
          <Num label={tr('Билеты/трансфер на актёра, ₸')} value={s.travel} onChange={travel => setSettings({ travel })} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{choose('Travel is added once per actor with expedition days; per diem and accommodation are multiplied by expedition days.', 'Билеты/трансфер добавляются один раз на актёра при наличии дней экспедиции; суточные и проживание умножаются на их количество.', 'Экспедиция күндері бар актёрге жол ақысы бір рет қосылады; тәуліктік ақы мен тұру құны экспедиция күндерінің санына көбейтіледі.')}</p>
      </AccordionContent></AccordionItem>
      <AccordionItem value="tax"><AccordionTrigger className="gap-3 text-foreground">{tr('Налоги Казахстана · ориентировочные ставки')}</AccordionTrigger><AccordionContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Num label={tr('ИП упрощёнка, %')} value={s.taxRates.individual_entrepreneur} onChange={n => setSettings({ taxRates: { ...s.taxRates, individual_entrepreneur: n } })} />
          <Num label={tr('Самозанятый, %')} value={s.taxRates.self_employed} onChange={n => setSettings({ taxRates: { ...s.taxRates, self_employed: n } })} />
          <Num label={tr('ГПХ удержания, %')} max={99} value={s.taxRates.gph} onChange={n => setSettings({ taxRates: { ...s.taxRates, gph: n } })} />
          <Num label={tr('ГПХ соцотчисления сверху, %')} value={s.gphEmployerPct} onChange={gphEmployerPct => setSettings({ gphEmployerPct })} />
          <Num label={tr('НДС ТОО, %')} value={s.taxRates.llc} onChange={n => setSettings({ taxRates: { ...s.taxRates, llc: n } })} />
        </div>
        <label className="mt-4 flex items-start gap-3 text-sm"><Switch checked={s.gphNet} onCheckedChange={gphNet => setSettings({ gphNet })} /><span>{tr('Ставки ГПХ «на руки»')}</span></label>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{tr('ИП и самозанятые: налог внутри гонорара. ТОО: НДС сверху. ГПХ: удержания входят в начисленный гонорар, соцотчисления добавляются сверху. Агентская комиссия — от договорной ставки. Ставки и применимость НДС сверьте с бухгалтером.')}</p>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{choose('This is a budget estimate, not statutory payroll: tax bases, caps, deductions and individual exemptions are not calculated. VAT is only applicable to a VAT-registered supplier and a quote excluding VAT.', 'Это бюджетная оценка, а не бухгалтерский расчёт: налоговые базы, лимиты, вычеты и индивидуальные льготы не рассчитываются. НДС применим только к поставщику — плательщику НДС и ставке без НДС.', 'Бұл бухгалтерлік есеп емес, бюджеттік бағалау: салық базалары, шектер, шегерімдер және жеке жеңілдіктер есептелмейді. ҚҚС тек ҚҚС төлеуші жеткізушіге және ҚҚС-сыз бағаға қолданылады.')}</p>
      </AccordionContent></AccordionItem>
      <AccordionItem value="project"><AccordionTrigger className="gap-3 text-foreground">{choose('Rights, agency and contingency', 'Права, агентство и резерв', 'Құқықтар, агенттік және резерв')}</AccordionTrigger><AccordionContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Num label={tr('Бюджет проекта, ₸')} value={s.productionBudget} onChange={productionBudget => setSettings({ productionBudget })} />
          <Num label={tr('Выкуп прав, ₸')} value={s.buyout} onChange={buyout => setSettings({ buyout })} />
          <Num label={tr('Агентство, %')} value={s.agencyPct} onChange={agencyPct => setSettings({ agencyPct })} />
          <Num label={tr('Резерв, %')} value={s.contingencyPct} onChange={contingencyPct => setSettings({ contingencyPct })} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{choose('Rights buyout is a project-wide amount. Agency fees are added to quoted fees; contingency applies to the full subtotal. The production budget is a comparison limit, not an expense.', 'Выкуп прав — общая сумма проекта. Агентская комиссия добавляется к договорному гонорару; резерв начисляется на весь подытог. Бюджет проекта — лимит для сравнения, а не расход.', 'Құқықтарды сатып алу — жобаның жалпы сомасы. Агенттік комиссия шарттық гонорарға қосылады; резерв бүкіл аралық қорытындыға есептеледі. Жоба бюджеті — шығын емес, салыстыру шегі.')}</p>
      </AccordionContent></AccordionItem>
    </Accordion>
  </section>;
}