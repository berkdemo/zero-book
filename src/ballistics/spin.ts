/**
 * Spin drift. A spinning bullet flies a hair nose-right and walks to the right.
 * Miller's stability rule and Litz's fit for the drift. Both are published approximations.
 */
import { inchesToMeters } from "./units";

export interface SpinSpec {
  weightGr: number;
  diameterIn: number;
  /** Inches per turn, right-hand. */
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
  if (!(spec.twistIn > 0)) return 0;
  return inchesToMeters(1.25 * (stability(spec) + 1.2) * timeS ** 1.83);
}
