/** The animals as plain numbers: bones, organs and what a bullet meets on its way. Metres, x to the side, y up, z to the nose. No drawing code here. */

export type Species = "roe" | "boar" | "stag";
export type P = [number, number, number];
/** A tapered bone: from, to, radius at each end, and how flat it is from the side. */
export interface Bone {
  a: P;
  b: P;
  r: [number, number];
  flat?: number;
}

export type Zone = "brain" | "spine" | "heart" | "lungs" | "liver" | "gut" | "shoulder" | "neck" | "leg" | "muscle";
export interface Organ extends Bone {
  zone: Zone;
}

export interface Build {
  name: { tr: string; en: string };
  bones: Bone[];
  antlers: Bone[];
  organs: Organ[];
  /** Where the neck turns, and how far it goes down to graze, radians. */
  neck: P;
  graze: number;
  /** Shoulder height, metres. */
  tall: number;
  coat: { back: string; belly: string; legs: string; rump: string | null; nose: string };
  /** Running speed, m/s. */
  run: number;
}

const both = (list: Bone[]): Bone[] => list.flatMap((b) => [b, { ...b, a: [-b.a[0], b.a[1], b.a[2]] as P, b: [-b.b[0], b.b[1], b.b[2]] as P }]);

function deer(k: number, antlers: Bone[], coat: Build["coat"], name: Build["name"], run: number): Build {
  const s = ([x, y, z]: P): P => [x * k, y * k, z * k];
  const grow = (list: Bone[]): Bone[] => list.map((b) => ({ ...b, a: s(b.a), b: s(b.b), r: [b.r[0] * k, b.r[1] * k] }));
  return {
    name,
    bones: grow([
      { a: [0, 0.5, 0.27], b: [0, 0.53, 0], r: [0.155, 0.15], flat: 0.78 },
      { a: [0, 0.53, 0], b: [0, 0.54, -0.33], r: [0.145, 0.14], flat: 0.8 },
      { a: [0, 0.56, 0.34], b: [0, 0.9, 0.55], r: [0.105, 0.058], flat: 0.82 },
      { a: [0, 0.95, 0.57], b: [0, 0.88, 0.79], r: [0.062, 0.03], flat: 0.85 },
      { a: [0, 0.6, -0.46], b: [0, 0.52, -0.5], r: [0.035, 0.02] },
      ...both([
        { a: [0.045, 0.99, 0.55], b: [0.115, 1.12, 0.52], r: [0.026, 0.014] },
        { a: [0.07, 0.47, 0.28], b: [0.068, 0.27, 0.27], r: [0.062, 0.027] },
        { a: [0.068, 0.27, 0.27], b: [0.066, 0.02, 0.29], r: [0.024, 0.02] },
        { a: [0.075, 0.5, -0.35], b: [0.078, 0.33, -0.36], r: [0.105, 0.05] },
        { a: [0.078, 0.33, -0.36], b: [0.074, 0.24, -0.45], r: [0.042, 0.025] },
        { a: [0.074, 0.24, -0.45], b: [0.07, 0.02, -0.4], r: [0.025, 0.02] },
      ]),
    ]),
    antlers: grow(both(antlers)),
    organs: grow([
      { a: [0, 0.96, 0.6], b: [0, 0.95, 0.65], r: [0.034, 0.03] },
      { a: [0, 0.62, 0.3], b: [0, 0.62, -0.35], r: [0.026, 0.026] },
      { a: [0, 0.44, 0.25], b: [0, 0.47, 0.22], r: [0.048, 0.045] },
      { a: [0, 0.54, 0.25], b: [0, 0.55, 0.06], r: [0.085, 0.09], flat: 0.9 },
      { a: [0, 0.5, -0.02], b: [0, 0.5, -0.06], r: [0.09, 0.08], flat: 0.9 },
      { a: [0, 0.48, -0.14], b: [0, 0.49, -0.27], r: [0.1, 0.09], flat: 0.9 },
      { a: [0, 0.62, 0.38], b: [0, 0.88, 0.54], r: [0.05, 0.04] },
    ]).map((o, i) => ({ ...o, zone: (["brain", "spine", "heart", "lungs", "liver", "gut", "neck"] as Zone[])[i] })),
    neck: s([0, 0.58, 0.34]),
    graze: 1.75,
    tall: 0.68 * k,
    coat,
    run,
  };
}

