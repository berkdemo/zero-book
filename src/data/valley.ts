/**
 * The open valley, 4 × 4 km. North is −z, east is +x, metres. Everything here is plain numbers: the height of the ground,
 * where the wood stands, the four firing positions and what each of them can see. The renderer and the tests read the same table.
 */
import type { Position } from "./schema";
import type { TargetId } from "./targets";
import baked from "./valleyTargets.json" with { type: "json" };

export const VALLEY = { west: -2000, east: 2000, north: -3400, south: 600 };

export interface Stand {
  id: "hut" | "ridge" | "rock" | "grass";
  name: { tr: string; en: string };
  position: Position;
  x: number;
  z: number;
  /** Metres from the target the player starts with. */
  firstM: number;
}

export interface ValleyTarget {
  id: string;
  stand: Stand["id"];
  kind: TargetId;
  x: number;
  z: number;
  /** Line of sight from the scope to the target centre, metres. */
  rangeM: number;
  /** Uphill is positive, degrees. */
  slopeDeg: number;
  /** Stands inside the wood, seen through a gap. */
  wood: boolean;
}

/** Scope above the ground behind a bench, and the middle of every target above its own ground. */
export const EYE_M = 1.34;
export const TARGET_M = 1.2;

/** How much lower than on the bench the rifle rests, metres. */
export function restDrop(position: Position | undefined): number {
  return position === "prone" ? 0.77 : position === "kneeling" ? 0.17 : 0;
}

export const STANDS: Stand[] = [
  { id: "hut", name: { tr: "Kulübe, tezgâh", en: "Hut, bench" }, position: "bench", x: 40, z: 60, firstM: 150 },
  { id: "ridge", name: { tr: "Sırt, yüzüstü", en: "Ridge, prone" }, position: "prone", x: -640, z: -60, firstM: 400 },
  { id: "rock", name: { tr: "Kaya, destekli", en: "Rock, supported" }, position: "barricade", x: 560, z: -180, firstM: 250 },
  { id: "grass", name: { tr: "Uzun ot, diz üstü", en: "Tall grass, kneeling" }, position: "kneeling", x: -120, z: -420, firstM: 100 },
];

