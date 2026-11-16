import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LogisticsPanel, BudgetWidget } from "@/features/casting/logistics/logistics-panel";
import { CharacterBreakdown } from "@/features/casting/breakdown/character-breakdown";
import { useCastingStore } from "@/features/casting/store";

const initial = useCastingStore.getState();
afterEach(() => { cleanup(); useCastingStore.setState(initial); });

function enter(label: string, value: string) {
  const input = screen.getByLabelText(label) as HTMLInputElement;
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "" } });
  expect(input.value).toBe("");
  fireEvent.change(input, { target: { value } });
  return input;
}

describe("Numeric entry across casting screens", () => {
  it.each([false, true])("lets actor weight be replaced without restoring its old value (paper=%s)", (paper) => {
    function Profile() {
      const actor = useCastingStore(s => s.actors[0]);
      return actor ? <LogisticsPanel actor={actor} paper={paper} /> : null;
    }
    render(<Profile />);
    expect(enter("Вес, кг", "72.5").value).toBe("72.5");
    expect(useCastingStore.getState().actors[0]?.weight).toBe(72.5);
  });

  it("preserves decimal actor rates during entry", () => {
    function Profile() {
      const actor = useCastingStore(s => s.actors[0]);
      return actor ? <LogisticsPanel actor={actor} /> : null;
    }
    render(<Profile />);
    enter("Ставка за смену 12 ч, ₸", "10000,75");
    enter("Переработка, ₸/час", "1500,5");
    expect(useCastingStore.getState().actors[0]?.financials?.dayRate).toBe(10000.75);
    expect(useCastingStore.getState().actors[0]?.financials?.overtimeHourlyRate).toBe(1500.5);
  });

  it("lets budget shifts and overtime be cleared and replaced", () => {
    render(<BudgetWidget />);
    enter("Смен", "12");
    enter("Часов переработки на актёра", "1,5");
    expect(useCastingStore.getState().budgetShifts).toBe(12);
    expect(useCastingStore.getState().budgetOvertime).toBe(1.5);
  });

  it("lets both ends of role age and height ranges be replaced", () => {
    useCastingStore.setState({ roles: [{ id: "numeric-test", title: "Тест", description: "", targetAgeRange: [18, 60], targetHeightRange: [150, 200] }] });
    render(<CharacterBreakdown actors={[]} onOpenActor={() => undefined} />);
    enter("Возраст от", "25");
    enter("Возраст до", "45");
    enter("Рост от, см", "165");
    enter("Рост до, см", "195");
    expect(useCastingStore.getState().roles[0]?.targetAgeRange).toEqual([25, 45]);
    expect(useCastingStore.getState().roles[0]?.targetHeightRange).toEqual([165, 195]);
  });
});