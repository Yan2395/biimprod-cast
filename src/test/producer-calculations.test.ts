import { describe, expect, it } from "vitest";
import { actorCost, calculateBudget, defaultPlan, defaults, normalizePlan, normalizeSettings } from "@/features/casting/producer/calculations";
import { demoActors } from "@/features/casting/data";
import type { TaxStatus } from "@/features/casting/types";

const base = demoActors[0];
if (!base) throw new Error("Actor fixture missing");
const actor = (taxStatus: TaxStatus) => ({ ...base, financials: { dayRate: 100000, overtimeHourlyRate: 10000, taxStatus, buyoutRights: "" } });
const plan = { shifts: 2, nightShifts: 1, prepDays: 1, overtimeHours: 1.5, expeditionDays: 2 };
const settings = { ...defaults, agencyPct: 10, catering: 7000, travel: 60000, perDiem: 15000, hotel: 30000 };
describe("Producer calculation rules", () => {
  it.each(["individual_entrepreneur", "self_employed"] as const)("does not add own taxes on top for %s", status => {
    const result = actorCost(actor(status), plan, settings);
    expect(result.fee).toBe(415000);
    expect(result.taxes).toBe(0);
    expect(result.logistics).toBe(150000);
    expect(result.catering).toBe(21000);
    expect(result.agency).toBe(41500);
    expect(result.total).toBe(627500);
  });
  it("adds LLC VAT on top", () => {
    const result = actorCost(actor("llc"), plan, settings);
    expect(result.taxes).toBe(66400);
    expect(result.total).toBe(693900);
  });
  it("counts GPH gross withholding once", () => {
    const result = actorCost(actor("gph"), plan, settings);
    expect(result.withheld).toBe(91300);
    expect(result.net).toBe(323700);
    expect(result.taxes).toBe(20750);
    expect(result.total).toBe(648250);
  });
  it("grosses up net GPH and reconciles all expense categories", () => {
    const result = actorCost(actor("gph"), plan, { ...settings, gphNet: true });
    expect(result.net).toBeCloseTo(415000);
    expect(result.gross).toBeCloseTo(532051.282051);
    expect(result.taxes).toBeCloseTo(26602.564103);
    expect(result.total).toBeCloseTo(771153.846154);
    expect(result.fee + result.taxes + result.logistics + result.catering + result.agency).toBe(result.total);
  });
  it("does not add transport for zero expedition days", () => {
    expect(actorCost(actor("self_employed"), { ...plan, expeditionDays: 0 }, settings).logistics).toBe(0);
  });
  it("includes shortlist and audition once and reconciles the shared summary", () => {
    const a = actor("self_employed");
    const result = calculateBudget([{ ...a, id: "a", status: "shortlist" }, { ...a, id: "b", status: "audition" }, { ...a, id: "c", status: "new" }, { ...a, id: "d", status: "rejected" }], { a: plan, b: plan }, { ...settings, buyout: 50000 });
    expect(result.rows).toHaveLength(2);
    expect(result.subtotal).toBe(1505000);
    expect(result.contingency).toBe(105350);
    expect(result.grand).toBe(1610350);
    expect(result.fees + result.taxes + result.logistics + result.catering + result.agency + result.wardrobe + result.buyout + result.contingency).toBe(result.grand);
  });
  it("keeps an empty actor budget at zero without configured project costs", () => {
    expect(calculateBudget([], {}, defaults).grand).toBe(0);
  });
  it("normalizes invalid saved values and prevents division by zero", () => {
    expect(normalizePlan({ shifts: NaN, nightShifts: -1 })).toEqual(defaultPlan);
    const normalized = normalizeSettings({ hotel: Infinity, taxRates: { ...defaults.taxRates, gph: 100 } });
    expect(normalized.hotel).toBe(30000);
    expect(normalized.taxRates.gph).toBe(99);
    expect(Number.isFinite(actorCost(actor("gph"), plan, { ...normalized, gphNet: true }).total)).toBe(true);
  });
});
describe("manual actor cost", () => {
  const actor = { id: "m", fullName: "M", status: "shortlist", financials: { dayRate: 100000, overtimeHourlyRate: 0, taxStatus: "individual_entrepreneur", buyoutRights: "" } } as unknown as import("../features/casting/types").ActorProfile;
  const base = { ...defaultPlan, shifts: 10, prepDays: 0 };
  const noExtras = { ...defaults, catering: 0, agencyPct: 0 };
  it("profile mode uses the questionnaire rate", () => { expect(actorCost(actor, base, noExtras).fee).toBe(1_000_000); });
  it("manual rate replaces the questionnaire rate", () => { expect(actorCost(actor, { ...base, costMode: "rate", manualRate: 150000 }, noExtras).fee).toBe(1_500_000); });
  it("fixed fee ignores shifts", () => { expect(actorCost(actor, { ...base, shifts: 30, costMode: "fixed", manualFee: 2_000_000 }, noExtras).fee).toBe(2_000_000); });
  it("old plans without a mode default to profile", () => { expect(normalizePlan({ shifts: 5 }).costMode).toBe("profile"); });
  it("fixed fee ignores night, preparation and overtime multipliers", () => {
    const result = actorCost(actor, { ...base, costMode: "fixed", manualFee: 2000000, nightShifts: 5, prepDays: 6, overtimeHours: 20 }, noExtras);
    expect(result.fee).toBe(2000000);
  });
});
