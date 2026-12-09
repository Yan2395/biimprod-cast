import { scenePlanSchema } from "../screenplay/schema";
import { z } from "zod";
import { normalizePlan, normalizeSettings, type ActorPlan } from "./calculations";
import type { ActorProfile } from "../types";

const number = z.number().finite().min(0).max(Number.MAX_SAFE_INTEGER);
const plan = z.object({ shifts: number, nightShifts: number, overtimeHours: number, prepDays: number, expeditionDays: number,
  costMode: z.enum(["profile", "rate", "fixed"]).default("profile"), manualRate: number.default(0), manualFee: number.default(0), screenplay: scenePlanSchema.optional() });
const settings = z.object({
  nightCoef: number, prepRatio: number, perDiem: number, hotel: number, travel: number, catering: number,
  wardrobe: number, agencyPct: number, buyout: number, contingencyPct: number, productionBudget: number,
  gphNet: z.boolean(), gphEmployerPct: number,
  taxRates: z.object({ individual_entrepreneur: number, self_employed: number, gph: number.max(99), llc: number }),
});
const actor = z.object({
  id: z.string().min(1).max(200), fullName: z.string().max(300), status: z.enum(["shortlist", "audition"]),
  financials: z.object({ dayRate: number, overtimeHourlyRate: number, taxStatus: z.enum(["individual_entrepreneur", "self_employed", "gph", "llc"]), buyoutRights: z.string().max(2000) }),
  readyForExpeditions: z.boolean(),
});
export const budgetSnapshotSchema = z.object({ version: z.literal(1), sourceName: z.string().max(1000), settings, plans: z.record(z.string().max(200), plan), actors: z.array(actor).max(10000) });
export type BudgetSnapshot = z.infer<typeof budgetSnapshotSchema>;

export function makeBudgetSnapshot(actors: ActorProfile[], sourceName: string, inputSettings: BudgetSnapshot["settings"], plans: Record<string, Partial<ActorPlan>>): BudgetSnapshot {
  const selected = actors.filter(a => a.status === "shortlist" || a.status === "audition");
  return budgetSnapshotSchema.parse({ version: 1, sourceName, settings: normalizeSettings(inputSettings),
    plans: Object.fromEntries(selected.map(a => [a.id, normalizePlan(plans[a.id])])),
    actors: selected.map(a => ({ id: a.id, fullName: a.fullName, status: a.status,
      financials: { dayRate: 0, overtimeHourlyRate: 0, taxStatus: "self_employed", buyoutRights: "", ...a.financials }, readyForExpeditions: a.logistics?.readyForExpeditions ?? false })),
  });
}
export function restoreBudgetActors(snapshot: BudgetSnapshot): ActorProfile[] {
  return snapshot.actors.map(a => ({ id: a.id, fullName: a.fullName, status: a.status, financials: a.financials,
    gender: "other", age: 0, height: 0, location: "", contacts: {}, primaryPhotoUrl: "", galleryPhotoUrls: [],
    rating: 0, directorNotes: "", customFields: {}, createdAt: 0,
    logistics: { cityOfOrigin: "", readyForExpeditions: a.readyForExpeditions, unavailabilityDates: [] },
  }));
}