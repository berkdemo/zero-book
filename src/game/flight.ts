/**
 * One shot, from muzzle to target, as the player sees it. The solver gives the curve. The hold, the
 * barrel and the shooter turn the whole line a little, so those parts grow straight with distance.
 */

import type { Atmosphere } from "../ballistics/atmosphere";
import { sampleAtRange, trajectoryFromZero, type TrajectorySample, type ZeroedShot } from "../ballistics/solver";
import { clickSizeM, grainsToKg, offsetToMoa } from "../ballistics/units";

export interface FlightPoint {
  t: number;
  /** Metres downrange. */
  x: number;
  /** Metres above and right of the line from the scope to the target centre. */
  y: number;
  z: number;
  speed: number;
}

export interface Flight {
  rangeM: number;
  points: FlightPoint[];
  timeS: number;
  muzzleMps: number;
  impactMps: number;
  energyJ: number;
  /** Where the reticle pointed at the break, from the target centre. */
  aim: { xM: number; yM: number };
  hit: { xM: number; yM: number };
  /** Bullet height against the line of sight at the target, dials included. Below is negative. */
  dropM: number;
  /** Sideways push of the wind alone. Right is positive. */
  driftM: number;
  /** Highest point above the line of sight. */
  apex: { x: number; y: number };
  sightHeightM: number;
  windMps: { x: number; y: number; z: number };
  /** The same shot with no wind, sideways at each point. */
  calmZ: number[];
  /** The wind differs between the near, middle and far third. */
  zones: boolean;
}

const STEP_M = 1;

export function buildFlight(
  shot: ZeroedShot,
  rangeM: number,
  weightGr: number,
  aim: { xM: number; yM: number },
  hit: { xM: number; yM: number },
): Flight {
  const { samples } = trajectoryFromZero(shot, rangeM + 2);
  const windMps = shot.windMps ?? { x: 0, y: 0, z: 0 };
  const along = shot.windAt;
  const end = sampleAtRange(samples, rangeM);
  const still = trajectoryFromZero({ ...shot, windMps: { ...windMps, z: 0 }, windAt: along && ((x) => ({ ...along(x), z: 0 })) }, rangeM + 2).samples;
  const calm = sampleAtRange(still, rangeM);
  const turnY = (hit.yM - end.y) / rangeM;
  const turnZ = (hit.xM - end.z) / rangeM;
  const points: FlightPoint[] = [];
  let i = 0;
  const count = Math.max(24, Math.min(400, Math.ceil(rangeM / STEP_M)));
  for (let n = 0; n <= count; n++) {
    const x = (rangeM * n) / count;
    while (i < samples.length - 2 && samples[i + 1].x < x) i++;
    const s = between(samples[i], samples[i + 1] ?? samples[i], x);
    points.push({ t: s.t, x, y: s.y + turnY * x, z: s.z + turnZ * x, speed: s.speed });
  }
  // The curve against the line the player was looking along.
  let apex = { x: 0, y: -Infinity };
  for (const p of points) {
    const y = p.y - (aim.yM * p.x) / rangeM;
    if (y > apex.y) apex = { x: p.x, y };
  }
  return {
    rangeM,
    points,
    timeS: end.t,
    muzzleMps: samples[0].speed,
    impactMps: end.speed,
    energyJ: 0.5 * grainsToKg(weightGr) * end.speed ** 2,
    aim,
    hit,
    dropM: end.y,
    driftM: end.z - calm.z,
    calmZ: points.map((p) => sampleAtRange(still, p.x).z + turnZ * p.x),
    zones: Boolean(along),
    apex,
    sightHeightM: shot.sightHeightM,
    windMps,
  };
}

function between(a: TrajectorySample, b: TrajectorySample, x: number): { t: number; y: number; z: number; speed: number } {
  const u = b.x > a.x ? Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x))) : 0;
  return { t: a.t + (b.t - a.t) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, speed: a.speed + (b.speed - a.speed) * u };
}

/** The bullet at a moment of the flight. Holds at the target afterwards. */
export function flightAt(f: Flight, t: number): FlightPoint {
  const p = f.points;
  if (t <= 0) return p[0];
  let lo = 0;
  let hi = p.length - 1;
  if (t >= p[hi].t) return p[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (p[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const u = (t - p[lo].t) / Math.max(1e-9, p[hi].t - p[lo].t);
  const mix = (a: number, b: number) => a + (b - a) * u;
  return { t, x: mix(p[lo].x, p[hi].x), y: mix(p[lo].y, p[hi].y), z: mix(p[lo].z, p[hi].z), speed: mix(p[lo].speed, p[hi].speed) };
}

/** Where the bullet crosses the line the player looked along, metres. At most a near and a far one. */
export function sightCrossings(f: Flight): { near: number | null; far: number | null } {
  const off = f.points.map((p) => p.y - (f.aim.yM * p.x) / f.rangeM);
  const out: { near: number | null; far: number | null } = { near: null, far: null };
  for (let i = 1; i < off.length; i++) {
    const [a, b] = [off[i - 1], off[i]];
    if (a < 0 === b < 0) continue;
    const x = f.points[i - 1].x + (a / (a - b)) * (f.points[i].x - f.points[i - 1].x);
    if (a < 0) out.near ??= x;
    else out.far ??= x;
  }
  return out;
}

/** Turret clicks that move a hit to the centre. + is up and right. */
export function clicksToCentre(offset: { xM: number; yM: number }, unit: "MOA" | "MRAD", clickValue: number, rangeM: number): { up: number; right: number } {
  const size = clickSizeM(unit, clickValue, rangeM);
  const clicks = (m: number) => Math.round(-m / size) || 0;
  return { up: clicks(offset.yM), right: clicks(offset.xM) };
}

export interface FlightRow {
  rangeM: number;
  dropM: number;
  driftM: number;
  dropMoa: number;
  driftMoa: number;
  upClicks: number;
  windClicks: number;
}

/** Drop and drift by distance for a lesson table. Aim is the centre and the turrets are at zero. */
export function flightTable(
  shot: { load: ZeroedShot["load"]; sightHeightM: number; zeroRangeM: number; atmosphere?: Atmosphere },
  crossMps: number,
  rangesM: number[],
  unit: "MOA" | "MRAD",
  clickValue: number,
): FlightRow[] {
  const far = Math.max(...rangesM) + 2;
  const calm = trajectoryFromZero(shot, far).samples;
  const blown = trajectoryFromZero({ ...shot, windMps: { x: 0, y: 0, z: crossMps } }, far).samples;
  return rangesM.map((rangeM) => {
    const dropM = sampleAtRange(calm, rangeM).y;
    const driftM = sampleAtRange(blown, rangeM).z - sampleAtRange(calm, rangeM).z;
    const { up, right } = clicksToCentre({ xM: driftM, yM: dropM }, unit, clickValue, rangeM);
    return { rangeM, dropM, driftM, dropMoa: offsetToMoa(dropM, rangeM), driftMoa: offsetToMoa(driftM, rangeM), upClicks: up, windClicks: right };
  });
}
