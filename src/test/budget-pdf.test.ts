import { afterEach, describe, expect, it, vi } from 'vitest';
import { jsPDF } from 'jspdf';
import { demoActors, defaultPdfConfig } from '@/features/casting/data';
import { defaults, defaultPlan } from '@/features/casting/producer/calculations';
import { producerBudget } from '@/features/casting/producer/use-producer-budget';
import { budgetReportPages, createBudgetReport } from '@/features/casting/producer/budget-report';
import { appendBudgetPages } from '@/features/casting/pdf-budget-page';
import { exportCastingPdf } from '@/features/casting/pdf';
import { formatKzt } from '@/features/casting/matching';
import { useLocale } from '@/features/localization/locale';
import { readFileSync } from 'node:fs';

const { documents } = vi.hoisted(() => ({ documents: [] as jsPDF[] }));
vi.mock('jspdf', async importOriginal => {
  const actual = await importOriginal<typeof import('jspdf')>();
  return { ...actual, jsPDF: class extends actual.jsPDF {
    constructor(options?: ConstructorParameters<typeof actual.jsPDF>[0]) {
      super(options);
      this.save = (() => { documents.push(this); return this; }) as unknown as typeof this.save;
    }
  } };
});
function registerFonts(pdf: jsPDF) {
  for (const [file, style] of [['DejaVuSans.ttf', 'normal'], ['DejaVuSans-Bold.ttf', 'bold']] as const) {
    pdf.addFileToVFS(file, readFileSync(`public/fonts/${file}`).toString('base64'));
    pdf.addFont(file, 'DejaVuSans', style);
  }
}
afterEach(() => { vi.restoreAllMocks(); useLocale.setState({ lang: 'ru' }); });
const actors = demoActors.map(a => ({ ...a, primaryPhotoUrl: '', videoShowreelUrl: '' }));
describe('Optional calculator PDF', () => {
  it('consumes the same ready aggregate and respects manual fixed fees and status changes', () => {
    const actor = actors[0]; if (!actor) throw new Error('Missing fixture');
    const settings = { ...defaults, wardrobe: 0, catering: 0, agencyPct: 0, contingencyPct: 0 };
    const plans = { [actor.id]: { ...defaultPlan, costMode: 'fixed' as const, manualFee: 123456, shifts: 99 } };
    const source = [actor];
    const budget = producerBudget(source, plans, settings);
    expect(producerBudget(source, plans, settings)).toBe(budget);
    expect(budget.grand).toBe(123456);
    const report = createBudgetReport(budget, settings);
    expect(report.blocks.flat().join(' ')).toContain(formatKzt(123456));
    const ready = { ...budget, grand: 987654 };
    expect(createBudgetReport(ready, settings).blocks.flat().join(' ')).toContain(formatKzt(987654));
    expect(producerBudget([{ ...actor, status: 'rejected' }], plans, settings).rows).toHaveLength(0);
  });
  it('paginates entire actor blocks, preserving every row on long estimates', () => {
    const report = { title: 'Расчёт', blocks: Array.from({ length: 40 }, (_, i) => [`Актёр ${i}`, ...Array.from({ length: 8 }, () => 'Длинная строка '.repeat(8))]) };
    const pages = budgetReportPages(report);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.flat()).toHaveLength(40);
    for (const page of pages) expect(page.reduce((n, b) => n + b.length + 2, 0)).toBeLessThanOrEqual(48);
    expect(pages.flat().filter(b => b.some(l => l.includes('Актёр 39')))).toHaveLength(1);
  });
  it('adds separate pages after cards and numbers the entire opted-in document', () => {
    const pdf = new jsPDF(); registerFonts(pdf); pdf.text('original card', 14, 14);
    appendBudgetPages(pdf, defaultPdfConfig, { title: 'Estimate', blocks: Array.from({ length: 12 }, () => ['Actor', ...Array(8).fill('Costs')]) });
    expect(pdf.getNumberOfPages()).toBe(4);
    const output = pdf.output();
    expect(output).toContain('original card');
    expect(pdf.getNumberOfPages()).toBe(4);
  });
  it('keeps original card content exactly intact for every layout and theme when disabled', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const font = readFileSync(`public${url}`);
      return { ok: true, arrayBuffer: async () => font.buffer.slice(font.byteOffset, font.byteOffset + font.byteLength) };
    }));
    documents.length = 0;
    const budget = producerBudget(actors, {}, defaults);
    for (const layoutTemplate of ['hero_single', '2x2_grid', 'compact_table'] as const) {
      for (const colorTheme of ['dark', 'light', 'minimal'] as const) {
        const config = { ...defaultPdfConfig, layoutTemplate, colorTheme };
        await exportCastingPdf(actors, config);
        const plain = documents.at(-1); if (!plain) throw new Error('No PDF');
        const count = plain.getNumberOfPages();
        await exportCastingPdf(actors, config, createBudgetReport(budget, defaults));
        const withBudget = documents.at(-1); if (!withBudget) throw new Error('No PDF');
        expect(withBudget.getNumberOfPages()).toBeGreaterThan(count);
        for (let page = 1; page <= count; page++) {
          const before = (plain.internal.pages as unknown as Record<number, string[]>)[page];
          const after = (withBudget.internal.pages as unknown as Record<number, string[]>)[page];
          if (!before || !after) throw new Error('Missing card page');
          // Opted-in footer is appended; every original drawing instruction is identical.
          expect(after.slice(0, before.length)).toEqual(before);
        }
      }
    }
    vi.unstubAllGlobals();
  });
});
