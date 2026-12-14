import { choose, t } from '@/features/localization/locale';
import { formatKzt } from '../matching';
import { STATUS_LABELS } from '../types';
import type { calculateBudget, CalcSettings } from './calculations';

export interface BudgetReport { title: string; blocks: string[][] }
const label = (en: string, ru: string, kk: string) => choose(en, ru, kk);
export const budgetAttachmentLabel = () => label('Attach calculator estimate (separate sheet)', 'Приложить расчёт из калькулятора (отдельным листом)', 'Калькулятор есебін тіркеу (жеке парақ)');
export const budgetUnavailableLabel = () => label('First create an estimate in the calculator', 'Сначала выполните расчёт в калькуляторе', 'Алдымен калькуляторда есеп жасаңыз');
export const budgetWarningLabel = () => label('This PDF will include financial calculations. Check whether the external recipient should see them.', 'В PDF добавится лист с финансовыми расчётами. Проверьте, должен ли внешний получатель их видеть.', 'PDF файлына қаржылық есеп қосылады. Сыртқы алушыға оны көрсетуге болатынын тексеріңіз.');

// Only format ready aggregate values; never calculate fees or totals here.
export function createBudgetReport(budget: ReturnType<typeof calculateBudget>, settings: CalcSettings): BudgetReport {
  const money = formatKzt;
  const blocks = budget.rows.map(({ a, plan, c }) => [
    a.fullName,
    `${t(STATUS_LABELS[a.status])} · ${plan.costMode === 'fixed' ? `${t('Фикс за проект')}: ${money(plan.manualFee)}` : `${plan.costMode === 'rate' ? t('Своя ставка') : t('Из анкеты')}: ${money(plan.costMode === 'rate' ? plan.manualRate : a.financials?.dayRate ?? 0)}`}`,
    `${t('Смены')}: ${plan.shifts} · ${t('Ночные смены')}: ${plan.nightShifts} × ${settings.nightCoef} · ${t('Подготовка')}: ${plan.prepDays} × ${settings.prepRatio}`,
    `${t('Переработка')}: ${plan.overtimeHours} ${t('ч')} · ${money(a.financials?.overtimeHourlyRate ?? 0)} / ${t('ч')} · ${t('Экспедиция')}: ${plan.expeditionDays} ${t('дней')}`,
    `${t('Гонорары до удержаний')}: ${money(c.gross)} · ${t('Удержания')}: ${money(c.withheld)} · ${t('На руки')}: ${money(c.net)}`,
    `${t('Налоги и отчисления сверху')}: ${money(c.taxes)} · ${t('Агентские комиссии')}: ${money(c.agency)}`,
    `${t('Экспедиции и логистика')}: ${money(c.logistics)} · ${t('Питание')}: ${money(c.catering)}`,
    `${t('Итого')}: ${money(c.total)}`,
  ]);
  blocks.push([
    label('Calculation parameters', 'Параметры расчёта', 'Есеп параметрлері'),
    `${t('Питание')}: ${money(settings.catering)} / ${t('Смены')} · ${t('Грим и костюм')}: ${money(settings.wardrobe)}`,
    `${label('Per diem', 'Суточные', 'Тәуліктік төлем')}: ${money(settings.perDiem)} · ${label('Hotel', 'Гостиница', 'Қонақүй')}: ${money(settings.hotel)}`,
    `${label('Tickets per actor', 'Билеты на актёра', 'Актёрге билеттер')}: ${money(settings.travel)}`,
    `${label('Tax rates (estimate)', 'Налоговые ставки (оценка)', 'Салық мөлшерлемелері (болжам)')}: ${label('Sole proprietor', 'ИП', 'ЖК')} ${settings.taxRates.individual_entrepreneur}%; ${label('Self-employed', 'Самозанятый', 'Өзін-өзі жұмыспен қамтыған')} ${settings.taxRates.self_employed}%`,
    `${label('Civil contract', 'ГПХ', 'АҚС')} ${settings.taxRates.gph}% · ${label('Employer taxes', 'Отчисления сверху', 'Жұмыс беруші аударымдары')} ${settings.gphEmployerPct}% · ${label('VAT', 'НДС', 'ҚҚС')} ${settings.taxRates.llc}%`,
    `${label('Civil contract fee', 'Гонорар ГПХ', 'АҚС гонорары')}: ${settings.gphNet ? label('Net', 'На руки', 'Қолға') : label('Gross', 'До удержаний', 'Ұсталымдарға дейін')}`,
  ]);
  blocks.push([
    label('Expense summary', 'Сводка расходов', 'Шығындар жиынтығы'),
    `${t('Гонорары до удержаний')}: ${money(budget.fees)}`,
    `${t('Налоги и отчисления сверху')}: ${money(budget.taxes)}`,
    `${t('Агентские комиссии')} (${settings.agencyPct}%): ${money(budget.agency)}`,
    `${t('Экспедиции и логистика')}: ${money(budget.logistics)}`,
    `${t('Питание')}: ${money(budget.catering)}`,
    `${t('Грим и костюм')}: ${money(budget.wardrobe)}`,
    `${t('Выкуп прав')}: ${money(budget.buyout)}`,
    `${t('Подытог')}: ${money(budget.subtotal)}`,
    `${t('Резерв')} (${settings.contingencyPct}%): ${money(budget.contingency)}`,
    `${t('Итого смета')}: ${money(budget.grand)}`,
  ]);
  return { title: label('Calculator estimate', 'Расчёт из калькулятора', 'Калькулятор есебі'), blocks };
}

function wrapLine(text: string): string[] {
  const lines: string[] = [];
  let remaining = text;
  while (remaining.length > 64) {
    const space = remaining.lastIndexOf(' ', 64);
    const end = space > 30 ? space : 64;
    lines.push(remaining.slice(0, end));
    remaining = remaining.slice(end).trimStart();
  }
  lines.push(remaining);
  return lines;
}
// Shared pagination for the PDF and its preview, preserving each actor block.
export function budgetReportPages(report: BudgetReport): string[][][] {
  const pages: string[][][] = [];
  let page: string[][] = [];
  let used = 0;
  for (const block of report.blocks) {
    const lines = block.flatMap(wrapLine);
    const height = lines.length + 2;
    if (used + height > 48 && page.length) { pages.push(page); page = []; used = 0; }
    page.push(lines); used += height;
  }
  if (page.length) pages.push(page);
  return pages;
}
