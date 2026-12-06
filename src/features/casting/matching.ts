import { localeCode } from '@/features/localization/locale';
import type { CastingRole } from "./pipeline";
import type { ActorProfile } from "./types";

/** Distance-decaying fit: 1 inside range, falls to 0 over `soft` units outside. */
function rangeFit(value: number, range: [number, number] | undefined, soft: number) {
  if (!range) return 1;
  const [lo, hi] = range;
  if (value >= lo && value <= hi) return 1;
  const d = value < lo ? lo - value : value - hi;
  return Math.max(0, 1 - d / soft);
}

/** Score 0–100 of how well an actor's metadata fits role constraints. */
export function scoreActorForRole(actor: ActorProfile, role: CastingRole): number {
  const gender = !role.targetGender || role.targetGender === "any" ? 1 : actor.gender === role.targetGender ? 1 : 0;
  const age = rangeFit(actor.age, role.targetAgeRange, 10);
  const height = rangeFit(actor.height, role.targetHeightRange, 15);
  const rating = Math.min(1, Math.max(0, actor.rating / 5));
  return Math.round(gender * (age * 50 + height * 35 + rating * 15));
}

export const formatKzt = (n: number) => `${new Intl.NumberFormat(localeCode(), { maximumFractionDigits: 0 }).format(Math.round(n))} ₸`;
