/**
 * The barrel over a day: cold bore, heat, fouling, cleaning. No maker publishes these figures for its own barrels,
 * so all of them are approximate. The scale comes from open tests: about half an inch to an inch of shift at
 * 100 yards after 35 quick rounds (RECOIL, AR-15 barrel test), and up to an hour to cool down.
 */
export interface BarrelState {
  shots: number;
  /** Degrees above the air. */
  riseC: number;
  lastShotAt: number;
  /** Shots still affected by a fresh cleaning. */
  foulLeft: number;
  /** Rounds since the bore was last cleaned. */
  dirty: number;
}

export interface BarrelBuild {
  /** Degrees one round adds. */
  perRoundC: number;
  /** Which way this barrel walks when it warms, radians from straight up. */
  walkRad: number;
}

/** A light string of five leaves no mark; the walk comes with real heat. */
const WALK_MOA_PER_100C = 0.7;
const COOL_S = 840;
/** Rounds a bore takes before the groups start to open, and how far they open at most. */
const DIRTY_FROM = 250;
const DIRTY_MOA = 0.35;

export function freshBarrel(dirty = 60): BarrelState {
  return { shots: 0, riseC: 0, lastShotAt: 0, foulLeft: 0, dirty };
}

export function cleanBarrel(b: BarrelState): void {
  Object.assign(b, { foulLeft: 2, shots: 0, riseC: 0, dirty: 0 });
}

export function coolBarrel(b: BarrelState, dt: number): void {
  b.riseC *= Math.exp(-dt / COOL_S);
}

/** About seven tenths of the muzzle energy also goes into the steel. A barrel weighs roughly 45 g an inch. */
export function buildOf(p: { id: string; barrelIn?: number; bulletWeightGr: number; muzzleVelocityMps: number }): BarrelBuild {
  const energyJ = 0.5 * p.bulletWeightGr * 6.479891e-5 * p.muzzleVelocityMps ** 2;
  const massKg = 0.045 * (p.barrelIn ?? 16);
  let seed = 0;
  for (const c of p.id) seed = (seed * 31 + c.charCodeAt(0)) % 997;
  return { perRoundC: (0.7 * energyJ) / (massKg * 480), walkRad: ((seed / 997) * 2 - 1) * 1.2 };
}

const metres = (moa: number, rangeM: number) => Math.tan((moa * Math.PI) / 10800) * rangeM;

/** How far the hot barrel has walked, MOA. */
export function walkMoa(b: BarrelState): number {
  return (Math.min(200, b.riseC) / 100) * WALK_MOA_PER_100C;
}

export function dirtyMoa(b: BarrelState): number {
  return DIRTY_MOA * Math.min(1, Math.max(0, (b.dirty - DIRTY_FROM) / 300));
}

/** Books a round and says what the barrel does to it. */
export function barrelEffect(b: BarrelState, rangeM: number, now: number, build: BarrelBuild): { xM: number; yM: number; extraMoa: number; cold: boolean } {
  const cold = b.shots === 0;
  const foul = b.foulLeft > 0;
  const walk = walkMoa(b);
  const extraMoa = Math.hypot(0.25 * Math.min(1, b.riseC / 120), dirtyMoa(b));
  b.shots += 1;
  b.dirty += 1;
  if (b.foulLeft > 0) b.foulLeft -= 1;
  b.riseC += build.perRoundC;
  b.lastShotAt = now;
  return {
    xM: metres(walk * Math.sin(build.walkRad) + (foul ? 0.25 : 0), rangeM),
    yM: metres(walk * Math.cos(build.walkRad) + (cold ? 0.35 : 0) + (foul ? 0.55 : 0), rangeM),
    extraMoa,
    cold: cold || foul,
  };
}

/** Haze over the hot steel in front of the glass, 0 to 1. A side wind blows it out of the line of sight. */
export function barrelHaze(b: BarrelState, crossMps: number): number {
  return Math.min(1, Math.max(0, (b.riseC - 25) / 90)) / (1 + Math.abs(crossMps) * 0.6);
}

/**
 * Shot to shot velocity spread, m/s, one standard deviation. Box labels do not give it. Chronograph tests of 55 gr FMJ run
 * from about 11 to 41 fps, and factory match loads are usually steadier.
 */
export function velocitySdMps(load: { name: string; caliber: string }): number {
  if (/match|gold medal|otm|eld|berger|smk|scenar|amax|a-max/i.test(load.name)) return 4;
  return load.caliber === ".22 LR" ? 4 : 8;
}

export interface Chrono {
  n: number;
  mean: number;
  sd: number;
  es: number;
}

export function chrono(speeds: number[]): Chrono | null {
  if (speeds.length < 2) return null;
  const mean = speeds.reduce((a, v) => a + v, 0) / speeds.length;
  const sd = Math.sqrt(speeds.reduce((a, v) => a + (v - mean) ** 2, 0) / (speeds.length - 1));
  return { n: speeds.length, mean, sd, es: Math.max(...speeds) - Math.min(...speeds) };
}
