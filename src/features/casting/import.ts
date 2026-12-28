import { fieldLabel, recordKey } from "@/features/intake/record-labels";
import { parseAtlas } from "@/features/intake/atlas";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { ActorGender, ActorProfile, ActorStatus } from "./types";

export const fieldAliases = {
  fullName: [
    "фио",
    "фио (полностью, как в документе)",
    "имя",
    "фамилия",
    "fullname",
    "full name",
    "actor name",
    "полное имя",
    "толық аты-жөні",
  ],
  gender: ["пол", "gender", "sex", "жынысы"],
  age: ["возраст", "игровой возраст", "age", "лет"],
  weight: ["вес", "weight", "weightkg", "вес (кг)", "weight (kg)", "салмағы (кг)"],
  dateOfBirth: ["dateofbirth", "дата рождения", "дата рождения( 19.09.1991)", "date of birth", "туған күні"],
  height: ["heightcm", "рост", "height", "height (cm)", "рост (см)", "бойы (см)"],
  location: ["город", "локация", "город проживания", "city", "location", "қала"],
  primaryPhotoUrl: [
    "primaryphotourl",
    "фото",
    "главное фото",
    "портрет",
    "портрет (анфас, нейтральное выражение, улыбка ) средний план (по пояс / до колен) полный рост (вся фигура)",
    "photo",
    "headshot",
    "ссылка на фото",
    "actor photo",
    "фотография актёра",
    "актёр фотосы",
  ],
  videoShowreelUrl: [
    "видео",
    "видеовизитка",
    "шоурил",
    "youtube",
    "youtube (видеовизитка / шоуreel проектов )",
    "video",
    "showreel",
    "showreelurl",
  ],
  contacts: ["телефон", "телефон (whatsapp)", "контакты", "telegram", "связь", "phone"],
  dayRate: [
    "ставка",
    "гонорар",
    "ставка за смену",
    "day rate",
    "rate",
    "dayrate",
    "actor fees (₸ / shift)",
    "гонорар актёра (₸ / смена)",
    "актёр гонорары (₸ / ауысым)",
  ],
  shoeSize: ["размер обуви", "обувь", "shoe size", "wardrobe.shoesize", "аяқкиім өлшемі"],
  clothingSize: [
    "размер одежды",
    "размер одежды (xs–xl или цифра)",
    "одежда",
    "clothing size",
    "wardrobe.jacketsize",
    "киім өлшемі",
  ],
} as const;

export type MappableField = keyof typeof fieldAliases;
export const MAPPABLE_FIELDS = Object.keys(fieldAliases) as MappableField[];
export type ColumnMap = Partial<Record<MappableField, string>>;

const normalizeHeader = (value: string) => value.replace(/\s+/g, " ").trim().toLocaleLowerCase("ru");
const PLACEHOLDER_RE = /^(нет|нету|не имеется|none|null|n\/a|-|—|\.+)$/i;

function isPlaceholder(text: string): boolean {
  const clean = text.trim();
  return !clean || PLACEHOLDER_RE.test(clean) || /^в процессе/i.test(clean) || /^направлю/i.test(clean);
}

export function autoMapColumns(headers: string[]): ColumnMap {
  const result: ColumnMap = {};
  const normalized = headers.map((raw) => ({ raw, norm: normalizeHeader(raw) }));

  for (const [field, aliases] of Object.entries(fieldAliases) as [MappableField, readonly string[]][]) {
    const exact = normalized.find((h) => aliases.includes(h.norm));
    if (exact) {
      result[field] = exact.raw;
      continue;
    }
    const partial = normalized.find((h) => aliases.some((alias) => alias.length >= 4 && h.norm.startsWith(alias)));
    if (partial) {
      result[field] = partial.raw;
    }
  }
  return result;
}