function smooth(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function hash(x: number, z: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth noise, 0 to 1, with hills about `size` metres apart. */
export function rolling(x: number, z: number, size: number, seed = 0): number {
  const u = x / size + seed * 17.3;
  const v = z / size - seed * 9.1;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const f = smooth(0, 1, u - i);
  const g = smooth(0, 1, v - j);
  const top = hash(i, j) * (1 - f) + hash(i + 1, j) * f;
  return top * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g;
}

export function riverX(z: number): number {
  return 210 + 190 * Math.sin(z / 510 + 0.6) + 70 * Math.sin(z / 211);
}

/** Water level along the river. It falls toward the south. */
export function waterY(z: number): number {
  return -3.2 + (VALLEY.south - z) * 0.0035;
}

/** Ground flattened for a firing position or a building: x, z, radius. */
const PADS: [number, number, number][] = [
  [40, 60, 6],
  [-640, -60, 3.5],
  [560, -180, 3.5],
  [-120, -420, 3.5],
  [430, -900, 34],
];

function wild(x: number, z: number): number {
  const river = Math.abs(x - riverX(z));
  const side = Math.abs(x - 120);
  const rough = smooth(40, 420, river);
  const floor = waterY(z) + 1.7 + 17 * smooth(50, 700, river);
  const flank = 175 * smooth(420, 1900, side) ** 1.25;
  // The far end closes with a long slope, so a plate at three kilometres stands on a hillside and not behind one.
  const head = 150 * smooth(-2300, -3400, z);
  const roll = (rolling(x, z, 430, 1) - 0.45) * 46 + (rolling(x, z, 190, 2) - 0.5) * 17 + (rolling(x, z, 74, 3) - 0.5) * 4.2 + (rolling(x, z, 27, 4) - 0.5) * 0.9;
  // Spurs that reach down from both sides, with hollows between them.
  const spur = 34 * smooth(300, 900, side) * Math.max(0, Math.sin(z / 260 + (x > 120 ? 1.4 : 0))) ** 2;
  // A small steep knoll under each firing position. A broad one would hide its own foot.
  const knoll = STANDS.reduce((sum, stand, i) => sum + [15, 22, 18, 5][i] * Math.exp(-((x - stand.x) ** 2 + (z - stand.z) ** 2) / [42, 46, 44, 34][i] ** 2), 0);
  const bed = -3 * (1 - smooth(5, 17, river));
  return floor + (flank + head + spur + roll * 0.9) * rough + knoll + bed;
}

const padY: number[] = [];

export function valleyHeight(x: number, z: number): number {
  let y = wild(x, z);
  for (let i = 0; i < PADS.length; i++) {
    const [px, pz, radius] = PADS[i];
    const d = Math.hypot(x - px, z - pz);
    const height = (padY[i] ??= wild(px, pz));
    if (d < radius * 2.6) y = height + (y - height) * smooth(radius, radius * 2.6, d);
  }
  return y;
}

/** How thick the wood is here, 0 to 1. Open meadow near the river and around every firing position. */
export function woodAt(x: number, z: number): number {
  const patch = rolling(x, z, 310, 7) * 0.62 + rolling(x, z, 118, 8) * 0.38;
  const higher = smooth(0, 1400, Math.abs(x - 120)) * 0.13;
  let wood = smooth(0.5, 0.6, patch + higher);
  wood *= smooth(26, 70, Math.abs(x - riverX(z)));
  for (const stand of STANDS) wood *= smooth(38, 95, Math.hypot(x - stand.x, z - stand.z));
  return wood * smooth(60, 130, Math.hypot(x - 430, z + 900));
}

export const VALLEY_TARGETS = baked as ValleyTarget[];

export function standById(id: string | undefined): Stand {
  return STANDS.find((s) => s.id === id) ?? STANDS[0];
}

export function targetsOf(stand: Stand["id"]): ValleyTarget[] {
  return VALLEY_TARGETS.filter((t) => t.stand === stand);
}

export function eyeOver(stand: Stand): number {
  return valleyHeight(stand.x, stand.z) + EYE_M - restDrop(stand.position);
}

/** Compass heading from a firing position to a point, radians clockwise from north. */
export function headingTo(stand: Pick<Stand, "x" | "z">, at: { x: number; z: number }): number {
  return Math.atan2(at.x - stand.x, stand.z - at.z);
}

/** Smallest gap between the line of sight and the ground, metres. */
export function clearance(stand: Stand, x: number, z: number): number {
  const eye = eyeOver(stand);
  const end = valleyHeight(x, z) + TARGET_M;
  const length = Math.hypot(x - stand.x, z - stand.z);
  let least = Infinity;
  for (let d = 6; d < length - 5; d += Math.min(6, 1 + d / 40)) {
    const u = d / length;
    least = Math.min(least, eye + (end - eye) * u - valleyHeight(stand.x + (x - stand.x) * u, stand.z + (z - stand.z) * u));
  }
  return least;
}

/** Is this spot in somebody's way? `reach` is how far a plant spreads and `tall` how high it goes. */
export function inTheWay(x: number, z: number, reach: number, tall: number): boolean {
  const top = valleyHeight(x, z) + tall;
  for (const t of VALLEY_TARGETS) {
    const stand = standById(t.stand);
    const dx = t.x - stand.x;
    const dz = t.z - stand.z;
    const length = Math.hypot(dx, dz);
    const along = ((x - stand.x) * dx + (z - stand.z) * dz) / length;
    // A few metres behind the target stay open too, so the frame does not stand in a bush.
    if (along < -reach || along > length + 6 + reach) continue;
    const aside = Math.abs((x - stand.x) * dz - (z - stand.z) * dx) / length;
    const gap = reach + 1.1 + Math.min(2.5, along * 0.004);
    if (aside > gap) continue;
    const eye = eyeOver(stand);
    const line = eye + (valleyHeight(t.x, t.z) + TARGET_M - eye) * Math.min(1, along / length);
    // The bullet flies above the line of sight, but only a tall crown reaches into it.
    if (top > line - 0.9) return true;
  }
  return false;
}
