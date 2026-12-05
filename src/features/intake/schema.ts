import { fieldLabel, readableRecord } from './record-labels';
export type Lang = "kk" | "ru" | "en";

export interface IntakeForm {
  legalName: string; stageName: string; pronouns: string; dateOfBirth: string; playableAgeMin: string; playableAgeMax: string;
  city: string; country: string; phone: string; email: string; agentInfo: string; emergencyContact: string;
  units: "metric" | "imperial"; gender: string; ethnicity: string; height: string; heightIn: string; weight: string; eyeColor: string; hairColor: string;
  chest: string; waist: string; hips: string; shoeSize: string; jacketSize: string; tattoosOrScars: string;
  hairCut: boolean; hairDye: boolean; hairShave: boolean;
  unionStatus: string; instagram: string; showreelUrl: string; imdbUrl: string; education: string; filmography: string;
  languages: string; accents: string; stuntSkills: string; instruments: string; driverLicense: string; passportExpiry: string;
  unavailableDates: string; travelReady: boolean; intimacy: "none" | "simulated" | "partial" | "full"; intimacyNotes: string;
  signature: string; consent: boolean; primaryPhotoUrl: string; dayRate: string; mimicryAtlas: string;
}

export const emptyIntake: IntakeForm = {
  legalName: "", stageName: "", pronouns: "", dateOfBirth: "", playableAgeMin: "", playableAgeMax: "", city: "", country: "", phone: "", email: "", agentInfo: "", emergencyContact: "",
  units: "metric", gender: "", ethnicity: "", height: "", heightIn: "", weight: "", eyeColor: "", hairColor: "", chest: "", waist: "", hips: "", shoeSize: "", jacketSize: "", tattoosOrScars: "",
  hairCut: false, hairDye: false, hairShave: false, unionStatus: "non_union", instagram: "", showreelUrl: "", imdbUrl: "", education: "", filmography: "",
  languages: "", accents: "", stuntSkills: "", instruments: "", driverLicense: "", passportExpiry: "", unavailableDates: "", travelReady: false, intimacy: "none", intimacyNotes: "", signature: "", consent: false, primaryPhotoUrl: "", dayRate: "", mimicryAtlas: "[]",
};

export function normalizeInstagram(v: string): string {
  const s = v.trim(); if (!s) return "";
  const m = s.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  const handle = (m?.[1] ?? s.replace(/^@/, "")).replace(/[^A-Za-z0-9._]/g, "");
  return handle ? `https://instagram.com/${handle}` : "";
}
export const instagramHandle = (url: string) => url.replace(/^https:\/\/instagram\.com\//, "@");

const num = (v: string) => { const n = parseFloat(v.replace(",", ".")); return Number.isFinite(n) ? n : null; };

/** Flat record with invariant English keys — used for CSV, JSON and Google Sheets. */
export function toRecord(f: IntakeForm): Record<string, string | number | boolean | null> {
  const imperial = f.units === "imperial";
  const ft = num(f.height); const inch = num(f.heightIn) ?? 0; const w = num(f.weight);
  const heightCm = ft === null ? null : Math.round(imperial ? (ft * 12 + inch) * 2.54 : ft);
  const weightKg = w === null ? null : Math.round(imperial ? w * 0.4536 : w);
  return {
    submittedAt: new Date().toISOString(), fullName: f.legalName, stageName: f.stageName, pronouns: f.pronouns, dateOfBirth: f.dateOfBirth,
    playableAgeMin: num(f.playableAgeMin), playableAgeMax: num(f.playableAgeMax), city: f.city, country: f.country, phone: f.phone, email: f.email,
    agentInfo: f.agentInfo, emergencyContact: f.emergencyContact, gender: f.gender, ethnicity: f.ethnicity, heightCm, weightKg, eyeColor: f.eyeColor, hairColor: f.hairColor,
    "wardrobe.chest": f.chest, "wardrobe.waist": f.waist, "wardrobe.hips": f.hips, "wardrobe.shoeSize": f.shoeSize, "wardrobe.jacketSize": f.jacketSize, "wardrobe.tattoosOrScars": f.tattoosOrScars,
    "hair.cutAllowed": f.hairCut, "hair.dyeAllowed": f.hairDye, "hair.shaveAllowed": f.hairShave, unionStatus: f.unionStatus, instagramUrl: normalizeInstagram(f.instagram),
    showreelUrl: f.showreelUrl, imdbUrl: f.imdbUrl, education: f.education, filmography: f.filmography, languages: f.languages, accents: f.accents, stuntSkills: f.stuntSkills,
    instruments: f.instruments, driverLicense: f.driverLicense, passportExpiry: f.passportExpiry, unavailableDates: f.unavailableDates, travelReady: f.travelReady,
    intimacyBoundary: f.intimacy, intimacyNotes: f.intimacyNotes, signed: Boolean(f.signature), consent: f.consent,
    primaryPhotoUrl: f.primaryPhotoUrl, dayRate: num(f.dayRate), mimicryAtlas: f.mimicryAtlas,
  };
}

export const RECORD_KEYS = Object.keys(toRecord(emptyIntake));

export function toCsv(records: Record<string, unknown>[], lang: Lang = "en"): string {
  const esc = (v: unknown) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [RECORD_KEYS.map(k => esc(fieldLabel(k, lang))).join(","), ...records.map((r) => { const readable = readableRecord(r,lang); return RECORD_KEYS.map(k => esc(readable[fieldLabel(k,lang)])).join(","); })].join("\n");
}

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}
