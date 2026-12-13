import { budgetReportPages, type BudgetReport } from './producer/budget-report';
import type { PdfExportConfig } from './types';

export function BudgetPdfPreview({ report, config }: { report: BudgetReport; config: PdfExportConfig }) {
  return <section aria-label={report.title} className="mt-5 space-y-4">
    {budgetReportPages(report).map((blocks, index) => <article key={index} className="mx-auto min-h-[480px] max-w-[480px] break-before-page border border-border bg-preview p-5 text-preview-foreground shadow-xl">
      <h3 className="break-words text-sm font-semibold">{config.projectTitle}</h3>
      <p className="mb-4 mt-1 text-[10px]">{config.date} · {report.title} · {index + 1}</p>
      {blocks.map((lines, blockIndex) => <div key={blockIndex} className="break-inside-avoid border-b border-preview-line py-2 text-[9px] leading-relaxed">
        {lines.map((line, lineIndex) => <p key={lineIndex} className={`break-words ${lineIndex === 0 || lineIndex === lines.length - 1 ? 'font-semibold' : ''}`}>{line}</p>)}
      </div>)}
    </article>)}
  </section>;
}
