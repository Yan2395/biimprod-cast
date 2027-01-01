import { fieldLabel, readableRecord } from './record-labels';
export type Lang = "kk" | "ru" | "en";

export interface IntakeForm {
  legalName: string; stageName: string; pronouns: string; dateOfBirth: string; playableAgeMin: string; playableAgeMax: string;
  city: string; country: string; citizenship: string; phone: string; email: string; hasAgent: boolean; agentInfo: string; emergencyContact: string;
  units: "metric" | "imperial"; gender: string; ethnicity: string; height: string; heightIn: string; weight: string; eyeColor: string; hairColor: string;
  hairLength: string; facialHair: string; chest: string; waist: string; hips: string; headCircumference: string; shoeSize: string; jacketSize: string; tattoosOrScars: string;
  piercingOrBraces: string; allergiesAndMedical: string; mediumShotUrl: string; fullBodyPhotoUrl: string;
  hairCut: boolean; hairDye: boolean; hairShave: boolean;
  unionStatus: string; instagram: string; tiktok: string; youtubeUrl: string; showreelUrl: string; portfolioUrl: string; imdbUrl: string; education: string; filmography: string; experienceCategories: string[];
  languages: string; languageKk: string; languageRu: string; languageEn: string; accents: string; skills: string[]; swimmingLevel: string; horseRidingLevel: string;
  stuntSkills: string; instruments: string; driverLicense: string; drivingTransmission: string; stuntDouble: string; skillsNotes: string; passportExpiry: string;
  parallelProjects: string; availableForFilming: string; travelScope: string; taxStatus: string; cateringAndRider: string;
  unavailableDates: string; travelReady: boolean; intimacy: "none" | "simulated" | "partial" | "full"; intimacyNotes: string;
  signature: string; consent: boolean; primaryPhotoUrl: string; dayRate: string; mimicryAtlas: string;
}

export const emptyIntake: IntakeForm = {
  legalName: "", stageName: "", pronouns: "", dateOfBirth: "", playableAgeMin: "", playableAgeMax: "", city: "", country: "", citizenship: "", phone: "", email: "", hasAgent: false, agentInfo: "", emergencyContact: "",
  units: "metric", gender: "", ethnicity: "", height: "", heightIn: "", weight: "", eyeColor: "", hairColor: "", hairLength: "", facialHair: "", chest: "", waist: "", hips: "", headCircumference: "", shoeSize: "", jacketSize: "", tattoosOrScars: "", piercingOrBraces: "", allergiesAndMedical: "", mediumShotUrl: "", fullBodyPhotoUrl: "",
  hairCut: false, hairDye: false, hairShave: false, unionStatus: "non_union", instagram: "", tiktok: "", youtubeUrl: "", showreelUrl: "", portfolioUrl: "", imdbUrl: "", education: "", filmography: "", experienceCategories: [],
  languages: "", languageKk: "", languageRu: "", languageEn: "", accents: "", skills: [], swimmingLevel: "", horseRidingLevel: "", stuntSkills: "", instruments: "", driverLicense: "", drivingTransmission: "", stuntDouble: "", skillsNotes: "", passportExpiry: "",
  parallelProjects: "", availableForFilming: "", travelScope: "", taxStatus: "", cateringAndRider: "", unavailableDates: "", travelReady: false, intimacy: "none", intimacyNotes: "", signature: "", consent: false, primaryPhotoUrl: "", dayRate: "", mimicryAtlas: "[]",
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
    citizenship: f.citizenship, hasAgent: f.hasAgent, hairLength: f.hairLength, facialHair: f.facialHair, headCircumference: num(f.headCircumference),
    piercingOrBraces: f.piercingOrBraces, allergiesAndMedical: f.allergiesAndMedical, mediumShotUrl: f.mediumShotUrl, fullBodyPhotoUrl: f.fullBodyPhotoUrl,
    tiktok: f.tiktok, youtubeUrl: f.youtubeUrl, portfolioUrl: f.portfolioUrl, experienceCategories: f.experienceCategories.join(", "),
    languageKk: f.languageKk, languageRu: f.languageRu, languageEn: f.languageEn, skills: f.skills.join(", "), swimmingLevel: f.swimmingLevel,
    horseRidingLevel: f.horseRidingLevel, drivingTransmission: f.drivingTransmission, stuntDouble: f.stuntDouble, skillsNotes: f.skillsNotes,
    parallelProjects: f.parallelProjects, travelScope: f.travelScope, availableForFilming: f.availableForFilming, taxStatus: f.taxStatus, cateringAndRider: f.cateringAndRider,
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