export async function parseActorFile(file: File): Promise<Record<string, unknown>[]> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !["csv", "xlsx", "xls"].includes(extension)) {
    throw new Error("Поддерживаются только файлы CSV, XLSX и XLS.");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Файл слишком большой. Максимальный размер — 15 МБ.");
  }
  if (extension === "csv") {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (header) => header.trim(),
    });
    if (parsed.errors.length && !parsed.data.length) {
      throw new Error(`Не удалось прочитать CSV: ${parsed.errors[0]?.message ?? "неизвестная ошибка"}`);
    }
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
  const trimmed = url.trim();
  const match = trimmed.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match?.[1]) {
    throw new Error("Введите корректную публичную ссылку Google Таблиц.");
  }

  const sheetId = match[1];
  const gid = trimmed.match(/[?#&]gid=(\d+)/)?.[1];
  const gidParam = gid ? `&gid=${gid}` : "";

  const endpoints = [
    `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv${gidParam}`,
    `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidParam}`,
  ];

  let csvText = "";
  let loaded = false;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint);
      if (!response.ok) continue;
      const text = await response.text();
      if (text.trimStart().startsWith("<!DOCTYPE") || text.trimStart().startsWith("<html")) {
        throw new Error("Таблица закрыта. Откройте доступ «Все, у кого есть ссылка — Читатель».");
      }
      csvText = text;
      loaded = true;
      break;
    } catch (err) {
      if (err instanceof Error && err.message.includes("Таблица закрыта")) throw err;
    }
  }

  if (!loaded) {
    throw new Error("Не удалось загрузить таблицу. Проверьте, что доступ открыт по ссылке.");
  }

  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length && !parsed.data.length) {
    throw new Error("Таблица загружена, но её формат не удалось распознать.");
  }

  return parsed.data.filter((row) => Object.values(row).some((val) => String(val ?? "").trim() !== ""));
}

export function normalizeImageUrl(value: string): string {
  const token = value.split(/[\s,;]+/).find((part) => /^https?:\/\//i.test(part)) ?? value.trim();
  if (isPlaceholder(token)) return "";
  const id = token.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([a-zA-Z0-9_-]+)/)?.[1];
  return id ? `https://lh3.googleusercontent.com/d/${id}` : token;
}

export function normalizeVideoUrl(value: string): string {
  const token = value.split(/[\s,;]+/).find((part) => /^https?:\/\//i.test(part)) ?? value.trim();
  if (isPlaceholder(token) || !/^https?:\/\//i.test(token)) return "";
  const drive = token.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1];
  if (drive) return `https://drive.google.com/file/d/${drive}/preview`;
  const youtube = token.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/)?.[1];
  return youtube ? `https://www.youtube.com/embed/${youtube}` : token;
}

const asText = (value: unknown) => String(value ?? "").trim();

const asNumber = (value: unknown, fallback: number): number => {
  const raw = asText(value).replace(",", ".");
  const match = raw.match(/\d+(?:\.\d+)?/);
  if (!match) return fallback;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : fallback;
};

function parseHeightCm(value: unknown, fallback: number): number {
  const n = asNumber(value, fallback);
  return n > 0 && n < 3 ? Math.round(n * 100) : Math.round(n);
}

const asGender = (value: unknown): ActorGender => {
  const text = asText(value).toLowerCase();
  return text.startsWith("м") || text === "male" || text === "ер"
    ? "male"
    : text.startsWith("ж") || text === "female" || text === "әйел"
      ? "female"
      : "other";
};

const asStatus = (value: unknown): ActorStatus => {
  const text = asText(value).toLowerCase();
  return text.includes("шорт")
    ? "shortlist"
    : text.includes("проб") || text.includes("audition")
      ? "audition"
      : text.includes("откл") || text.includes("reject")
        ? "rejected"
        : "new";
};

