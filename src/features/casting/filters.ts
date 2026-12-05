import { recordKey } from '@/features/intake/record-labels';
import type { ActorProfile, Filters } from "./types";

export const initialFilters: Filters = { search: "", genders: [], statuses: [], minAge: 0, maxAge: 100, minHeight: 100, maxHeight: 230, minWeight: 0, maxWeight: 250, hasVideo: false };
export function matchesFilters(actor: ActorProfile, f: Filters) {
  const text = `${actor.fullName} ${actor.experienceText ?? ""} ${Object.values(actor.customFields).join(" ")}`.toLowerCase();
  const fields = Object.fromEntries(Object.entries(actor.customFields).map(([key,value]) => [recordKey(key),value]));
  const includes = (value: string | undefined, query: string | undefined) => !query?.trim() || (value ?? '').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const fee = actor.financials?.dayRate;
  if ((f.minFee !== undefined && f.minFee > 0 && (fee === undefined || fee < f.minFee)) || (f.maxFee !== undefined && (fee === undefined || fee > f.maxFee))) return false;
  if (!includes(actor.location,f.location) || !includes(`${fields['stuntSkills'] ?? ''} ${fields['Навыки'] ?? fields['Skills'] ?? ''} ${fields['instruments'] ?? ''}`,f.skills) || !includes(fields['languages'],f.languages) || !includes(fields['eyeColor'],f.eyeColor) || !includes(fields['hairColor'],f.hairColor)) return false;
  if (f.travelReady && !actor.logistics?.readyForExpeditions) return false;
  if (f.hasAtlas && !actor.mimicryAtlas?.length) return false;
  const weightActive = f.minWeight > 0 || f.maxWeight < 250;
  return text.includes(f.search.toLowerCase()) && (!f.genders.length || f.genders.includes(actor.gender)) && (!f.statuses.length || f.statuses.includes(actor.status)) && actor.age >= f.minAge && actor.age <= f.maxAge && actor.height >= f.minHeight && actor.height <= f.maxHeight && (!weightActive || (actor.weight !== undefined && actor.weight >= f.minWeight && actor.weight <= f.maxWeight)) && (!f.hasVideo || Boolean(actor.videoShowreelUrl));
}