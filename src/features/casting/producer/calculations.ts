import { scenePlanSchema, type ScenePlan } from "../screenplay/schema";
import type { ActorProfile, TaxStatus } from "../types";

export type CostMode = "profile" | "rate" | "fixed";
export interface ActorPlan { shifts: number; nightShifts: number; overtimeHours: number; prepDays: number; expeditionDays: number; costMode: CostMode; manualRate: number; manualFee: number; screenplay?: ScenePlan | undefined }
export interface CalcSettings {
  nightCoef: number; prepRatio: number; perDiem: number; hotel: number; travel: number; catering: number;
  wardrobe: number; agencyPct: number; buyout: number; contingencyPct: number; productionBudget: number;
  gphNet: boolean; taxRates: Record<TaxStatus, number>; gphEmployerPct: number;
}
export const defaultPlan: ActorPlan = { shifts: 10, nightShifts: 0, overtimeHours: 0, prepDays: 1, expeditionDays: 0, costMode: "profile", manualRate: 0, manualFee: 0 };
export const defaults: CalcSettings = {
  nightCoef: 1.5, prepRatio: 0.5, perDiem: 15000, hotel: 30000, travel: 60000, catering: 7000, wardrobe: 100000,
  agencyPct: 10, buyout: 0, contingencyPct: 7, productionBudget: 0, gphNet: false, gphEmployerPct: 5,
  taxRates: { individual_entrepreneur: 4, self_employed: 4, gph: 22, llc: 16 },
};
const amount = (value: unknown, fallback = 0): number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER ? value : fallback;
export function normalizePlan(plan?: Partial<ActorPlan>): ActorPlan {
  const mode = plan?.costMode;
  const screenplay = scenePlanSchema.safeParse(plan?.screenplay);
  return { shifts: amount(plan?.shifts, 10), nightShifts: amount(plan?.nightShifts), overtimeHours: amount(plan?.overtimeHours), prepDays: amount(plan?.prepDays, 1), expeditionDays: amount(plan?.expeditionDays),
    costMode: mode === "rate" || mode === "fixed" ? mode : "profile", manualRate: amount(plan?.manualRate), manualFee: amount(plan?.manualFee), ...(screenplay.success ? { screenplay: screenplay.data } : {}) };
}
export function normalizeSettings(settings?: Partial<CalcSettings>): CalcSettings {
  const result = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof CalcSettings)[]) {
    if (key === "taxRates" || key === "gphNet") continue;
    result[key] = amount(settings?.[key], defaults[key]);
  }
  result.gphNet = typeof settings?.gphNet === "boolean" ? settings.gphNet : defaults.gphNet;
  result.taxRates = { ...defaults.taxRates };
  for (const key of Object.keys(result.taxRates) as TaxStatus[]) result.taxRates[key] = amount(settings?.taxRates?.[key], defaults.taxRates[key]);
  result.taxRates.gph = Math.min(99, result.taxRates.gph);
  return result;
}

/** Withholdings are part of gross fees, never a second budget expense. */
export function actorCost(actor: ActorProfile, inputPlan: Partial<ActorPlan>, inputSettings: CalcSettings) {
  const plan = normalizePlan(inputPlan); const s = normalizeSettings(inputSettings);
  const rate = plan.costMode === "rate" ? plan.manualRate : amount(actor.financials?.dayRate); const ot = amount(actor.financials?.overtimeHourlyRate);
  const tax = actor.financials?.taxStatus ?? "self_employed";
  const quotedFee = plan.costMode === "fixed" ? plan.manualFee : rate * (plan.shifts + s.nightCoef * plan.nightShifts + s.prepRatio * plan.prepDays) + ot * plan.overtimeHours;
  const r = (s.taxRates[tax] ?? 0) / 100;
  const gross = tax === "gph" && s.gphNet ? quotedFee / (1 - r) : quotedFee;
  const withheld = tax === "gph" ? gross * r : 0;
  const net = gross - withheld;
  const taxes = tax === "gph" ? gross * s.gphEmployerPct / 100 : tax === "llc" ? gross * r : 0;
  const logistics = plan.expeditionDays > 0 ? plan.expeditionDays * (s.perDiem + s.hotel) + s.travel : 0;
  const catering = (plan.shifts + plan.nightShifts) * s.catering;
  const agency = quotedFee * s.agencyPct / 100;
  return { fee: gross, gross, quotedFee, withheld, net, taxes, logistics, catering, agency, total: gross + taxes + logistics + catering + agency };
}

export function calculateBudget(actors: ActorProfile[], plans: Record<string, Partial<ActorPlan>>, inputSettings: CalcSettings) {
  const s = normalizeSettings(inputSettings);
  const rows = actors.filter(a => a.status === "shortlist" || a.status === "audition").map(a => {
    const plan = normalizePlan(plans[a.id]); return { a, plan, c: actorCost(a, plan, s) };
  });
  const sum = (key: keyof ReturnType<typeof actorCost>) => rows.reduce((total, row) => total + row.c[key], 0);
  const wardrobe = s.wardrobe * rows.length;
  const subtotal = sum("total") + wardrobe + s.buyout;
  const contingency = subtotal * s.contingencyPct / 100;
  return { rows, fees: sum("fee"), taxes: sum("taxes"), logistics: sum("logistics"), catering: sum("catering"), agency: sum("agency"), wardrobe, buyout: s.buyout, subtotal, contingency, grand: subtotal + contingency, totalShifts: rows.reduce((total, row) => total + row.plan.shifts + row.plan.nightShifts, 0) };
}