export function parseDateOfBirth(value: string): Date | null {
  const text = value
    .trim()
    .replace(/г\.?р\.?$/i, "")
    .trim();
  if (!text) return null;
  const isoMatch = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch?.[1] && isoMatch[2] && isoMatch[3]) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    if (Number.isFinite(d.getTime())) return d;
  }
  const ruMatch = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (ruMatch?.[1] && ruMatch[2] && ruMatch[3]) {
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
    const row = {
      ...sourceRow,
      ...Object.fromEntries(Object.entries(sourceRow).map(([key, value]) => [recordKey(key), value])),
    };
    const fullName = asText(mapping.fullName ? row[mapping.fullName] : "") || `Актёр ${index + 1}`;
    const contact = asText(mapping.contacts ? row[mapping.contacts] : "");
    const phone = contact.match(/\+?[\d\s()-]{7,}/)?.[0]?.trim();
    const image = normalizeImageUrl(asText(mapping.primaryPhotoUrl ? row[mapping.primaryPhotoUrl] : ""));
    const video = normalizeVideoUrl(asText(mapping.videoShowreelUrl ? row[mapping.videoShowreelUrl] : ""));

    const gallery = [asText(row["Средний план (по пояс / до колен)"]), asText(row["Полный рост (вся фигура)"])]
      .map(normalizeImageUrl)
      .filter((url) => Boolean(url) && url !== image);

    const extras = Object.fromEntries(
      Object.entries(sourceRow)
        .filter(([key, value]) => !known.has(key) && recordKey(key) !== "mimicryAtlas" && !isPlaceholder(asText(value)))
        .map(([key, value]) => [fieldLabel(key), asText(value)]),
    );

    const rate = mapping.dayRate ? asNumber(row[mapping.dayRate], 0) : 0;
    const shoe = asText(mapping.shoeSize ? row[mapping.shoeSize] : "");
    const cloth = asText(mapping.clothingSize ? row[mapping.clothingSize] : "");
    const weight = mapping.weight ? asNumber(row[mapping.weight], 0) : 0;
    const rawDob = asText(mapping.dateOfBirth ? row[mapping.dateOfBirth] : "");
    const dob = parseDateOfBirth(rawDob);
    const computedAge = calculateAge(dob);
    const ageFromRow = mapping.age ? asNumber(row[mapping.age], 0) : 0;
    const finalAge = computedAge ?? (ageFromRow > 0 ? Math.round(ageFromRow) : 18);
    const city = asText(mapping.location ? row[mapping.location] : "");

    return {
      ...(weight > 0 ? { weight } : {}),
      ...(rawDob ? { dateOfBirth: rawDob } : {}),
      wardrobe: {
        ...(shoe && !isPlaceholder(shoe) ? { shoeSize: shoe } : {}),
        ...(cloth && !isPlaceholder(cloth) ? { clothingSize: cloth } : {}),
        hairModificationAllowed: false,
      },
      financials: {
        dayRate: rate,
        overtimeHourlyRate: Math.round(rate / 10),
        taxStatus: "self_employed" as const,
        buyoutRights: "",
      },
      logistics: {
        cityOfOrigin: city,
        readyForExpeditions: ["true", "Yes", "Да", "Иә", "Международно", "По Казахстану"].some((v) =>
          asText(row["travelReady"] ?? row["Готовность к переезду / командировкам"]).includes(v),
        ),
        unavailabilityDates: [],
      },
      id: `${fullName.toLowerCase().replace(/\W/g, "-")}-${index}`,
      fullName,
      gender: asGender(mapping.gender ? row[mapping.gender] : ""),
      age: finalAge,
      height: parseHeightCm(mapping.height ? row[mapping.height] : "", 170),
      location: city || "Не указан",
      contacts: { ...(contact ? { rawText: contact } : {}), ...(phone ? { phone } : {}) },
      primaryPhotoUrl: image,
      galleryPhotoUrls: gallery,
      mimicryAtlas: parseAtlas(asText(row["mimicryAtlas"] ?? row["Атлас мимики (6–8 кадров)"])),
      ...(video ? { videoShowreelUrl: video } : {}),
      status: asStatus(row["Статус"] ?? row["status"]),
      rating: 0,
      directorNotes: "",
      customFields: extras,
      createdAt: Date.now() - index,
    };
  });
}
