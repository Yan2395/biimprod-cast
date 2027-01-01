import { validAtlas } from './atlas';
import { z } from 'zod';
import type { IntakeForm } from './schema';
import { isPhotoValue, MAX_PHOTO_LENGTH } from './photo';
const date = /^\d{4}-\d{2}-\d{2}$/;
const positive = (s: string) => Number.isFinite(Number(s.replace(',', '.'))) && Number(s.replace(',', '.')) > 0;
export function invalidFields(f: IntakeForm, step: number): (keyof IntakeForm)[] {
  const errors: (keyof IntakeForm)[] = [];
  if (step === 0) {
    for (const key of ['legalName', 'city', 'phone'] as const) if (!f[key].trim()) errors.push(key);
    if (!z.string().email().safeParse(f.email).success) errors.push('email');
    if (!date.test(f.dateOfBirth) || !Number.isFinite(Date.parse(f.dateOfBirth)) || f.dateOfBirth > new Date().toISOString().slice(0, 10)) errors.push('dateOfBirth');
    if ((f.playableAgeMin && !/^\d+$/.test(f.playableAgeMin)) || (f.playableAgeMax && !/^\d+$/.test(f.playableAgeMax)) || (f.playableAgeMin && f.playableAgeMax && Number(f.playableAgeMin) > Number(f.playableAgeMax))) errors.push('playableAgeMin', 'playableAgeMax');
  }
  if (step === 1) {
    if (!positive(f.height)) errors.push('height');
    if (!positive(f.weight)) errors.push('weight');
    if (f.units === 'imperial' && (Number(f.heightIn) < 0 || Number(f.heightIn) >= 12)) errors.push('heightIn');
    for (const key of ['mediumShotUrl', 'fullBodyPhotoUrl'] as const) if (!isPhotoValue(f[key])) errors.push(key);
  }
  if (step === 2) {
    for (const key of ['showreelUrl', 'imdbUrl', 'youtubeUrl', 'portfolioUrl'] as const) if (f[key] && !/^https?:\/\//.test(f[key])) errors.push(key);
    if (!validAtlas(f.mimicryAtlas)) errors.push('mimicryAtlas');
    if (!isPhotoValue(f.primaryPhotoUrl)) errors.push('primaryPhotoUrl');
  }
  if (step === 4 && f.dayRate && (!Number.isFinite(Number(f.dayRate.replace(',', '.'))) || Number(f.dayRate.replace(',', '.')) < 0)) errors.push('dayRate');
  if (step === 4) {
    if (!f.signature.startsWith('data:image/png;base64,')) errors.push('signature');
    if (!f.consent) errors.push('consent');
  }
  return errors;
}
export const intakeInput = z.object({
  legalName: z.string().min(1), stageName: z.string(), pronouns: z.string(), dateOfBirth: z.string(), playableAgeMin: z.string(), playableAgeMax: z.string(), city: z.string(), country: z.string(), citizenship: z.string(), phone: z.string(), email: z.string(), hasAgent: z.boolean(), agentInfo: z.string(), emergencyContact: z.string(), units: z.enum(['metric', 'imperial']), gender: z.string(), ethnicity: z.string(), height: z.string(), heightIn: z.string(), weight: z.string(), eyeColor: z.string(), hairColor: z.string(), hairLength: z.string(), facialHair: z.string(), chest: z.string(), waist: z.string(), hips: z.string(), headCircumference: z.string(), shoeSize: z.string(), jacketSize: z.string(), tattoosOrScars: z.string(), piercingOrBraces: z.string(), allergiesAndMedical: z.string(), mediumShotUrl: z.string().max(MAX_PHOTO_LENGTH), fullBodyPhotoUrl: z.string().max(MAX_PHOTO_LENGTH), hairCut: z.boolean(), hairDye: z.boolean(), hairShave: z.boolean(), unionStatus: z.string(), instagram: z.string(), tiktok: z.string(), youtubeUrl: z.string(), showreelUrl: z.string(), portfolioUrl: z.string(), imdbUrl: z.string(), education: z.string(), filmography: z.string(), experienceCategories: z.array(z.string()).max(8), languages: z.string(), languageKk: z.string(), languageRu: z.string(), languageEn: z.string(), accents: z.string(), skills: z.array(z.string()).max(8), swimmingLevel: z.string(), horseRidingLevel: z.string(), stuntSkills: z.string(), instruments: z.string(), driverLicense: z.string(), drivingTransmission: z.string(), stuntDouble: z.string(), skillsNotes: z.string(), passportExpiry: z.string(), parallelProjects: z.string(), availableForFilming: z.string(), travelScope: z.string(), taxStatus: z.string(), cateringAndRider: z.string(), unavailableDates: z.string(), travelReady: z.boolean(), intimacy: z.enum(['none', 'simulated', 'partial', 'full']), intimacyNotes: z.string(), signature: z.string().max(200000), consent: z.boolean(), dayRate: z.string().max(30), mimicryAtlas: z.string().max(45000), primaryPhotoUrl: z.string().max(MAX_PHOTO_LENGTH),
}).superRefine((f, ctx) => {
  for (let i = 0; i < 5; i++) for (const key of invalidFields(f, i)) ctx.addIssue({ code: 'custom', path: [key], message: 'Invalid field' });
  for (const [key, value] of Object.entries(f)) if (typeof value === 'string' && !['signature', 'primaryPhotoUrl', 'mimicryAtlas', 'mediumShotUrl', 'fullBodyPhotoUrl'].includes(key) && value.length > 5000) ctx.addIssue({ code: 'custom', path: [key], message: 'Too long' });
});
