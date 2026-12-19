import { fieldLabel, recordKey } from '@/features/intake/record-labels';
import { parseAtlas } from '@/features/intake/atlas';
import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { ActorGender, ActorProfile, ActorStatus } from "./types";

export const fieldAliases = {
  fullName: ["фио", "имя", "фамилия", "fullname", "full name", "actor name", "полное имя", "толық аты-жөні"],
  gender: ["пол", "gender", "sex", "жынысы"],
  age: ["возраст", "age", "лет"],
  weight: ["вес", "weight", "weightkg", "вес (кг)", "weight (kg)", "салмағы (кг)"],
  dateOfBirth: ["dateofbirth", "дата рождения", "date of birth", "туған күні"],
  height: ["heightcm", "рост", "height", "height (cm)", "height (cm)", "рост (см)", "бойы (см)"],
  location: ["город", "локация", "город проживания", "city", "location", "қала"],
  primaryPhotoUrl: ["primaryphotourl", "фото", "главное фото", "photo", "headshot", "ссылка на фото", "actor photo", "фотография актёра", "актёр фотосы"],
  videoShowreelUrl: ["видео", "видеовизитка", "шоурил", "video", "showreel", "showreelurl"],
  contacts: ["телефон", "контакты", "telegram", "связь", "phone", "телефон"],
  dayRate: ["ставка", "гонорар", "ставка за смену", "day rate", "rate", "dayrate", "actor fees (₸ / shift)", "гонорар актёра (₸ / смена)", "актёр гонорары (₸ / ауысым)"],
  shoeSize: ["размер обуви", "обувь", "shoe size", "wardrobe.shoesize", "аяқкиім өлшемі"],
  clothingSize: ["размер одежды", "одежда", "clothing size", "wardrobe.jacketsize", "киім өлшемі"],
} as const;

export type MappableField = keyof typeof fieldAliases;
export type ColumnMap = Partial<Record<MappableField, string>>;

const normalizeHeader = (value: string) => value.trim().toLocaleLowerCase("ru");

export function autoMapColumns(headers: string[]): ColumnMap {
  const result: ColumnMap = {};
  for (const [field, aliases] of Object.entries(fieldAliases) as [MappableField, readonly string[]][]) {
    const match = headers.find((header) => aliases.includes(normalizeHeader(header)));
    if (match) result[field] = match;
  }
  return result;
}

export async function parseActorFile(file: File): Promise<Record<string, unknown>[]> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !["csv", "xlsx", "xls"].includes(extension)) throw new Error("Поддерживаются только файлы CSV, XLSX и XLS.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Файл слишком большой. Максимальный размер — 15 МБ.");
  if (extension === "csv") {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, { header: true, skipEmptyLines: "greedy", transformHeader: (header) => header.trim() });
    if (parsed.errors.length) throw new Error(`Не удалось прочитать CSV: ${parsed.errors[0]?.message ?? "неизвестная ошибка"}`);
    return parsed.data;
  }
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error("В книге нет листов с данными.");
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error("Не удалось прочитать первый лист.");
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false });
}

export async function fetchGoogleSheet(url: string): Promise<Record<string, unknown>[]> {
  const match = url.trim().match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match?.[1]) throw new Error("Введите корректную публичную ссылку Google Таблиц.");
  const gid = new URL(url).hash.match(/gid=(\d+)/)?.[1] ?? "0";
  const response = await fetch(`https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv&gid=${gid}`);
  if (!response.ok) throw new Error("Не удалось загрузить таблицу. Проверьте, что доступ открыт по ссылке.");
  const parsed = Papa.parse<Record<string, unknown>>(await response.text(), { header: true, skipEmptyLines: "greedy", transformHeader: (header) => header.trim() });
  if (parsed.errors.length) throw new Error("Таблица загружена, но её формат не удалось распознать.");
  return parsed.data;
}

export function normalizeImageUrl(value: string): string {
  const id = value.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/)?.[1];
  return id ? `https://lh3.googleusercontent.com/d/${id}` : value;
}

export function normalizeVideoUrl(value: string): string {
  const drive = value.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1];
  if (drive) return `https://drive.google.com/file/d/${drive}/preview`;
  const youtube = value.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/)?.[1];
  return youtube ? `https://www.youtube.com/embed/${youtube}` : value;
}

const asText = (value: unknown) => String(value ?? "").trim();
const asNumber = (value: unknown, fallback: number) => (() => { const n = Number(asText(value).replace(/\s/g, "").replace(",", ".")); return asText(value) && Number.isFinite(n) ? n : fallback; })();
const asGender = (value: unknown): ActorGender => { const text = asText(value).toLowerCase(); return text.startsWith("м") || text === "male" || text === "ер" ? "male" : text.startsWith("ж") || text === "female" || text === "әйел" ? "female" : "other"; };
const asStatus = (value: unknown): ActorStatus => { const text = asText(value).toLowerCase(); return text.includes("шорт") ? "shortlist" : text.includes("проб") || text.includes("audition") ? "audition" : text.includes("откл") || text.includes("reject") ? "rejected" : "new"; };

