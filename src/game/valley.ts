/** Rules of the open valley: which target the rifle is on, what the calibre can reach, how the wood holds the wind back. */

import type { RangeTool } from "./instruments";
import { speedOfSound, type Atmosphere } from "../ballistics/atmosphere";
import { impactFromZero, type LoadSpec } from "../ballistics/solver";
import type { RifleProfile } from "../data/schema";
import { eyeOver, headingTo, standById, targetsOf, TARGET_M, valleyHeight, VALLEY_TARGETS, woodAt, type Stand, type ValleyTarget } from "../data/valley";
import type { AimState } from "./aim";
import type { WindZones } from "./windField";

export const WEATHERS = ["clear", "overcast", "fog", "rain", "snow"] as const;
export type Weather = (typeof WEATHERS)[number];

const DEG = Math.PI / 180;

export function valleyTarget(id: string | undefined): ValleyTarget {
  return VALLEY_TARGETS.find((t) => t.id === id) ?? VALLEY_TARGETS[0];
}

/** The target a new firing position starts with. */
export function firstTarget(stand: Stand["id"]): ValleyTarget {
  const first = standById(stand).firstM;
  return targetsOf(stand).reduce((best, t) => (Math.abs(t.rangeM - first) < Math.abs(best.rangeM - first) ? t : best));
}

/** Clockwise from north, degrees. */
export function headingDeg(target: ValleyTarget): number {
  return headingTo(standById(target.stand), target) / DEG;
}

export type Reach = "short" | "long";

/**
 * Up to about 600 m belongs to the .22 centrefires. Past that a target opens with a cartridge made for it:
 * .308, 6.5 Creedmoor, .300 Win Mag, .338 Lapua or .50 BMG.
 */
const LONG = /\.?308|7\.62\s*[x×]\s*51|6\.5|6 ?mm|\.?300 ?(win|prc|norma)|\.?338|\.?50 ?bmg|12\.7/i;
export function reachOf(caliber: string): Reach {
  return LONG.test(caliber) ? "long" : "short";
}

export const SHORT_REACH_M = 660;

export function isOpen(target: ValleyTarget, profile: Pick<RifleProfile, "caliber">): boolean {
  return target.rangeM <= SHORT_REACH_M || reachOf(profile.caliber) === "long";
}

/** Distances at which the bullet slows to Mach 1.2 and to the speed of sound, metres. Null: not before `limitM`. */
export function soundLimits(load: LoadSpec, sightHeightM: number, air: Atmosphere, limitM = 3200): { transonicM: number | null; subsonicM: number | null } {
  const sound = speedOfSound(air);
  const mach = (m: number) => impactFromZero({ load, sightHeightM, zeroRangeM: 100, atmosphere: air }, m);
  const find = (at: number) => {
    if (mach(limitM).rangeM === limitM && mach(limitM).speedMps > at * sound) return null;
    let lo = 0;
    let hi = limitM;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      if (mach(mid).speedMps > at * sound) lo = mid;
      else hi = mid;
    }
    return Math.round(hi / 5) * 5;
  };
  return { transonicM: find(1.2), subsonicM: find(1) };
}

/** The open target closest to where the rifle points, once it is clearly closer than the one in use. */
export function nextTarget(aim: Pick<AimState, "yaw" | "pitch">, now: ValleyTarget, open: (t: ValleyTarget) => boolean): ValleyTarget {
  const heading = headingDeg(now) + aim.yaw / DEG;
  const slope = now.slopeDeg + aim.pitch / DEG;
  const off = (t: ValleyTarget) => Math.hypot(headingDeg(t) - heading, t.slopeDeg - slope);
  const best = targetsOf(now.stand).filter(open).reduce((a, b) => (off(b) < off(a) ? b : a), now);
  return best !== now && off(best) < off(now) * 0.7 ? best : now;
}

/** Same direction of the rifle, counted from another target. The picture does not move. */
export function rebase(aim: Pick<AimState, "yaw" | "pitch">, from: ValleyTarget, to: ValleyTarget): { yaw: number; pitch: number } {
  const yaw = aim.yaw + (headingDeg(from) - headingDeg(to)) * DEG;
  const rise = Math.cos(aim.yaw) * (Math.tan(lineOf(from)) + Math.tan(aim.pitch));
  return { yaw, pitch: Math.atan(rise / Math.cos(yaw) - Math.tan(lineOf(to))) };
}

/** Exact slope of the line of sight, radians. The table is rounded. */
function lineOf(t: ValleyTarget): number {
  const stand = standById(t.stand);
  return Math.atan2(valleyHeight(t.x, t.z) + TARGET_M - eyeOver(stand), Math.hypot(t.x - stand.x, t.z - stand.z));
}

