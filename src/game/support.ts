import type { Position } from "../data/schema";
import { supportById, type GearLoadout } from "../data/gear";

export interface SupportGear {
  bipod: boolean;
  rearBag: boolean;
  sling: boolean;
}

export const NO_SUPPORT: SupportGear = { bipod: false, rearBag: false, sling: false };

/** Height the position wants from the front support, inches. Approximate teaching bands. */
export function wantedHeightIn(position: Position): { min: number; max: number } {
  if (position === "prone") return { min: 6, max: 11 };
  if (position === "sitting") return { min: 12, max: 20 };
  if (position === "kneeling") return { min: 16, max: 28 };
  if (position === "standing") return { min: 36, max: 62 };
  if (position === "barricade") return { min: 8, max: 24 };
  return { min: 6, max: 12 };
}

export function heightFits(load: GearLoadout, position: Position): boolean {
  const support = supportById(load.bipodId);
  if (!support) return position === "bench";
  const want = wantedHeightIn(position);
  const h = Math.min(support.maxHeightIn, Math.max(support.minHeightIn, load.legHeightIn));
  return h >= want.min && h <= want.max && support.maxHeightIn >= want.min;
}

/** Rifle cant left after the bipod tilt is used against uneven ground. */
export function residualCantDeg(load: GearLoadout): number {
  return load.groundCantDeg - load.bipodCantDeg;
}

/**
 * Multiplier on shooter wobble. Below 1 is steadier.
 * Weight, height match, loading, feet and surface are teaching approximations.
 */
export function supportFactor(position: Position, gear: SupportGear, load?: GearLoadout): number {
  let f = 1;
  const front = load ? supportById(load.bipodId) : null;
  if ((gear.bipod || front) && (position === "prone" || position === "bench" || position === "barricade" || position === "sitting")) {
    f *= 0.62;
  }
  if (front) {
    if (front.weightOz > 18) f *= 0.94;
    if (front.weightOz < 7) f *= 1.08;
    if (load && !heightFits(load, position)) f *= 1.45;
    if (load && !load.bipodLoaded) f *= 1.18;
    if (load) f *= footFactor(load);
  }
  if (gear.rearBag && (position === "bench" || position === "prone")) f *= 0.7;
  if (gear.sling && (position === "sitting" || position === "kneeling" || position === "standing" || position === "prone")) {
    f *= 0.74;
  }
  return f;
}

function footFactor(load: GearLoadout): number {
  if (load.surface === "bench") return load.feet === "rubber" ? 0.96 : 1.12;
  if (load.surface === "dirt" || load.surface === "grass") return load.feet === "spike" ? 0.94 : 1.08;
  return 1;
}

/** Extra vertical scatter when the bipod is not loaded the same way each shot. Metres-scale MOA. */
export function loadSpreadMoa(load: GearLoadout): number {
  return load.bipodId && !load.bipodLoaded ? 0.35 : 0.04;
}
