/** Training without a score: ways to shoot, first shots of cold barrels, and lanes saved as they stood. Plain data. */
import type { SavedState } from "../data/schema";

export type Drill = "free" | "dry" | "hold" | "cold" | "pause" | "double" | "box" | "tall";

export interface ColdShot {
  date: string;
  /** Rifle, load and suppressor, as `zeroKey` names them. */
  gear: string;
  rangeM: number;
  /** Hit measured from where the cross stood, so a held or a missed aim does not count as the barrel's. */
  xM: number;
  yM: number;
}

/** What a saved training lane puts back. */
export const SETUP_KEYS = ["mapId", "position", "weather", "timeOfDay", "targetId", "groupSize", "bipod", "rearBag", "sling", "tracer", "flightPath", "missMark", "shotCard", "guided"] as const;
export type Setup = Pick<SavedState, (typeof SETUP_KEYS)[number]> & { name: string; distanceM: number; windMps: number; windClock: number };

export const MAX_SETUPS = 20;

export function setupOf(state: SavedState, name: string, lane: Pick<Setup, "distanceM" | "windMps" | "windClock">): Setup {
  return { ...(Object.fromEntries(SETUP_KEYS.map((k) => [k, state[k]])) as Pick<SavedState, (typeof SETUP_KEYS)[number]>), ...lane, name: name.trim().slice(0, 40) };
}

/** A name used again replaces the older one. */
export function keepSetup(list: Setup[], s: Setup): Setup[] {
  return [s, ...list.filter((o) => o.name !== s.name)].slice(0, MAX_SETUPS);
}

/** One first shot a day for each rifle and distance. A second try on the same day is no longer a cold bore. */
export function keepCold(list: ColdShot[], s: ColdShot): ColdShot[] {
  return list.some((o) => o.date === s.date && o.gear === s.gear && o.rangeM === s.rangeM) ? list : [...list, s].slice(-200);
}

/** Where the cold shots of this rifle land on average, as an angle, whatever distance each was fired at. */
export function coldMean(list: ColdShot[], gear: string): { shots: number; xMoa: number; yMoa: number } | null {
  const own = list.filter((s) => s.gear === gear && s.rangeM > 0);
  if (!own.length) return null;
  const moa = (m: number, r: number) => (Math.atan2(m, r) * 10800) / Math.PI;
  const mean = (f: (s: ColdShot) => number) => own.reduce((a, s) => a + f(s), 0) / own.length;
  return { shots: own.length, xMoa: mean((s) => moa(s.xM, s.rangeM)), yMoa: mean((s) => moa(s.yM, s.rangeM)) };
}
