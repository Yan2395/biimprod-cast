import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProducerCalculator, ProducerBudgetSummary } from "@/features/casting/producer/producer-calculator";
import { calculateBudget, defaults } from "@/features/casting/producer/calculations";
import { useCalc } from "@/features/casting/producer/calculator-store";
import { useCastingStore } from "@/features/casting/store";
import { BudgetCloudContext } from "@/features/casting/producer/budget-context";

const initial = useCastingStore.getState();
afterEach(() => { cleanup(); useCastingStore.setState(initial); useCalc.setState({ settings: defaults, plans: {} }); localStorage.clear(); });
describe("Producer link to actor database", () => {
  it("edits actor rates and plans, persists them and changes both budgets", () => {
    const actor = initial.actors[0]; if (!actor) throw new Error("Fixture missing");
    useCastingStore.setState({ actors: [{ ...actor, status: "shortlist" }] });
    useCalc.setState({ settings: defaults, plans: {} });
    render(<BudgetCloudContext.Provider value={{ userId: "test", status: "saved", message: "", retry: () => {}, signOut: async () => {} }}><ProducerBudgetSummary /><ProducerCalculator /></BudgetCloudContext.Provider>);
    const row = screen.getByRole("article", { name: `Смета: ${actor.fullName}` });
    fireEvent.click(within(row).getByRole('button', { name: `Детали расчёта: ${actor.fullName}` }));
    fireEvent.change(within(row).getByLabelText("Ставка за смену, ₸"), { target: { value: "12500,75" } });
    fireEvent.change(within(row).getByLabelText("Дневные смены (12 ч)"), { target: { value: "12" } });
    expect(useCastingStore.getState().actors[0]?.financials?.dayRate).toBe(12500.75);
    expect(useCalc.getState().plans[actor.id]?.shifts).toBe(12);
    const budget = calculateBudget(useCastingStore.getState().actors, useCalc.getState().plans, defaults);
    expect(budget.grand).toBeCloseTo((12500.75 * 12.5 * 1.1 + 12 * 7000 + 100000) * 1.07);
    const saved = JSON.parse(localStorage.getItem("casting-producer-calc-v1") ?? "{}");
    expect(saved.state.plans[actor.id].shifts).toBe(12);
    const casting = JSON.parse(localStorage.getItem("casting-director-workspace-v1") ?? "{}");
    expect(casting.state.actors[0].financials.dayRate).toBe(12500.75);
    expect(screen.getByLabelText("Итого смета").textContent).toBe(screen.getByRole("heading", { name: "Бюджет актёрского департамента" }).nextElementSibling?.textContent);
  });
  it("reads new imported actors without applying another actor's plan", () => {
    const actor = initial.actors[0]; if (!actor) throw new Error("Fixture missing");
    useCalc.getState().setPlan(actor.id, { shifts: 99 });
    useCastingStore.getState().replaceActors([{ ...actor, id: "imported", status: "audition", financials: { dayRate: 20000, overtimeHourlyRate: 2000, taxStatus: "self_employed", buyoutRights: "" } }], "Импорт");
    const budget = calculateBudget(useCastingStore.getState().actors, useCalc.getState().plans, defaults);
    expect(budget.rows[0]?.plan.shifts).toBe(10);
    expect(budget.fees).toBe(210000);
    expect(budget.grand).toBe(429070);
  });
  it("recalculates the visible department total as card statuses change", () => {
    const actor = initial.actors[0]; if (!actor) throw new Error("Fixture missing");
    useCastingStore.setState({ actors: [{ ...actor, status: "new", financials: { dayRate: 1000, overtimeHourlyRate: 0, taxStatus: "self_employed", buyoutRights: "" } }] });
    useCalc.setState({ budgetActors: null, settings: { ...defaults, agencyPct: 0, catering: 0, wardrobe: 0, contingencyPct: 0 }, plans: { [actor.id]: { shifts: 1, nightShifts: 0, overtimeHours: 0, prepDays: 0, expeditionDays: 0, costMode: "profile", manualRate: 0, manualFee: 0 } } });
    render(<ProducerBudgetSummary />);
    const total = () => Number(screen.getByRole("heading", { name: "Бюджет актёрского департамента" }).nextElementSibling?.textContent?.replace(/[^0-9]/g, ""));
    expect(total()).toBe(0);
    act(() => useCastingStore.getState().setStatus(actor.id, "shortlist"));
    expect(total()).toBe(1000);
    act(() => useCastingStore.getState().setStatus(actor.id, "audition"));
    expect(total()).toBe(1000);
    act(() => useCastingStore.getState().setStatus(actor.id, "rejected"));
    expect(total()).toBe(0);
    act(() => useCastingStore.getState().setStatus(actor.id, "shortlist"));
    expect(total()).toBe(1000);
    act(() => useCastingStore.getState().setStatus(actor.id, "new"));
    expect(total()).toBe(0);
  });
});