export const BUILDS: Record<Species, Build> = {
  roe: deer(
    1,
    [
      { a: [0.03, 1, 0.56], b: [0.065, 1.13, 0.54], r: [0.013, 0.01] },
      { a: [0.065, 1.13, 0.54], b: [0.06, 1.24, 0.56], r: [0.01, 0.004] },
      { a: [0.065, 1.13, 0.54], b: [0.07, 1.18, 0.6], r: [0.008, 0.003] },
    ],
    { back: "#6a5039", belly: "#94806a", legs: "#735a44", rump: "#e4d8c0", nose: "#1d1815" },
    { tr: "Karaca", en: "Roe deer" },
    14,
  ),
  stag: deer(
    1.75,
    [
      { a: [0.03, 1, 0.55], b: [0.14, 1.16, 0.42], r: [0.015, 0.012] },
      { a: [0.14, 1.16, 0.42], b: [0.24, 1.4, 0.4], r: [0.012, 0.01] },
      { a: [0.24, 1.4, 0.4], b: [0.2, 1.56, 0.44], r: [0.01, 0.003] },
      { a: [0.05, 1.03, 0.53], b: [0.1, 1.09, 0.69], r: [0.01, 0.003] },
      { a: [0.16, 1.2, 0.42], b: [0.2, 1.3, 0.56], r: [0.009, 0.003] },
      { a: [0.23, 1.38, 0.4], b: [0.32, 1.52, 0.42], r: [0.008, 0.003] },
    ],
    { back: "#5e4027", belly: "#6f5138", legs: "#57402b", rump: "#b99668", nose: "#16120f" },
    { tr: "Kızıl geyik", en: "Red stag" },
    13,
  ),
  boar: {
    name: { tr: "Yaban domuzu", en: "Wild boar" },
    bones: [
      { a: [0, 0.52, 0.28], b: [0, 0.5, -0.02], r: [0.235, 0.225], flat: 0.72 },
      { a: [0, 0.5, -0.02], b: [0, 0.48, -0.4], r: [0.215, 0.165], flat: 0.74 },
      { a: [0, 0.68, 0.26], b: [0, 0.62, -0.1], r: [0.1, 0.07], flat: 0.7 },
      { a: [0, 0.52, 0.42], b: [0, 0.47, 0.66], r: [0.19, 0.125], flat: 0.78 },
      { a: [0, 0.46, 0.68], b: [0, 0.32, 0.97], r: [0.11, 0.042], flat: 0.85 },
      { a: [0, 0.56, -0.55], b: [0, 0.32, -0.6], r: [0.018, 0.014] },
      ...both([
        { a: [0.07, 0.58, 0.6], b: [0.12, 0.72, 0.56], r: [0.034, 0.016] },
        { a: [0.09, 0.4, 0.3], b: [0.09, 0.2, 0.3], r: [0.085, 0.042] },
        { a: [0.09, 0.2, 0.3], b: [0.09, 0.02, 0.31], r: [0.036, 0.03] },
        { a: [0.09, 0.42, -0.38], b: [0.09, 0.23, -0.44], r: [0.12, 0.05] },
        { a: [0.09, 0.23, -0.44], b: [0.09, 0.02, -0.41], r: [0.04, 0.03] },
      ]),
    ],
    antlers: both([{ a: [0.045, 0.34, 0.86], b: [0.065, 0.42, 0.87], r: [0.01, 0.004] }]),
    organs: [
      { zone: "brain", a: [0, 0.52, 0.66], b: [0, 0.51, 0.7], r: [0.04, 0.035] },
      { zone: "spine", a: [0, 0.62, 0.36], b: [0, 0.58, -0.38], r: [0.03, 0.03] },
      { zone: "heart", a: [0, 0.41, 0.28], b: [0, 0.43, 0.25], r: [0.055, 0.05] },
      { zone: "lungs", a: [0, 0.5, 0.27], b: [0, 0.51, 0.08], r: [0.11, 0.115], flat: 0.9 },
      { zone: "liver", a: [0, 0.46, -0.02], b: [0, 0.46, -0.07], r: [0.12, 0.11], flat: 0.9 },
      { zone: "gut", a: [0, 0.44, -0.15], b: [0, 0.44, -0.32], r: [0.14, 0.12], flat: 0.9 },
      { zone: "neck", a: [0, 0.54, 0.44], b: [0, 0.52, 0.6], r: [0.07, 0.06] },
    ],
    neck: [0, 0.54, 0.44],
    graze: 0.45,
    tall: 0.8,
    coat: { back: "#2c2520", belly: "#40362d", legs: "#1b1714", rump: null, nose: "#3b302b" },
    run: 11,
  },
};

/** Distance to a tapered bone, metres. Negative inside. */
export function boneGap(o: Bone, x: number, y: number, z: number): number {
  const px = (x - o.a[0]) / (o.flat ?? 1);
  const py = y - o.a[1];
  const pz = z - o.a[2];
  const bx = (o.b[0] - o.a[0]) / (o.flat ?? 1);
  const by = o.b[1] - o.a[1];
  const bz = o.b[2] - o.a[2];
  const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (o.r[0] + (o.r[1] - o.r[0]) * t);
}

/** What a straight line through the animal meets, worst wound first. Points are in the animal's own frame. */
export function trace(build: Build, graze: number, from: P, to: P): { zone: Zone; enter: P; exit: P } | null {
  const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / 0.006);
  let enter: P | null = null;
  let exit: P | null = null;
  const met = new Set<Zone>();
  const { bones, organs, neck, tall } = build;
  const angle = graze * build.graze;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const p: P = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];
    // Straighten the neck instead of bending every bone.
    const [dy, dz] = [p[1] - neck[1], p[2] - neck[2]];
    const up: P = [p[0], neck[1] + dy * Math.cos(angle) + dz * Math.sin(angle), neck[2] + dz * Math.cos(angle) - dy * Math.sin(angle)];
    if (bones.some((o) => boneGap(o, ...(o.b[2] > neck[2] + 0.12 * tall ? up : p)) < 0)) {
      enter ??= p;
      exit = p;
    }
    for (const o of organs) if (boneGap(o, ...(o.zone === "brain" || o.zone === "neck" ? up : p)) < 0) met.add(o.zone);
  }
  if (!enter || !exit) return null;
  const order: Zone[] = ["brain", "spine", "neck", "heart", "lungs", "liver", "gut"];
  const y = (enter[1] + exit[1]) / 2;
  const z = (enter[2] + exit[2]) / 2;
  const zone: Zone = order.find((o) => met.has(o)) ?? (y < tall * 0.5 ? "leg" : z > 0.1 * tall && y < tall * 0.85 ? "shoulder" : "muscle");
  return { zone, enter, exit };
}
