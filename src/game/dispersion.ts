/** Box–Muller gaussian. */
export function gauss(rng: () => number = Math.random): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A bell curve without the absurd ends: nothing beyond four standard deviations. */
export function bell(rng: () => number = Math.random): number {
  return Math.max(-4, Math.min(4, gauss(rng)));
}

export interface DispersionSpec {
  /** Rifle + ammo, MOA extreme-ish 1-sigma */
  rifleMoa: number;
  /** Shooter wobble, MOA 1-sigma */
  shooterMoa: number;
}

export const BENCH_DISPERSION: DispersionSpec = { rifleMoa: 0.28, shooterMoa: 0.18 };

export function sampleDispersionM(
  rangeM: number,
  spec: DispersionSpec = BENCH_DISPERSION,
  rng: () => number = Math.random,
): { xM: number; yM: number } {
  const sigmaMoa = Math.hypot(spec.rifleMoa, spec.shooterMoa);
  const sigmaRad = (sigmaMoa * Math.PI) / (180 * 60);
  const sigmaM = Math.tan(sigmaRad) * rangeM;
  return { xM: bell(rng) * sigmaM, yM: bell(rng) * sigmaM };
}

export function groupCentre(shots: { xM: number; yM: number }[]): { xM: number; yM: number } {
  if (!shots.length) return { xM: 0, yM: 0 };
  const xM = shots.reduce((s, p) => s + p.xM, 0) / shots.length;
  const yM = shots.reduce((s, p) => s + p.yM, 0) / shots.length;
  return { xM, yM };
}

/** Reticle error below this size is normal wobble, and a group already averages it. */
const HOLD_ERROR_MOA = 0.7;

/**
 * The part of the group error that the turrets own: impact against where the reticle was, not against
 * the target centre. Dialling out a hold error would spoil a good zero.
 */
export function turretError(
  shots: { xM: number; yM: number; aimM?: { xM: number; yM: number } }[],
  rangeM: number,
): { xM: number; yM: number; heldOff: boolean } {
  const centre = groupCentre(shots);
  const hold = groupCentre(shots.map((s) => s.aimM ?? { xM: 0, yM: 0 }));
  const heldOff = Math.atan2(Math.hypot(hold.xM, hold.yM), rangeM) * (10800 / Math.PI) >= HOLD_ERROR_MOA;
  return heldOff ? { xM: centre.xM - hold.xM, yM: centre.yM - hold.yM, heldOff } : { ...centre, heldOff };
}

export function extremeSpreadM(shots: { xM: number; yM: number }[]): number {
  let max = 0;
  for (let i = 0; i < shots.length; i++) {
    for (let j = i + 1; j < shots.length; j++) {
      max = Math.max(max, Math.hypot(shots[i].xM - shots[j].xM, shots[i].yM - shots[j].yM));
    }
  }
  return max;
}

/** Size of a group three ways. The deviations need three shots before they say anything. */
export function groupStats(shots: { xM: number; yM: number }[]): { spreadM: number; radiusM: number; sdXM: number | null; sdYM: number | null } {
  const c = groupCentre(shots);
  const sd = (k: "xM" | "yM") => (shots.length < 3 ? null : Math.sqrt(shots.reduce((n, s) => n + (s[k] - c[k]) ** 2, 0) / (shots.length - 1)));
  return {
    spreadM: extremeSpreadM(shots),
    radiusM: shots.reduce((n, s) => n + Math.hypot(s.xM - c.xM, s.yM - c.yM), 0) / Math.max(1, shots.length),
    sdXM: sd("xM"),
    sdYM: sd("yM"),
  };
}

/** The same numbers for the same seed, so a shot can be worked out again. */
export function seeded(seed: number): () => number {
  let s = Math.max(1, Math.floor(seed) % 2147483647);
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}
