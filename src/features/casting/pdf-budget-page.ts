import type { jsPDF } from 'jspdf';
import type { PdfExportConfig } from './types';
import { budgetReportPages, type BudgetReport } from './producer/budget-report';

export function appendBudgetPages(pdf: jsPDF, config: PdfExportConfig, report: BudgetReport) {
  const dark = config.colorTheme === 'dark';
  const bg: [number, number, number] = dark ? [10, 15, 28] : [248, 248, 246];
  const fg: [number, number, number] = dark ? [232, 236, 242] : [25, 28, 35];
  for (const blocks of budgetReportPages(report)) {
    pdf.addPage();
    pdf.setFillColor(...bg); pdf.rect(0, 0, 210, 297, 'F');
    pdf.setTextColor(...fg); pdf.setFont('DejaVuSans', 'bold'); pdf.setFontSize(13);
    pdf.text(config.projectTitle || report.title, 14, 15, { maxWidth: 182 });
    pdf.setFont('DejaVuSans', 'normal'); pdf.setFontSize(9);
    pdf.text(`${config.date} · ${report.title}`, 14, 27);
    let y = 38;
    for (const lines of blocks) {
      for (let index = 0; index < lines.length; index++) {
        const line = lines[index]; if (line === undefined) continue;
        pdf.setFont('DejaVuSans', index === 0 || index === lines.length - 1 ? 'bold' : 'normal');
        pdf.setFontSize(8); pdf.text(line, 14, y); y += 4.5;
      }
      pdf.setDrawColor(...fg); pdf.line(14, y, 196, y); y += 9;
    }
  }
  // Number only opted-in documents: the original card export stays untouched.
  const count = pdf.getNumberOfPages();
  for (let page = 1; page <= count; page++) {
    pdf.setPage(page); pdf.setTextColor(...fg); pdf.setFont('DejaVuSans', 'normal'); pdf.setFontSize(8);
    pdf.text(`${page} / ${count}`, 196, 289, { align: 'right' });
  }
}
