import type { ActorProfile, Filters } from "./types";

export const initialFilters: Filters = { search: "", genders: [], statuses: [], minAge: 0, maxAge: 100, minHeight: 100, maxHeight: 230, minWeight: 0, maxWeight: 250, hasVideo: false };
export function matchesFilters(actor: ActorProfile, f: Filters) {
  const text = `${actor.fullName} ${actor.experienceText ?? ""} ${Object.values(actor.customFields).join(" ")}`.toLowerCase();
  const weightActive = f.minWeight > 0 || f.maxWeight < 250;
  return text.includes(f.search.toLowerCase()) && (!f.genders.length || f.genders.includes(actor.gender)) && (!f.statuses.length || f.statuses.includes(actor.status)) && actor.age >= f.minAge && actor.age <= f.maxAge && actor.height >= f.minHeight && actor.height <= f.maxHeight && (!weightActive || (actor.weight !== undefined && actor.weight >= f.minWeight && actor.weight <= f.maxWeight)) && (!f.hasVideo || Boolean(actor.videoShowreelUrl));
}