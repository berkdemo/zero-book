/**
 * What the chosen kit does to the hold, the kick and the sound.
 * Everything is measured against the owner's own kit, which stays at exactly 1.
 */
import type { AmmoSpec, RifleProfile } from "../data/schema";
import type { GearLoadout, GearRifle, GearScope, GearSuppressor } from "../data/gear";

const LB = 0.45359;
const OZ = 0.02835;
/** Glass without a published weight counts as a middling 22 oz. */
const SCOPE_OZ = 22;
const BIPOD_OZ = 11;

/** Saint 6.7 lb, Whiskey3 14.8 oz, S44 360 g, MAG933 11 oz. */
const OWNER_KG = 6.7 * LB + 14.8 * OZ + 0.36 + BIPOD_OZ * OZ;
const OWNER_IMPULSE = impulse(55, 940);

/**
 * Peak level of a bare muzzle, dB. Middle of the ranges usually measured beside the muzzle, approximate.
 * The published figures in the catalogue are for the shot with the can on.
 */
const BARE_DB: Record<string, number> = {
  ".22 LR": 141,
  ".223 Rem / 5.56": 160,
  "6.5 Creedmoor": 163,
  ".308 Win": 163,
  ".300 Win Mag": 165,
  ".338 Lapua": 167,
  ".50 BMG": 169,
};
/** A typical rifle can, used where the maker publishes nothing. The S44 is one of these. */
const TYPICAL_DROP_DB = 25;

/** Momentum of bullet and gas, kg·m/s. The charge is worked back from the energy: 3.9 MJ/kg at 30 % efficiency. */
function impulse(grains: number, mps: number): number {
  const kg = grains * 0.0000647989;
  const charge = (0.5 * kg * mps * mps) / (3.9e6 * 0.3);
  return kg * mps + charge * 1250;
}

export function kitWeightKg(load: GearLoadout, rifle: GearRifle, scope: GearScope, can: GearSuppressor | null): number {
  return (
    rifle.weightLb * LB +
    (scope.weightOz ?? SCOPE_OZ) * OZ +
    (can ? (can.weightG ?? can.weightOz * 28.35) / 1000 : 0) +
    (load.bipodId ? BIPOD_OZ * OZ : 0)
  );
}

export function blastDb(caliber: string, can: GearSuppressor | null): number {
  const bare = BARE_DB[caliber] ?? 163;
  if (!can) return bare;
  return can.db?.[caliber] ?? bare - (can.reductionDb ?? TYPICAL_DROP_DB);
}

export function handlingOf(
  load: GearLoadout,
  rifle: GearRifle,
  scope: GearScope,
  can: GearSuppressor | null,
  ammo: AmmoSpec,
  extra = { addOz: 0, sway: 1, kick: 1, blastDb: 0 },
): Pick<RifleProfile, "swayFactor" | "kickFactor" | "weightKg" | "blastDb" | "manualAction"> {
  const weightKg = kitWeightKg(load, rifle, scope, can) + extra.addOz * OZ;
  const recoil = impulse(ammo.bulletWeightGr, ammo.muzzleVelocityMps) / weightKg / (OWNER_IMPULSE / OWNER_KG);
  return {
    weightKg,
    // A heavy rifle moves less under the same pulse and tremor.
    swayFactor: Math.max(0.7, Math.min(1.15, (OWNER_KG / weightKg) ** 0.3)) * extra.sway,
    // The free recoil of a .50 is far past what a screen can show, so the spread is pressed together.
    kickFactor: Math.max(0.35, Math.min(2.2, recoil ** 0.6 * extra.kick)),
    blastDb: blastDb(rifle.caliber, can) + extra.blastDb,
    manualAction: rifle.action === "bolt" || rifle.action === "straight-pull",
  };
}
