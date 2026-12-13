import { formatAge } from '@/features/localization/plurals';
import { t } from '@/features/localization/locale';
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { appendBudgetPages } from "./pdf-budget-page";
import type { BudgetReport } from "./producer/budget-report";
import type { ActorProfile, PdfExportConfig } from "./types";

async function imageData(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null); reader.onerror = () => resolve(null); reader.readAsDataURL(blob); });
  } catch { return null; }
}

async function fontBase64(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Не удалось загрузить шрифт для PDF.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let index = 0; index < bytes.length; index += 8192) binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
  return btoa(binary);
}

export async function exportCastingPdf(actors: ActorProfile[], config: PdfExportConfig, budgetReport?: BudgetReport) {
  if (!actors.length) throw new Error("Сначала выберите хотя бы одного актёра.");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const [regularFont, boldFont] = await Promise.all([fontBase64("/fonts/DejaVuSans.ttf"), fontBase64("/fonts/DejaVuSans-Bold.ttf")]);
  pdf.addFileToVFS("DejaVuSans.ttf", regularFont); pdf.addFont("DejaVuSans.ttf", "DejaVuSans", "normal");
  pdf.addFileToVFS("DejaVuSans-Bold.ttf", boldFont); pdf.addFont("DejaVuSans-Bold.ttf", "DejaVuSans", "bold");
  const dark = config.colorTheme === "dark";
  const bg: [number, number, number] = dark ? [10, 15, 28] : [248, 248, 246];
  const fg: [number, number, number] = dark ? [232, 236, 242] : [25, 28, 35];
  const drawHeader = () => { pdf.setFillColor(...bg); pdf.rect(0, 0, 210, 297, "F"); pdf.setTextColor(...fg); pdf.setFont("DejaVuSans", "bold"); pdf.setFontSize(15); pdf.text(config.projectTitle || t("Кастинг-презентация"), 14, 14); pdf.setFont("DejaVuSans", "normal"); pdf.setFontSize(8); pdf.text([config.clientName, config.date].filter(Boolean).join(" / "), 14, 20); };
  if (config.layoutTemplate === "compact_table") {
    drawHeader(); let y = 31;
    for (const actor of actors) { if (y > 278) { pdf.addPage(); drawHeader(); y = 31; } pdf.setFont("DejaVuSans", "bold"); pdf.setFontSize(10); pdf.text(actor.fullName, 14, y); pdf.setFont("DejaVuSans", "normal"); pdf.setFontSize(8); const details = [config.visibleFields.showAge ? formatAge(actor.age) : "", config.visibleFields.showHeight ? `${actor.height} ${t("см")}` : "", config.visibleFields.showLocation ? actor.location : ""].filter(Boolean).join(" / "); pdf.text(details, 83, y); if (!config.externalMode && config.visibleFields.showContacts && actor.contacts.phone) pdf.text(actor.contacts.phone, 154, y); pdf.setDrawColor(90); pdf.line(14, y + 3, 196, y + 3); y += 11; }
  } else {
    const perPage = config.layoutTemplate === "hero_single" ? 1 : 4;
    for (let start = 0; start < actors.length; start += perPage) {
      if (start > 0) pdf.addPage(); drawHeader();
      const chunk = actors.slice(start, start + perPage);
      for (let i = 0; i < chunk.length; i++) {
        const actor = chunk[i]; if (!actor) continue;
        const hero = perPage === 1; const x = hero ? 22 : 14 + (i % 2) * 93; const y = hero ? 30 : 29 + Math.floor(i / 2) * 130; const w = hero ? 90 : 76; const h = hero ? 118 : 87;
        const photo = actor.primaryPhotoUrl ? await imageData(actor.primaryPhotoUrl) : null;
        if (photo) { try { pdf.addImage(photo, "JPEG", x, y, w, h, undefined, "FAST"); } catch { pdf.setFillColor(35, 45, 62); pdf.rect(x, y, w, h, "F"); } } else { pdf.setFillColor(35, 45, 62); pdf.rect(x, y, w, h, "F"); }
        const tx = hero ? 122 : x; const ty = hero ? 38 : y + h + 7; pdf.setTextColor(...fg); pdf.setFont("DejaVuSans", "bold"); pdf.setFontSize(hero ? 18 : 11); pdf.text(actor.fullName, tx, ty, { maxWidth: hero ? 70 : w }); pdf.setFont("DejaVuSans", "normal"); pdf.setFontSize(8); const details = [config.visibleFields.showAge ? formatAge(actor.age) : "", config.visibleFields.showHeight ? `${actor.height} ${t("см")}` : "", config.visibleFields.showLocation ? actor.location : ""].filter(Boolean).join(" / "); pdf.text(details, tx, ty + 7, { maxWidth: hero ? 70 : w });
        if (hero && config.visibleFields.showNotes && actor.directorNotes) pdf.text(actor.directorNotes, tx, ty + 17, { maxWidth: 68 });
        if (hero && !config.externalMode && config.visibleFields.showContacts && actor.contacts.phone) pdf.text(actor.contacts.phone, tx, ty + 31);
        if (hero && config.visibleFields.showQrCodeVideo && actor.videoShowreelUrl) { const qr = await QRCode.toDataURL(actor.videoShowreelUrl, { margin: 1 }); pdf.addImage(qr, "PNG", tx, 99, 35, 35); }
      }
    }
  }
  if (budgetReport) appendBudgetPages(pdf, config, budgetReport);
  pdf.save(`${(config.projectTitle || "кастинг").replace(/\s+/g, "-").toLowerCase()}.pdf`);
}