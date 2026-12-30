export interface BarrelState {
  shots: number;
  heat: number;
  lastShotAt: number;
  /** Shots still affected by a fresh cleaning. Approximate. */
  foulLeft: number;
}

export function freshBarrel(): BarrelState {
  return { shots: 0, heat: 0, lastShotAt: 0, foulLeft: 0 };
}

export function cleanBarrel(b: BarrelState): void {
  b.foulLeft = 2;
  b.shots = 0;
  b.heat = 0;
}

export function coolBarrel(b: BarrelState, dt: number): void {
  b.heat = Math.max(0, b.heat - dt * 0.035);
}

/** Cold bore sits a little high. Heat opens the group and walks the later shots. */
export function barrelEffect(
  b: BarrelState,
  rangeM: number,
  now: number,
): { xM: number; yM: number; extraMoa: number; cold: boolean } {
  const cold = b.shots === 0;
  const foul = b.foulLeft > 0;
  const gap = b.lastShotAt ? (now - b.lastShotAt) / 1000 : 99;
  b.shots += 1;
  if (b.foulLeft > 0) b.foulLeft -= 1;
  b.heat = Math.min(1, b.heat + (gap < 2.5 ? 0.16 : 0.07));
  b.lastShotAt = now;
  const coldMoa = cold ? 0.35 : 0;
  const foulMoa = foul ? 0.55 : 0;
  const heatMoa = b.heat * 0.28;
  const coldM = Math.tan(((coldMoa + foulMoa) * Math.PI) / (180 * 60)) * rangeM;
  const walkM = Math.tan((b.heat * 0.12 * Math.PI) / (180 * 60)) * rangeM;
  const foulX = foul ? Math.tan((0.25 * Math.PI) / (180 * 60)) * rangeM : 0;
  return { xM: walkM * 0.4 + foulX, yM: coldM + walkM, extraMoa: heatMoa, cold: cold || foul };
}
