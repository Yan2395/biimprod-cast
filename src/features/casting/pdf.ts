import { formatAge } from "@/features/localization/plurals";
import { t } from "@/features/localization/locale";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { appendBudgetPages } from "./pdf-budget-page";
import type { BudgetReport } from "./producer/budget-report";
import type { ActorProfile, PdfExportConfig } from "./types";

type Rgb = [number, number, number];

const COMPACT_START_Y = 30;
const COMPACT_STEP_Y = 11;
const COMPACT_MAX_Y = 274;
const COMPACT_PER_PAGE = Math.floor((COMPACT_MAX_Y - COMPACT_START_Y) / COMPACT_STEP_Y) + 1;

function detectImageFormat(dataUrl: string): "JPEG" | "PNG" {
  return /^data:image\/jpe?g/i.test(dataUrl) ? "JPEG" : "PNG";
}

function clipText(text: string, maxChars: number): string {
  const clean = text.trim();
  return clean.length > maxChars ? `${clean.slice(0, maxChars - 1).trimEnd()}…` : clean;
}

function sanitizeFileName(title: string): string {
  const clean = (title || "casting-presentation")
    .replace(/[\\/:*?"<>|]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();
  return `${clean || "casting-presentation"}.pdf`;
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
  for (let index = 0; index < bytes.length; index += 8192) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
  }
  return btoa(binary);
}

export async function exportCastingPdf(
  actors: ActorProfile[],
  config: PdfExportConfig,
  budgetReport?: BudgetReport,
): Promise<void> {
  if (!actors.length) throw new Error(t("Сначала выберите хотя бы одного актёра."));

  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const [regularFont, boldFont] = await Promise.all([
    fontBase64("/fonts/DejaVuSans.ttf"),
    fontBase64("/fonts/DejaVuSans-Bold.ttf"),
  ]);

  pdf.addFileToVFS("DejaVuSans.ttf", regularFont);
  pdf.addFont("DejaVuSans.ttf", "DejaVuSans", "normal");
  pdf.addFileToVFS("DejaVuSans-Bold.ttf", boldFont);
  pdf.addFont("DejaVuSans-Bold.ttf", "DejaVuSans", "bold");

  const dark = config.colorTheme === "dark";
  const bg: Rgb = dark ? [11, 15, 25] :;
  const fg: Rgb = dark ? [235, 238, 245] :;
  const ruleColor: Rgb = dark ? [45, 55, 72] :;

  const logoData = config.logoUrl ? await imageData(config.logoUrl) : null;

  const perPage =
    config.layoutTemplate === "hero_single"
      ? 1
      : config.layoutTemplate === "compact_table"
        ? COMPACT_PER_PAGE
        : 4;
  const totalActorPages = Math.max(1, Math.ceil(actors.length / perPage));

  const drawHeaderAndFooter = (pageNum: number) => {
    pdf.setFillColor(...bg);
    pdf.rect(0, 0, 210, 297, "F");

    let titleX = 15;
    if (logoData) {
      try {
        pdf.addImage(logoData, detectImageFormat(logoData), 15, 8.5, 9, 9, undefined, "FAST");
        titleX = 27;
      } catch {
        // Fallback gracefully if image format is unsupported
      }
    }

    pdf.setTextColor(...fg);
    pdf.setFont("DejaVuSans", "bold");
    pdf.setFontSize(11);
    pdf.text((config.projectTitle || "CASTING PRESENTATION").toUpperCase(), titleX, 14, { maxWidth: 68 });

    pdf.setFont("DejaVuSans", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(120, 120, 120);
    pdf.text("CASTING PRESENTATION", titleX, 18);
    pdf.text("CONFIDENTIAL — CASTING DEPARTMENT", 105, 15, { align: "center" });

    const studioBadge = (config.clientName || config.agencyName || config.projectTitle || "").toUpperCase();
    pdf.text(`PAGE ${pageNum} OF ${totalActorPages}${studioBadge ? ` · ${studioBadge}` : ""}`, 195, 15, {
      align: "right",
    });

    pdf.setDrawColor(...ruleColor);
    pdf.line(15, 21, 195, 21);

    pdf.setFontSize(6.5);
    pdf.setTextColor(130, 130, 130);
    const copyrightOwner =
      [config.clientName, config.agencyName].filter(Boolean).join(" · ") ||
      (config.projectTitle ? `${config.projectTitle.toUpperCase()} PRODUCTION` : "CASTING DEPARTMENT");

    pdf.text(`© ${new Date().getFullYear()} ${copyrightOwner}`, 15, 288);
    pdf.text("FOR CASTING REVIEW ONLY · STRICTLY CONFIDENTIAL", 105, 288, { align: "center" });
    pdf.text("ALL RIGHTS RESERVED", 195, 288, { align: "right" });
    pdf.line(15, 284, 195, 284);
  };

  if (config.layoutTemplate === "compact_table") {
    drawHeaderAndFooter(1);
    let y = COMPACT_START_Y;
    let currentPage = 1;

    for (const actor of actors) {
      if (y > COMPACT_MAX_Y) {
        pdf.addPage();
        currentPage += 1;
        drawHeaderAndFooter(currentPage);
        y = COMPACT_START_Y;
      }

      pdf.setFont("DejaVuSans", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(...fg);
      pdf.text(actor.fullName, 15, y, { maxWidth: 66 });

      pdf.setFont("DejaVuSans", "normal");
      pdf.setFontSize(8);
      const details = [
        config.visibleFields.showAge ? formatAge(actor.age) : "",
        config.visibleFields.showHeight ? `${actor.height} ${t("см")}` : "",
        config.visibleFields.showLocation ? actor.location : "",
      ]
        .filter(Boolean)
        .join(" · ");
      pdf.text(details, 85, y, { maxWidth: 66 });

      if (!config.externalMode && config.visibleFields.showContacts && actor.contacts.phone) {
        pdf.text(actor.contacts.phone, 155, y, { maxWidth: 40 });
      }

      pdf.setDrawColor(...ruleColor);
      pdf.line(15, y + 3, 195, y + 3);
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
        const x = hero ? 22 : 15 + (i % 2) * 93;
        const y = hero ? 32 : 30 + Math.floor(i / 2) * 126;
        const w = hero ? 88 : 78;
        const h = hero ? 116 : 88;
        const maxTextW = hero ? 72 : w;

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

        const tx = hero ? 118 : x;
        const ty = hero ? 38 : y + h + 6;

        pdf.setTextColor(...fg);
        pdf.setFont("DejaVuSans", "bold");
        pdf.setFontSize(hero ? 16 : 10);
        const prefix = `${String(start + i + 1).padStart(2, "0")}. `;
        pdf.text(prefix + actor.fullName.toUpperCase(), tx, ty, { maxWidth: maxTextW });

        pdf.setFont("DejaVuSans", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(120, 120, 120);
        const details = [
          config.visibleFields.showAge ? formatAge(actor.age) : "",
          config.visibleFields.showHeight ? `${actor.height} ${t("см")}` : "",
          config.visibleFields.showLocation ? actor.location : "",
        ]
          .filter(Boolean)
          .join(" · ");
        pdf.text(details, tx, ty + 6, { maxWidth: maxTextW });

        if (!config.externalMode && config.visibleFields.showNotes && actor.directorNotes) {
          pdf.setFontSize(7.5);
          pdf.setTextColor(...fg);
          pdf.text(clipText(actor.directorNotes, hero ? 160 : 75), tx, ty + 12, { maxWidth: maxTextW });
        }

        if (!config.externalMode && config.visibleFields.showContacts) {
          const contact = [
            actor.contacts.phone,
            actor.dayRate > 0 ? `${actor.dayRate.toLocaleString("ru-RU")} ₸` : "",
          ]
            .filter(Boolean)
            .join(" · ");

          if (contact) {
            pdf.setFontSize(7.5);
            pdf.setTextColor(120, 120, 120);
            pdf.text(contact, tx, ty + (hero ? 26 : 19), { maxWidth: maxTextW });
          }
        }

        if (config.visibleFields.showQrCodeVideo && /^https?:\/\//i.test(actor.videoShowreelUrl)) {
          try {
            const qr = await QRCode.toDataURL(actor.videoShowreelUrl.trim(), { margin: 1 });
            const qx = hero ? tx : x + w - 18;
            const qy = hero ? 100 : y + h - 18;
            pdf.addImage(qr, "PNG", qx, qy, 16, 16);
          } catch {
            // Ignore invalid QR URL
          }
        }
      }
    }
  }

  if (budgetReport) {
    appendBudgetPages(pdf, config, budgetReport);
  }

  pdf.save(sanitizeFileName(config.projectTitle));
}
