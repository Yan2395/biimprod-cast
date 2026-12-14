import { budgetReportPages, type BudgetReport } from './producer/budget-report';
import type { PdfExportConfig } from './types';

export function BudgetPdfPreview({ report, config, firstPage }: { report: BudgetReport; config: PdfExportConfig; firstPage: number }) {
  const pages = budgetReportPages(report);
  const style = { backgroundColor: config.colorTheme === 'dark' ? '#0a0f1c' : '#f8f8f6', color: config.colorTheme === 'dark' ? '#e8ecf2' : '#191c23' };
  return <section aria-label={report.title} className="mt-5 space-y-4">
    {pages.map((blocks, index) => <article key={index} style={style} className="mx-auto min-h-[480px] max-w-[480px] break-before-page border border-border bg-preview p-5 text-preview-foreground shadow-xl">
      <h3 className="break-words text-sm font-semibold">{config.projectTitle || report.title}</h3>
      <p className="mb-4 mt-1 text-[10px]">{config.date} · {report.title}</p>
      {blocks.map((lines, blockIndex) => <div key={blockIndex} className="break-inside-avoid border-b border-preview-line py-2 text-[9px] leading-relaxed">
        {lines.map((line, lineIndex) => <p key={lineIndex} className={`break-words ${lineIndex === 0 || lineIndex === lines.length - 1 ? 'font-semibold' : ''}`}>{line}</p>)}
      </div>)}
      <p className="mt-5 text-right text-[9px]">{firstPage + index} / {firstPage + pages.length - 1}</p>
    </article>)}
  </section>;
}
