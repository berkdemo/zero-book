/** Pistol shooting: sights, trigger, recoil and what the group says about the shooter. */
import { impactFromZero } from "../ballistics/solver";
import type { Atmosphere } from "../ballistics/atmosphere";
import type { Drill, Face, Pistol, PistolAmmo } from "../data/pistols";

export type Hand = "right" | "left";
export interface Vec {
  x: number;
  y: number;
}

/** Eye to rear sight with straight arms, metres. */
export const EYE_TO_REAR = 0.6;

/** Pistols without a published figure are drawn and shot as barrel plus 45 mm, close to those that have one. */
export const sightRadiusM = (p: Pistol) => (p.sightRadiusMm ?? p.barrelMm + 45) / 1000;
/** The middle of the published pulls. */
export const pullN = (p: Pistol) => p.pullN ?? 24;

/** Impulse of bullet and gas over the weight of the pistol: how fast it moves back, m/s. */
export function recoilMps(p: Pistol, a: PistolAmmo): number {
  const bullet = a.weightGr * 6.479891e-5 * a.mps;
  return (bullet * 1.15) / (p.weightG / 1000 + 0.12);
}

/** Muzzle rise, radians. Best with a firm grip; a loose one lets it jump. */
export function flipRad(p: Pistol, a: PistolAmmo, grip: number): number {
  return recoilMps(p, a) * 0.013 * (1.75 - grip);
}

/** Shake grows with too little hold and again with a white-knuckle grip. */
export function shakeFactor(grip: number): number {
  return 1 + 1.6 * (grip - 0.7) ** 2 / 0.09 * (grip > 0.7 ? 1 : 0.35);
}

/** Seconds a clean press takes. A heavier trigger asks for more. */
export const pressS = (p: Pistol) => 0.25 + pullN(p) / 100;

/** What a slapped trigger does, radians. Right-handed shooters push low and left. */
export function jerk(p: Pistol, pressed: number, hand: Hand): Vec {
  const slap = Math.max(0, 1 - pressed) ** 1.4 * (0.6 + pullN(p) / 60) * (0.8 / (p.weightG / 1000 + 0.2)) * 0.011;
  return { x: slap * (hand === "right" ? -0.75 : 0.75), y: -slap * 0.8 };
}

/** The push against the coming recoil. Fear is 0 to 1. */
export function flinch(p: Pistol, a: PistolAmmo, fear: number, hand: Hand): Vec {
  const push = fear * recoilMps(p, a) * 0.0018;
  return { x: push * (hand === "right" ? -0.35 : 0.35), y: -push };
}

/** Fear grows with recoil and hurry, and dry fire takes it away. */
export function nextFear(fear: number, recoil: number, sinceLastS: number, live: boolean): number {
  if (!live) return Math.max(0, fear - 0.12);
  return Math.min(1, Math.max(0, fear + recoil * 0.018 - (sinceLastS > 4 ? 0.06 : 0)));
}

/** Drop below the line of sight, metres, with a 25 m zero (15 m for the pocket pistol is left to the shooter). */
export function dropM(a: PistolAmmo, distanceM: number, dot: boolean, atmosphere?: Atmosphere): number {
  return impactFromZero({ load: { muzzleVelocityMps: a.mps, bc: a.bc, dragModel: "G1" }, sightHeightM: dot ? 0.027 : 0.017, zeroRangeM: 25, atmosphere }, Math.max(1, distanceM)).yM;
}

/** A parallax-free dot is not quite free of it. Up to about one minute at the edge of the window. */
export function dotParallaxRad(offCentre: number): number {
  return Math.min(1, Math.abs(offCentre)) * (Math.PI / 10800);
}

