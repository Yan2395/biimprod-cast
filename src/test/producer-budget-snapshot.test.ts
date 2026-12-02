import { describe, it, expect } from "vitest";
import { budgetSnapshotSchema, makeBudgetSnapshot, restoreBudgetActors } from "@/features/casting/producer/budget-snapshot";
import { calculateBudget, defaults } from "@/features/casting/producer/calculations";
import { useCastingStore } from "@/features/casting/store";

const base = useCastingStore.getState().actors[0];
if (!base) throw new Error("Actor fixture missing");
const actors = [{ ...base, status: "shortlist" as const, financials: { dayRate: 12500.75, overtimeHourlyRate: 2000, taxStatus: "gph" as const, buyoutRights: "" } }];
describe("Account budget persistence", () => {
  it.each(["rate", "fixed"] as const)("preserves %s pricing independently of the actor profile", mode => {
    const plans = { [base.id]: { costMode: mode, manualRate: 150000.75, manualFee: 2000000, shifts: 30 } };
    const saved = makeBudgetSnapshot(actors, "Проект", defaults, plans);
    const restored = budgetSnapshotSchema.parse(JSON.parse(JSON.stringify(saved)));
    expect(restored.plans[base.id]?.costMode).toBe(mode);
    expect(restored.plans[base.id]?.manualRate).toBe(150000.75);
    expect(restored.plans[base.id]?.manualFee).toBe(2000000);
    expect(restored.actors[0]?.financials.dayRate).toBe(12500.75);
    expect(calculateBudget(restoreBudgetActors(restored), restored.plans, restored.settings).grand).toBe(calculateBudget(actors, plans, defaults).grand);
  });
  it("restores exact financial inputs and total without the local actor database", () => {
    const settings = { ...defaults, productionBudget: 9000000 };
    const plans = { [base.id]: { shifts: 12, nightShifts: 2, overtimeHours: 1.5, prepDays: 1, expeditionDays: 3 } };
    const saved = makeBudgetSnapshot(actors, "Проект", settings, plans);
    const restored = budgetSnapshotSchema.parse(JSON.parse(JSON.stringify(saved)));
    expect(restored.settings.productionBudget).toBe(9000000);
    expect(restored.plans[base.id]?.shifts).toBe(12);
    expect(restoreBudgetActors(restored)[0]?.financials?.dayRate).toBe(12500.75);
    expect(calculateBudget(restoreBudgetActors(restored), restored.plans, restored.settings).grand).toBe(calculateBudget(actors, plans, settings).grand);
  });
  it("saves only calculation participants and no contacts or director notes", () => {
    const saved = makeBudgetSnapshot([...actors, { ...base, id: "rejected", status: "rejected" }], "Проект", defaults, {});
    expect(saved.actors.map(a => a.id)).toEqual([base.id]);
    expect(saved.actors[0]).not.toHaveProperty("contacts");
    expect(saved.actors[0]).not.toHaveProperty("directorNotes");
  });
  it("rejects invalid saved amounts before a database write", () => {
    const saved = makeBudgetSnapshot(actors, "Проект", defaults, {});
    expect(budgetSnapshotSchema.safeParse({ ...saved, settings: { ...saved.settings, productionBudget: -1 } }).success).toBe(false);
  });
});