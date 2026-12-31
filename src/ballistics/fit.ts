/** What real hits say about the numbers on the box. */
import { impactFromZero, trajectoryFromZero, type ZeroedShot } from "./solver";

/** A chronograph and a box can disagree this much. More than that is a wrong distance or a wrong click value. */
export const VELOCITY_ROOM = 0.08;

const search = (lo: number, hi: number, tooLow: (v: number) => boolean) => {
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (tooLow(mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

/** Muzzle velocity that lands the bullet at this height. Null when no believable velocity does. */
export function fitVelocity(shot: ZeroedShot, rangeM: number, yM: number): number | null {
  const box = shot.load.muzzleVelocityMps;
  const at = (muzzleVelocityMps: number) => impactFromZero({ ...shot, load: { ...shot.load, muzzleVelocityMps } }, rangeM).yM;
  const [slow, fast] = [box * (1 - VELOCITY_ROOM), box * (1 + VELOCITY_ROOM)];
  // Nearer than about twice the zero the velocity hardly shows, and any small error reads as a big one.
  if (rangeM < shot.zeroRangeM * 2 || yM < at(slow) || yM > at(fast)) return null;
  return search(slow, fast, (v) => at(v) < yM);
}

/** Ballistic coefficient that fits two or more distances best, and what is left over at the worst of them. */
export function fitBc(shot: ZeroedShot, seen: { rangeM: number; yM: number }[]): { bc: number; worstM: number } | null {
  if (new Set(seen.map((s) => s.rangeM)).size < 2) return null;
  const miss = (bc: number) => seen.map((s) => impactFromZero({ ...shot, load: { ...shot.load, bc } }, s.rangeM).yM - s.yM);
  const cost = (bc: number) => miss(bc).reduce((sum, d) => sum + d * d, 0);
  const step = shot.load.bc * 0.001;
  const bc = search(shot.load.bc * 0.7, shot.load.bc * 1.3, (v) => cost(v + step) < cost(v));
  return { bc, worstM: Math.max(...miss(bc).map(Math.abs)) };
}

/** Farthest zero that keeps the path within `radiusM` of the line of sight, and how far a centre hold then works. */
export function pointBlank(shot: ZeroedShot, radiusM: number, limitM = 1000): { zeroM: number; reachM: number } {
  const path = (zeroRangeM: number) => trajectoryFromZero({ ...shot, zeroRangeM, zeroAtmosphere: undefined, windMps: undefined, windAt: undefined }, limitM).samples;
  const top = (zeroM: number) => Math.max(...path(zeroM).map((s) => s.y));
  let lo = 25;
  let hi = limitM;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (top(mid) < radiusM) lo = mid;
    else hi = mid;
  }
  const out = path(lo).find((s) => s.x > lo && s.y < -radiusM);
  return { zeroM: lo, reachM: out ? out.x : limitM };
}
