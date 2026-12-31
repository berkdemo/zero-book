/**
 * Spin drift. A spinning bullet flies a hair nose-right and walks to the right.
 * Miller's stability rule and Litz's fit for the drift. Both are published approximations.
 */
import { inchesToMeters, MPH_TO_MPS } from "./units";

export interface SpinSpec {
  weightGr: number;
  diameterIn: number;
  /** Inches per turn. Negative for a left-hand twist. */
  twistIn: number;
  muzzleMps: number;
}

/** Jacketed lead bullets of one shape family grow with weight over calibre squared. Within a few percent of measured lengths. */
export function bulletLengthIn(weightGr: number, diameterIn: number): number {
  return (6.8e-4 * weightGr) / diameterIn ** 2;
}

/** Miller gyroscopic stability. About 1.4 and above flies well. */
export function stability({ weightGr, diameterIn, twistIn, muzzleMps }: SpinSpec): number {
  const turn = twistIn / diameterIn;
  const long = bulletLengthIn(weightGr, diameterIn) / diameterIn;
  const base = (30 * weightGr) / (turn ** 2 * diameterIn ** 3 * long * (1 + long ** 2));
  return base * Math.cbrt(muzzleMps / 0.3048 / 2800);
}

/** Metres to the right after a flight of this many seconds. */
export function spinDriftM(spec: SpinSpec, timeS: number): number {
  if (!spec.twistIn || !Number.isFinite(spec.twistIn)) return 0;
  return Math.sign(spec.twistIn) * inchesToMeters(1.25 * (stability(spec) + 1.2) * timeS ** 1.83);
}

/**
 * Aerodynamic jump, radians, up positive. A crosswind at the muzzle tips the bullet as it leaves, which moves the hit up or down.
 * Litz's fit: 0.01 Sg - 0.0024 L + 0.032 MOA per mph, L in calibres. An approximation. `crossMps` is wind from the left.
 */
export function windJumpRad(spec: SpinSpec, crossMps: number): number {
  if (!spec.twistIn || !Number.isFinite(spec.twistIn)) return 0;
  const long = bulletLengthIn(spec.weightGr, spec.diameterIn) / spec.diameterIn;
  const perMph = 0.01 * stability(spec) - 0.0024 * long + 0.032;
  return (-Math.sign(spec.twistIn) * perMph * (crossMps / MPH_TO_MPS) * Math.PI) / 10800;
}
