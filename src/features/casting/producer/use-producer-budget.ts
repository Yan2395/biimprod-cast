import { useCastingStore } from '../store';
import { useCalc } from './calculator-store';
import { calculateBudget, type ActorPlan, type CalcSettings } from './calculations';
import type { ActorProfile } from '../types';

// Share the exact aggregate between calculator, summary and export consumers.
let cached: { actors: ActorProfile[]; plans: Record<string, ActorPlan>; settings: CalcSettings; budget: ReturnType<typeof calculateBudget> } | undefined;
export function producerBudget(actors: ActorProfile[], plans: Record<string, ActorPlan>, settings: CalcSettings) {
  if (!cached || cached.actors !== actors || cached.plans !== plans || cached.settings !== settings) {
    cached = { actors, plans, settings, budget: calculateBudget(actors, plans, settings) };
  }
  return cached.budget;
}
export function useProducerBudget() {
  const actors = useCastingStore(s => s.actors);
  const restoredActors = useCalc(s => s.budgetActors);
  const plans = useCalc(s => s.plans);
  const settings = useCalc(s => s.settings);
  return producerBudget(restoredActors ?? actors, plans, settings);
}
