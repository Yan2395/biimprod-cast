import { formatAge } from "@/features/localization/plurals";
import { t } from "@/features/localization/locale";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { appendBudgetPages } from "./pdf-budget-page";
import type { BudgetReport } from "./producer/budget-report";
import type { ActorProfile, PdfExportConfig } from "./types";

type Rgb = [number, number, number];
const PAGE_W = 210, PAGE_H = 297, MARGIN = 15;
const COMPACT_START_Y = 30, COMPACT_STEP_Y = 11, COMPACT_MAX_Y = 274;
const COMPACT_PER_PAGE = Math.floor((COMPACT_MAX_Y - COMPACT_START_Y) / COMPACT_STEP_Y) + 1;

const detectImageFormat = (dataUrl: string): "JPEG" | "PNG" =>
  /^data:image\/jpe?g/i.test(dataUrl) ? "JPEG" : "PNG";

const sanitizeFileName = (title: string): string => {
  const clean = (title || "casting-presentation").replace(/[\\/:*?"<>|]+/g, "").trim().replace(/\s+/g, "-").toLowerCase();
  return `${clean || "casting-presentation"}.pdf`;
};

function drawWrappedBlock(pdf: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number): number {
  const clean = text.trim();
  if (!clean || maxLines <= 0) return y;
  const lines = pdf.splitTextToSize(clean, maxWidth) as string[];
  const visible = lines.slice(0, maxLines);
  if (lines.length > maxLines) {
    const lastIdx = visible.length - 1;
    const lastLine = visible[lastIdx] ?? "";
    visible[lastIdx] = `${lastLine.slice(0, Math.max(0, lastLine.length - 1)).trimEnd()}...`;
  }
  pdf.text(visible, x, y);
  return y + visible.length * lineHeight;
}

async function imageData(url: string): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith("data:")) return url;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function fontBase64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(t("Не удалось загрузить шрифт для PDF."));
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export async function exportCastingPdf(actors: ActorProfile[], config: PdfExportConfig, budgetReport?: BudgetReport): Promise<void> {
  if (!actors.length) throw new Error(t("Сначала выберите хотя бы одного актёра."));
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const [regularFont, boldFont] = await Promise.all([fontBase64("/fonts/DejaVuSans.ttf"), fontBase64("/fonts/DejaVuSans-Bold.ttf")]);
  pdf.addFileToVFS("DejaVuSans.ttf", regularFont);
  pdf.addFont("DejaVuSans.ttf", "DejaVuSans", "normal");
  pdf.addFileToVFS("DejaVuSans-Bold.ttf", boldFont);
  pdf.addFont("DejaVuSans-Bold.ttf", "DejaVuSans", "bold");

  const dark = config.colorTheme === "dark";
  const minimal = config.colorTheme === "minimal";
  const bg: Rgb = dark ? [11, 15, 25] : minimal ? [255, 255, 255] :;
  const fg: Rgb = dark ? [235, 238, 245] :;
  const muted: Rgb = dark ? [148, 163, 184] :;
  const ruleColor: Rgb = dark ? [45, 55, 72] :;

  const logoData = config.logoUrl ? await imageData(config.logoUrl) : null;
  const perPage = config.layoutTemplate === "hero_single" ? 1 : config.layoutTemplate === "compact_table" ? COMPACT_PER_PAGE : 4;
  const totalActorPages = Math.max(1, Math.ceil(actors.length / perPage));

  const drawHeaderAndFooter = (pageNum: number) => {
    pdf.setFillColor(...bg);
    pdf.rect(0, 0, PAGE_W, PAGE_H, "F");
    let titleX = MARGIN;
    if (logoData) {
      try {
        pdf.addImage(logoData, detectImageFormat(logoData), MARGIN, 8.5, 9, 9, undefined, "FAST");
        titleX = 27;
      } catch {}
    }
    const maxTitleW = 72 - titleX;
    pdf.setTextColor(...fg);
    pdf.setFont("DejaVuSans", "bold");
    pdf.setFontSize(10.5);
    const titleText = (config.projectTitle || "CASTING PRESENTATION").toUpperCase();
    pdf.text((pdf.splitTextToSize(titleText, maxTitleW) as string[])[0] ?? titleText, titleX, 13.5);

    pdf.setFont("DejaVuSans", "normal");
    pdf.setFontSize(6.5);
    pdf.setTextColor(...muted);
    pdf.text("CASTING PRESENTATION", titleX, 17.5);
    pdf.text("CONFIDENTIAL - CASTING DEPARTMENT", PAGE_W / 2, 15, { align: "center" });

    const studioBadge = (config.clientName || config.agencyName || "").toUpperCase();
    const rightHeader = `PAGE ${pageNum} OF ${totalActorPages}${studioBadge ? ` · ${studioBadge}` : ""}`;
    pdf.text((pdf.splitTextToSize(rightHeader, 58) as string[])[0] ?? rightHeader, PAGE_W - MARGIN, 15, { align: "right" });
    pdf.setDrawColor(...ruleColor);
    pdf.line(MARGIN, 21, PAGE_W - MARGIN, 21);

    pdf.setFontSize(6.5);
    pdf.setTextColor(...muted);
    const owner = [config.clientName, config.agencyName].filter(Boolean).join(" · ") || (config.projectTitle ? `${config.projectTitle.toUpperCase()} PRODUCTION` : "CASTING DEPARTMENT");
    pdf.text((pdf.splitTextToSize(`© ${new Date().getFullYear()} ${owner}`, 62) as string[])[0] ?? "", MARGIN, 288);
    pdf.text("FOR CASTING REVIEW ONLY · STRICTLY CONFIDENTIAL", PAGE_W / 2, 288, { align: "center" });
    pdf.text("ALL RIGHTS RESERVED", PAGE_W - MARGIN, 288, { align: "right" });
    pdf.line(MARGIN, 284, PAGE_W - MARGIN, 284);
  };

  if (config.layoutTemplate === "compact_table") {
    drawHeaderAndFooter(1);
    let y = COMPACT_START_Y, currentPage = 1;
    for (let i = 0; i < actors.length; i += 1) {
      const actor = actors[i];
      if (!actor) continue;
      if (y > COMPACT_MAX_Y) {
        pdf.addPage();
        currentPage += 1;
        drawHeaderAndFooter(currentPage);
        y = COMPACT_START_Y;
      }
      pdf.setFont("DejaVuSans", "bold");
      pdf.setFontSize(9.5);
      pdf.setTextColor(...fg);
      const fullName = `${String(i + 1).padStart(2, "0")}. ${actor.fullName}`;
      pdf.text((pdf.splitTextToSize(fullName, 66) as string[])[0] ?? fullName, MARGIN, y);

      pdf.setFont("DejaVuSans", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...muted);
      const details = [config.visibleFields.showAge ? formatAge(actor.age) : "", config.visibleFields.showHeight ? `${actor.height} ${t("см")}` : "", config.visibleFields.showLocation ? actor.location : ""].filter(Boolean).join(" · ");
      pdf.text((pdf.splitTextToSize(details, 64) as string[])[0] ?? details, 84, y);

      if (!config.externalMode && config.visibleFields.showContacts && actor.contacts.phone) {
        pdf.text((pdf.splitTextToSize(actor.contacts.phone, 42) as string[])[0] ?? actor.contacts.phone, PAGE_W - MARGIN, y, { align: "right" });
      }
      pdf.setDrawColor(...ruleColor);
      pdf.line(MARGIN, y + 3, PAGE_W - MARGIN, y + 3);
      y += COMPACT_STEP_Y;
    }
  } else {
    for (let start = 0; start < actors.length; start += perPage) {
      const pageIndex = Math.floor(start / perPage) + 1;
      if (start > 0) pdf.addPage();
      drawHeaderAndFooter(pageIndex);

      const chunk = actors.slice(start, start + perPage);
      for (let i = 0; i < chunk.length; i += 1) {
        const actor = chunk[i];
        if (!actor) continue;
        const hero = perPage === 1;
        const x = hero ? 20 : MARGIN + (i % 2) * 93;
        const y = hero ? 32 : 28 + Math.floor(i / 2) * 127;
        const w = hero ? 86 : 87;
        const h = hero ? 114 : 84;
        const cardBottomLimit = hero ? 276 : y + 123;

        const photo = actor.primaryPhotoUrl ? await imageData(actor.primaryPhotoUrl) : null;
        if (photo) {
          try {
            pdf.addImage(photo, detectImageFormat(photo), x, y, w, h, undefined, "FAST");
          } catch {
            pdf.setFillColor(30, 40, 55);
            pdf.rect(x, y, w, h, "F");
          }
        } else {
          pdf.setFillColor(30, 40, 55);
          pdf.rect(x, y, w, h, "F");
        }

        const tx = hero ? 114 : x;
        const maxTextW = hero ? 76 : w;
        let cursorY = hero ? 38 : y + h + 5.5;

        pdf.setTextColor(...fg);
        pdf.setFont("DejaVuSans", "bold");
        pdf.setFontSize(hero ? 15 : 9.5);
        cursorY = drawWrappedBlock(pdf, `${String(start + i + 1).padStart(2, "0")}. ${actor.fullName.toUpperCase()}`, tx, cursorY, maxTextW, hero ? 6.2 : 4.2, hero ? 2 : 1) + 1;

        const details = [config.visibleFields.showAge ? formatAge(actor.age) : "", config.visibleFields.showHeight ? `${actor.height} ${t("см")}` : "", config.visibleFields.showLocation ? actor.location : ""].filter(Boolean).join(" · ");
        if (details) {
          pdf.setFont("DejaVuSans", "normal");
          pdf.setFontSize(hero ? 8.5 : 7.5);
          pdf.setTextColor(...muted);
          cursorY = drawWrappedBlock(pdf, details, tx, cursorY, maxTextW, hero ? 4.2 : 3.6, 1) + 1.2;
        }

        if (!config.externalMode && config.visibleFields.showNotes && actor.directorNotes) {
          pdf.setFont("DejaVuSans", "normal");
          pdf.setFontSize(hero ? 8 : 7);
          pdf.setTextColor(...fg);
          const notesLimitY = hero ? 102 : cardBottomLimit - 5;
          const availLines = Math.max(0, Math.floor((notesLimitY - cursorY) / (hero ? 4 : 3.3)));
          if (availLines > 0) {
            cursorY = drawWrappedBlock(pdf, actor.directorNotes, tx, cursorY, maxTextW, hero ? 4 : 3.3, Math.min(hero ? 10 : 2, availLines)) + 1.2;
          }
        }

        if (!config.externalMode && config.visibleFields.showContacts && cursorY <= cardBottomLimit) {
          const rawRate = actor.dayRate ?? (actor as { financials?: { dayRate?: number } }).financials?.dayRate ?? 0;
          const contact = [actor.contacts.phone, rawRate > 0 ? `${rawRate.toLocaleString("ru-RU")} ₸` : ""].filter(Boolean).join(" · ");
          if (contact) {
            pdf.setFont("DejaVuSans", "normal");
            pdf.setFontSize(hero ? 8 : 7);
            pdf.setTextColor(...muted);
            drawWrappedBlock(pdf, contact, tx, cursorY, maxTextW, 3.6, 1);
          }
        }

        const showreel = actor.videoShowreelUrl?.trim() ?? "";
        if (config.visibleFields.showQrCodeVideo && /^https?:\/\//i.test(showreel)) {
          try {
            const qr = await QRCode.toDataURL(showreel, { margin: 1 });
            const qrSize = hero ? 22 : 15;
            const qx = hero ? tx : x + w - qrSize - 1.5;
            const qy = hero ? 124 : y + h - qrSize - 1.5;
            pdf.setFillColor(255, 255, 255);
            pdf.rect(qx - 1, qy - 1, qrSize + 2, qrSize + 2, "F");
            pdf.addImage(qr, "PNG", qx, qy, qrSize, qrSize);
          } catch {}
        }
      }
    }
  }

  if (budgetReport) appendBudgetPages(pdf, config, budgetReport);
  pdf.save(sanitizeFileName(config.projectTitle));
}