/** Points for a hit, metres from the middle of the face. Null is a miss. */
export function scoreFace(face: Face, x: number, y: number, bulletM = 0.009): number | null {
  if (face.kind === "bullseye") {
    const ring = 10 - Math.floor(Math.max(0, Math.hypot(x, y) - bulletM / 2) / 0.025);
    return ring >= 1 ? ring : null;
  }
  if (face.kind === "plate") return Math.hypot(x, y) <= face.w / 2 ? 5 : null;
  if (Math.abs(x) > face.w / 2 || Math.abs(y) > face.h / 2) return null;
  if (face.kind === "square") return 5;
  // Corners of the cardboard are cut away.
  if (Math.abs(x) / (face.w / 2) + Math.abs(y) / (face.h / 2) > 1.6) return null;
  if (Math.abs(x) <= 0.075 && Math.abs(y) <= 0.14) return 5;
  return Math.abs(x) <= 0.15 && Math.abs(y) <= 0.27 ? 3 : 1;
}

export interface PistolShot {
  face: number;
  x: number;
  y: number;
  points: number | null;
  atS: number;
  /** 0 slapped to 1 clean. */
  pressed: number;
}

export interface DrillResult {
  timeS: number;
  points: number;
  hits: number;
  shots: number;
  /** Every face has the hits it needs. */
  clean: boolean;
}

/** Best hits count, as many as each face asks for. */
export function resultOfDrill(drill: Drill, shots: PistolShot[]): DrillResult {
  let points = 0;
  let clean = true;
  drill.faces.forEach((face, i) => {
    const hits = shots.filter((s) => s.face === i && s.points !== null).map((s) => s.points!).sort((a, b) => b - a);
    points += hits.slice(0, face.need).reduce((a, b) => a + b, 0);
    if (hits.length < face.need) clean = false;
  });
  return { timeS: shots.at(-1)?.atS ?? 0, points, hits: shots.filter((s) => s.points !== null).length, shots: shots.length, clean };
}

/** Is the course over? Plates must fall and the stop plate ends it; paper ends with the round count. */
export function drillOver(drill: Drill, shots: PistolShot[]): boolean {
  const stop = drill.faces.findIndex((f) => f.stop);
  if (stop >= 0) return shots.some((s) => s.face === stop && s.points !== null) || shots.length >= drill.rounds * 4;
  const steel = drill.faces.some((f) => f.kind === "plate");
  return shots.length >= drill.rounds && (!steel || resultOfDrill(drill, shots).clean || shots.length >= drill.rounds * 3);
}

export function betterDrill(drill: Drill, a: DrillResult, b?: DrillResult): boolean {
  if (!b) return true;
  if (a.clean !== b.clean) return a.clean;
  return drill.parS === null ? a.points > b.points : a.points / Math.max(0.5, a.timeS) > b.points / Math.max(0.5, b.timeS);
}

export type Fault = "good" | "wide" | "jerk" | "flinch" | "heel" | "thumb" | "side" | "high" | "few";

/** The old correction chart, read from the middle of the group. Mirrored for the left hand. */
export function diagnose(shots: PistolShot[], distanceM: number, hand: Hand): Fault {
  if (shots.length < 3) return "few";
  const mx = (shots.reduce((s, p) => s + p.x, 0) / shots.length / distanceM) * 1000 * (hand === "right" ? 1 : -1);
  const my = (shots.reduce((s, p) => s + p.y, 0) / shots.length / distanceM) * 1000;
  const spread = (Math.sqrt(shots.reduce((s, p) => s + (p.x - (mx * distanceM) / 1000 * (hand === "right" ? 1 : -1)) ** 2 + (p.y - (my * distanceM) / 1000) ** 2, 0) / shots.length) / distanceM) * 1000;
  if (Math.hypot(mx, my) < 2) return spread > 5 ? "wide" : "good";
  if (Math.hypot(mx, my) < spread * 0.45) return "wide";
  const angle = (Math.atan2(my, mx) * 180) / Math.PI;
  if (angle <= -112 && angle > -165) return "jerk";
  if (angle <= -65 && angle > -112) return "flinch";
  if (angle > 20 && angle < 70) return "heel";
  if (angle >= 70 && angle < 115) return "high";
  if (angle >= -65 && angle <= 20) return "thumb";
  return "side";
}