export function parseDateOfBirth(value: string): Date | null {
  const text = value.trim();
  if (!text) return null;
  // Форматы YYYY-MM-DD или YYYY/MM/DD (из анкеты и Google Таблиц)
  const isoMatch = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch && isoMatch[1] && isoMatch[2] && isoMatch[3]) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    if (Number.isFinite(d.getTime())) return d;
  }
  // Форматы DD.MM.YYYY, DD/MM/YYYY или DD-MM-YYYY
  const ruMatch = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (ruMatch && ruMatch[1] && ruMatch[2] && ruMatch[3]) {
    const d = new Date(Number(ruMatch[3]), Number(ruMatch[2]) - 1, Number(ruMatch[1]));
    if (Number.isFinite(d.getTime())) return d;
  }
  const fallback = new Date(text);
  return Number.isFinite(fallback.getTime()) ? fallback : null;
}

export function calculateAge(dob: Date | string | null | undefined, now: Date = new Date()): number | null {
  if (!dob) return null;
  const d = typeof dob === "string" ? parseDateOfBirth(dob) : dob;
  if (!d || !Number.isFinite(d.getTime())) return null;
  let age = now.getFullYear() - d.getFullYear();
  const monthDiff = now.getMonth() - d.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d.getDate())) {
    age--;
  }
  return age >= 0 && age <= 120 ? age : null;
}

export function rowsToActors(rows: Record<string, unknown>[], mapping: ColumnMap): ActorProfile[] {
  const known = new Set(Object.values(mapping));
  return rows.map((sourceRow, index) => {
    const row = { ...sourceRow, ...Object.fromEntries(Object.entries(sourceRow).map(([key,value]) => [recordKey(key),value])) };
    const fullName = asText(mapping.fullName ? row[mapping.fullName] : "") || `Актёр ${index + 1}`;
    const contact = asText(mapping.contacts ? row[mapping.contacts] : "");
    const phone = contact.match(/\+?[\d\s()-]{7,}/)?.[0]?.trim();
    const image = normalizeImageUrl(asText(mapping.primaryPhotoUrl ? row[mapping.primaryPhotoUrl] : ""));
    const video = normalizeVideoUrl(asText(mapping.videoShowreelUrl ? row[mapping.videoShowreelUrl] : ""));
    const extras = Object.fromEntries(Object.entries(sourceRow).filter(([key, value]) => !known.has(key) && recordKey(key) !== "mimicryAtlas" && asText(value)).map(([key, value]) => [fieldLabel(key), asText(value)]));
    const rate = mapping.dayRate ? asNumber(row[mapping.dayRate], 0) : 0;
    const shoe = asText(mapping.shoeSize ? row[mapping.shoeSize] : ""); const cloth = asText(mapping.clothingSize ? row[mapping.clothingSize] : "");
    const weight = mapping.weight ? Number(asText(row[mapping.weight]).replace(",", ".")) : NaN;
       const rawDob = asText(mapping.dateOfBirth ? row[mapping.dateOfBirth] : "");
    const dob = parseDateOfBirth(rawDob);
    const computedAge = calculateAge(dob);
    const ageFromRow = mapping.age ? asNumber(row[mapping.age], 0) : 0;
    const finalAge = computedAge ?? (ageFromRow > 0 ? ageFromRow : 18);
        return {
      ...(Number.isFinite(weight) && weight > 0 ? {weight} : {}),
      ...(rawDob ? { dateOfBirth: rawDob } : {}),
      wardrobe: { ...(shoe ? { shoeSize: shoe } : {}), ...(cloth ? { clothingSize: cloth } : {}), hairModificationAllowed: false },
      financials: { dayRate: rate, overtimeHourlyRate: Math.round(rate / 10), taxStatus: "self_employed" as const, buyoutRights: "" },
      logistics: { cityOfOrigin: city, readyForExpeditions: ["true", "Yes", "Да", "Иә"].includes(asText(row["travelReady"])), unavailabilityDates: [] },
      id: `${fullName.toLowerCase().replace(/\W/g, "-")}-${index}`,
      fullName,
      gender: asGender(mapping.gender ? row[mapping.gender] : ""),
      age: finalAge,

? today.getFullYear() - dob.getFullYear() - (today.getMonth() < dob.getMonth() || (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate()) ? 1 : 0) : 18;
    const city = asText(mapping.location ? row[mapping.location] : "");
    return { ...(Number.isFinite(weight) && weight > 0 ? {weight} : {}), wardrobe: { ...(shoe ? { shoeSize: shoe } : {}), ...(cloth ? { clothingSize: cloth } : {}), hairModificationAllowed: false }, financials: { dayRate: rate, overtimeHourlyRate: Math.round(rate / 10), taxStatus: "self_employed" as const, buyoutRights: "" }, logistics: { cityOfOrigin: city, readyForExpeditions: ["true", "Yes", "Да", "Иә"].includes(asText(row["travelReady"])), unavailabilityDates: [] }, id: `${fullName.toLowerCase().replace(/\W/g, "-")}-${index}`, fullName, gender: asGender(mapping.gender ? row[mapping.gender] : ""), age: asNumber(mapping.age ? row[mapping.age] : "", birthAge), height: asNumber(mapping.height ? row[mapping.height] : "", 170), location: asText(mapping.location ? row[mapping.location] : "") || "Не указан", contacts: { ...(contact ? { rawText: contact } : {}), ...(phone ? { phone } : {}) }, primaryPhotoUrl: image, galleryPhotoUrls: [], mimicryAtlas: parseAtlas(asText(row["mimicryAtlas"])), ...(video ? { videoShowreelUrl: video } : {}), status: asStatus(row["Статус"] ?? row["status"]), rating: 0, directorNotes: "", customFields: extras, createdAt: Date.now() - index };
  });
}