/** Share of the open wind that gets through in each third of the way. A line high over the crowns feels all of it. */
export function shelter(target: ValleyTarget): [number, number, number] {
  const stand = standById(target.stand);
  const eye = eyeOver(stand);
  const end = valleyHeight(target.x, target.z) + TARGET_M;
  const third = (k: number) => {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const u = (k + (i + 0.5) / 12) / 3;
      const x = stand.x + (target.x - stand.x) * u;
      const z = stand.z + (target.z - stand.z) * u;
      const over = eye + (end - eye) * u - valleyHeight(x, z);
      // Clear ground beside a wood is sheltered as well.
      const wood = Math.max(woodAt(x, z), woodAt(x + 22, z) * 0.7, woodAt(x - 22, z) * 0.7);
      sum += 1 - 0.68 * wood * Math.min(1, Math.max(0, (17 - over) / 7));
    }
    return sum / 12;
  };
  return [third(0), third(1), third(2)];
}

/** Wind as this target sees it: the clock counts from the line of fire, and trees hold it back. */
export function valleyWind(zones: WindZones, target: ValleyTarget, cover: [number, number, number]): WindZones {
  const turn = headingDeg(target) / 30;
  return zones.map(({ speedMps, clock }, i) => ({ speedMps: speedMps * cover[i], clock: (((clock - turn) % 12) + 12) % 12 })) as WindZones;
}

/** Air thins with height, so a target far above or below is shot through slightly different air. Mean of the two ends. */
export function meanAltitudeM(baseM: number, target: ValleyTarget): number {
  const stand = standById(target.stand);
  return baseM + (valleyHeight(stand.x, stand.z) + valleyHeight(target.x, target.z)) / 2;
}

/** How far a laser gets an answer, metres. Steel sends more light back than paper, rain and fog swallow it. */
export function laserReachM(tier: "cheap" | "good", weather: Weather, steel: boolean): number {
  const clear = tier === "cheap" ? 900 : 2400;
  return clear * (steel ? 1.25 : 1) * { clear: 1, overcast: 1, fog: 0.16, rain: 0.55, snow: 0.45 }[weather];
}

export interface LaserReading {
  shownM: number;
  bandM: number;
  /** True when the beam came back from drops or mist in front of the target. */
  mist: boolean;
}

/** One press of the rangefinder. `luck` runs from 0 to 1 and `slip` from −1 to 1. */
export function laserReading(trueM: number, tier: "cheap" | "good", weather: Weather, steel: boolean, luck: number, slip: number, tool?: RangeTool | null): LaserReading | null {
  const clear = laserReachM(tier, weather, steel);
  // The kit's own rangefinder: its printed reach, cut by the weather in the same way.
  const reach = tool ? (steel ? tool.reachM : tool.treeM) * (clear / laserReachM(tier, "clear", steel)) : clear;
  if (trueM > reach) return null;
  const share = trueM / reach;
  const mistAt = { clear: 0, overcast: 0, fog: 0.3, rain: 0.16, snow: 0.22 }[weather] * share;
  if (luck < mistAt) return { shownM: Math.round(trueM * (0.15 + 0.5 * (luck / mistAt))), bandM: 1, mist: true };
  const bandM = Math.max(tool?.leastM ?? 1, trueM * (tool?.errorShare ?? (tier === "cheap" ? 0.008 : 0.0022)) * (weather === "clear" || weather === "overcast" ? 1 : 1.8));
  return { shownM: Math.round(trueM + slip * bandM), bandM, mist: false };
}

/** Marker opacity by power: full at 1×, gone at the top of the scope. */
export function markerFade(scoped: boolean, mag: number, magMax: number): number {
  if (!scoped) return 1;
  return Math.max(0, 1 - (mag - 1) / Math.max(0.1, magMax - 1));
}

/** How the weather moves the air of a clear day: colder under cloud, damp when something falls, and frost with snow. */
export function weatherAir(weather: Weather, temperatureC: number, humidity: number): { temperatureC: number; humidity: number } {
  if (weather === "clear") return { temperatureC, humidity };
  if (weather === "snow") return { temperatureC: Math.min(-3, temperatureC - 25), humidity: 0.9 };
  return { temperatureC: temperatureC - (weather === "overcast" ? 3 : 5), humidity: weather === "overcast" ? Math.max(0.7, humidity) : 0.95 };
}

export function visibilityM(weather: Weather): number {
  return { clear: 9000, overcast: 7000, fog: 750, rain: 3400, snow: 2200 }[weather];
}

