import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaults, normalizePlan, normalizeSettings, type ActorPlan, type CalcSettings } from "./calculations";
import type { ActorProfile } from "../types";

interface CalcState {
  settings: CalcSettings; plans: Record<string, ActorPlan>;
  ownerId: string | null;
  budgetActors: ActorProfile[] | null;
  budgetSource: string | null;
  setSettings: (patch: Partial<CalcSettings>) => void;
  setPlan: (id: string, patch: Partial<ActorPlan>) => void;
}
export const useCalc = create<CalcState>()(persist((set) => ({
  settings: defaults, plans: {}, ownerId: null, budgetActors: null, budgetSource: null,
  setSettings: patch => set(state => ({ settings: normalizeSettings({ ...state.settings, ...patch }) })),
  setPlan: (id, patch) => set(state => ({ plans: { ...state.plans, [id]: normalizePlan({ ...normalizePlan(state.plans[id]), ...patch }) } })),
}), {
  name: "casting-producer-calc-v1",
  merge: (persisted, current) => {
    const saved = persisted && typeof persisted === "object" ? persisted as Partial<CalcState> : {};
    const plans = Object.fromEntries(Object.entries(saved.plans ?? {}).map(([id, plan]) => [id, normalizePlan(plan)]));
    return { ...current, settings: normalizeSettings(saved.settings), plans, ownerId: saved.ownerId ?? null, budgetActors: saved.budgetActors ?? null, budgetSource: saved.budgetSource ?? null };
  },
}));