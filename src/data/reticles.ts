/**
 * Reticles drawn to the subtension sheets the makers publish. Every number is in the reticle's own unit,
 * MOA or MRAD, from the centre: x to the right, y down.
 */
import type { AngularUnit } from "./schema";

export type Mark =
  | { k: "line"; x1: number; y1: number; x2: number; y2: number; w: number }
  | { k: "dot"; x: number; y: number; d: number }
  | { k: "arc"; r: number; w: number; from: number; to: number }
  | { k: "text"; x: number; y: number; s: string; h: number };

export interface Reticle {
  unit: AngularUnit;
  source: string;
  marks: Mark[];
}

/** Longer than any field of view: a post that runs off the glass. */
const EDGE = 400;
const line = (x1: number, y1: number, x2: number, y2: number, w: number): Mark => ({ k: "line", x1, y1, x2, y2, w });
const dot = (x: number, y: number, d: number): Mark => ({ k: "dot", x, y, d });
const text = (x: number, y: number, s: string | number, h: number): Mark => ({ k: "text", x, y, s: String(s), h });
const both = (fn: (side: 1 | -1) => Mark[]): Mark[] => [...fn(1), ...fn(-1)];

function steps(from: number, to: number, by: number): number[] {
  const n = Math.round((to - from) / by);
  return Array.from({ length: n + 1 }, (_, i) => Math.round((from + i * by) * 1000) / 1000);
}
const whole = (v: number, by: number) => Math.abs(v / by - Math.round(v / by)) < 1e-6;

/** Marks across a stadia line. `size` is the full length of the mark, or null for none. */
function ticks(axis: "x" | "up" | "down", at: number[], size: (v: number) => number | null, w: number): Mark[] {
  return at.flatMap((v) => {
    const s = size(v);
    if (!s) return [];
    if (axis === "x") return both((side) => [line(side * v, -s / 2, side * v, s / 2, w)]);
    const y = axis === "up" ? -v : v;
    return [line(-s / 2, y, s / 2, y, w)];
  });
}

interface Tree {
  /** Half width of the dot row at each drop. */
  rows: [number, number][];
  step: number;
  big: number;
  dot: number;
  bigDot: number;
  /** First dot from the middle line. */
  from: number;
  labels: (drop: number) => boolean;
  h: number;
}

function tree(t: Tree): Mark[] {
  return t.rows.flatMap(([y, half]) => [
    ...steps(t.from, half, t.step).flatMap((x) => both((side) => [dot(side * x, y, whole(x, t.big) ? t.bigDot : t.dot)])),
    ...(t.labels(y) ? both((side) => [text(side * (half + t.h * 0.95), y, y, t.h)]) : []),
  ]);
}

const pairs = (drops: number[], halves: number[]): [number, number][] => drops.map((d, i) => [d, halves[i]]);
const TEN = steps(1, 10, 1);
const FOURS = steps(4, 36, 4);

/** The EBR family: fine cross, numbered arms, dotted tree, posts at three, six and nine. */
function ebr(o: {
  unit: AngularUnit; source: string; line: number; arm: number; up: number; down: number; post: number; postW: number; gap: number; centre: number;
  coarse: number; coarseTo: number; fine: number; minor: number; mid: number; major: number; majorBy: number; labelBy: number; h: number; tree: Tree; postLine?: number;
}): Reticle {
  const size = (v: number) => (whole(v, o.majorBy) ? o.major : v > o.coarseTo && !whole(v, o.coarse) ? o.minor : o.mid);
  const arm = [...steps(o.coarse, o.coarseTo, o.coarse), ...steps(o.coarseTo + o.fine, o.arm - 0.01, o.fine)].filter((v) => v < o.arm);
  const up = arm.filter((v) => v <= o.up);
  return {
    unit: o.unit,
    source: o.source,
    marks: [
      ...both((s) => [line(s * o.gap, 0, s * o.arm, 0, o.line), line(s * o.arm, 0, s * EDGE, 0, o.postW)]),
      line(0, -o.gap, 0, -EDGE, o.line),
      line(0, o.gap, 0, o.down, o.line),
      line(0, o.post, 0, EDGE, o.postW),
      ...(o.centre ? [dot(0, 0, o.centre)] : []),
      ...ticks("x", arm, size, o.line),
      ...ticks("up", up, size, o.line),
      ...ticks("down", steps(o.coarse, o.down, o.coarse), (v) => (whole(v, o.majorBy) ? o.major : o.mid), o.line),
      ...steps(o.labelBy, o.arm, o.labelBy).flatMap((v) => both((s) => [text(s * v, -o.major / 2 - o.h * 0.8, v, o.h)])),
      ...steps(o.labelBy, o.up, o.labelBy).map((v) => text(o.major / 2 + o.h * 0.8, -v, v, o.h)),
      ...tree(o.tree),
    ],
  };
}

const VORTEX = "Vortex reticle subtension sheet";

const EBR7C_MRAD = ebr({
  unit: "MRAD", source: `${VORTEX}, EBR-7C MRAD`, line: 0.03, arm: 10.1, up: 10, down: 10, post: 11, postW: 0.5, gap: 0.1, centre: 0.04,
  coarse: 0.2, coarseTo: 4, fine: 0.1, minor: 0.2, mid: 0.3, major: 0.5, majorBy: 1, labelBy: 2, h: 0.4,
  tree: { rows: pairs(TEN, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), step: 0.2, from: 0.2, big: 1, dot: 0.06, bigDot: 0.09, labels: () => true, h: 0.34 },
});

const EBR7C_MOA = ebr({
  unit: "MOA", source: `${VORTEX}, EBR-7C MOA`, line: 0.11, arm: 32.5, up: 32, down: 36, post: 38, postW: 2, gap: 0.3, centre: 0.14,
  coarse: 1, coarseTo: 12, fine: 0.5, minor: 0.65, mid: 1, major: 2, majorBy: 4, labelBy: 4, h: 1.5,
  tree: { rows: pairs(FOURS, [8, 12, 12, 16, 16, 20, 20, 24, 24]), step: 1, from: 1, big: 4, dot: 0.2, bigDot: 0.3, labels: () => true, h: 1.3 },
});

const EBR7D_MRAD = ebr({
  unit: "MRAD", source: `${VORTEX}, EBR-7D MRAD`, line: 0.03, arm: 10.1, up: 10, down: 10, post: 10.5, postW: 0.03, gap: 0.1, centre: 0.03,
  coarse: 0.2, coarseTo: 6, fine: 0.1, minor: 0.125, mid: 0.15, major: 0.4, majorBy: 1, labelBy: 2, h: 0.36,
  tree: { rows: pairs(TEN, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), step: 0.2, from: 0.4, big: 1, dot: 0.06, bigDot: 0.09, labels: (d) => d % 2 === 0, h: 0.34 },
});

const EBR7D_MOA = ebr({
  unit: "MOA", source: "Vortex Razor HD Gen III EBR-7D MOA reticle manual", line: 0.1, arm: 28.5, up: 28, down: 36, post: 38, postW: 0.2, gap: 0.3, centre: 0.1,
  coarse: 1, coarseTo: 16, fine: 0.5, minor: 0.5, mid: 0.75, major: 1.25, majorBy: 4, labelBy: 4, h: 1.3,
  tree: { rows: pairs(FOURS, [8, 12, 12, 16, 16, 20, 20, 24, 24]), step: 1, from: 2, big: 4, dot: 0.15, bigDot: 0.3, labels: () => true, h: 1.2 },
});

const EBR2C_MRAD = ebr({
  unit: "MRAD", source: `${VORTEX}, EBR-2C MRAD`, line: 0.03, arm: 9.1, up: 9, down: 10, post: 11, postW: 0.6, gap: 0.03, centre: 0,
  coarse: 0.5, coarseTo: 5, fine: 0.1, minor: 0.2, mid: 0.4, major: 0.6, majorBy: 1, labelBy: 2, h: 0.36,
  tree: { rows: pairs(TEN, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), step: 0.2, from: 0.4, big: 1, dot: 0.06, bigDot: 0.09, labels: () => false, h: 0.34 },
});

const EBR2C_MOA = ebr({
  unit: "MOA", source: `${VORTEX}, EBR-2C MOA`, line: 0.12, arm: 37, up: 36, down: 36, post: 38, postW: 2, gap: 0.125, centre: 0,
  coarse: 2, coarseTo: 24, fine: 0.5, minor: 0.75, mid: 1.2, major: 2, majorBy: 4, labelBy: 8, h: 1.4,
  tree: { rows: pairs(FOURS, [8, 12, 12, 16, 16, 20, 20, 24, 24]), step: 1, from: 2, big: 4, dot: 0.2, bigDot: 0.3, labels: () => false, h: 1.2 },
});

const EBR4_MOA: Reticle = {
  unit: "MOA",
  source: `${VORTEX}, EBR-4 MOA, true at 25x`,
  marks: [
    ...both((s) => [line(0, 0, s * 20.5, 0, 0.078), line(s * 20.5, 0, s * EDGE, 0, 1.5)]),
    line(0, -EDGE, 0, 20, 0.078),
    line(0, 22, 0, EDGE, 1.5),
    ...ticks("x", steps(1, 12, 1), (v) => (v % 4 ? 1 : 1.5), 0.16),
    ...ticks("x", steps(12.5, 20, 0.5), (v) => (whole(v, 1) ? 1.5 : 0.75), 0.078),
    ...ticks("up", steps(1, 12, 1), (v) => (v % 4 ? 1 : 1.5), 0.16),
    ...ticks("up", steps(12.5, 20, 0.5), (v) => (whole(v, 1) ? 1.5 : 0.75), 0.078),
    ...ticks("down", steps(1, 20, 1), (v) => (v % 4 === 0 ? 8 : v % 2 === 0 ? 4 : 1), 0.16),
    ...steps(4, 20, 4).flatMap((v) => [...both((s) => [text(s * v, -2, v, 1.1)]), text(2, -v, v, 1.1), text(5.2, v, v, 1.1)]),
  ],
};

const DEAD_HOLD: Reticle = {
  unit: "MOA",
  source: `${VORTEX}, Dead-Hold BDC MOA, true at 9x`,
  marks: [
    ...both((s) => [line(0, 0, s * 8, 0, 0.3), line(s * 8, 0, s * EDGE, 0, 0.8)]),
    line(0, -8, 0, 11, 0.3),
    line(0, -8, 0, -EDGE, 0.8),
    line(0, 11, 0, EDGE, 0.8),
    ...ticks("x", [2, 4, 6], () => 1.1, 0.3),
    ...ticks("down", [1.5, 4.5, 7.5], () => 1.1, 0.3),
  ],
};

const V_PLEX: Reticle = {
  unit: "MOA",
  source: `${VORTEX}, V-Plex MOA, true at 9x`,
  marks: [
    ...both((s) => [line(0, 0, s * 2.85, 0, 0.3), line(s * 2.85, 0, s * EDGE, 0, 0.8), line(0, 0, 0, s * 2.85, 0.3), line(0, s * 2.85, 0, s * EDGE, 0.8)]),
  ],
};

const DEG = Math.PI / 180;
const AR_BDC2: Reticle = {
  unit: "MOA",
  source: `${VORTEX}, AR-BDC2 MOA, true at 8x`,
  marks: [
    dot(0, 0, 1),
    // The sheet gives 15.35 across the outside and 1.275 for the ring, open below and at the upper corners.
    ...[[222, 318], [332, 388], [152, 208]].map(([a, b]): Mark => ({ k: "arc", r: 15.35 / 2 - 1.275 / 2, w: 1.275, from: a * DEG, to: b * DEG })),
    line(0, 2.4, 0, 14.6, 0.6),
    line(-2, 2.4, 2, 2.4, 0.6),
    ...([[5.6, 10.4, 5.2], [9.5, 14.1, 7], [14.6, 18.25, 9.1]] as const).flatMap(([y, outer, inner]) => [
      line(-outer / 2, y, outer / 2, y, 0.4),
      ...both((s) => [line((s * inner) / 2, y - 0.5, (s * inner) / 2, y + 0.5, 0.4), line((s * outer) / 2, y - 0.35, (s * outer) / 2, y + 0.35, 0.4)]),
    ]),
    ...both((s) => [line(s * 16.9, 0, s * 29.9, 0, 1)]),
    line(0, 18, 0, 30, 1.5),
  ],
};

const EBR8_MOA: Reticle = {
  unit: "MOA",
  source: `${VORTEX}, EBR-8 BDC MOA`,
  marks: [
    dot(0, 0, 0.75),
    ...[[222, 318], [332, 388], [152, 208]].map(([a, b]): Mark => ({ k: "arc", r: 5, w: 2, from: a * DEG, to: b * DEG })),
    line(0, 2.4, 0, 14.6, 0.45),
    ...([[2.4, 4], [5.6, 3], [9.5, 2.4], [14.6, 2]] as const).map(([y, wide]) => line(-wide / 2, y, wide / 2, y, 0.45)),
    ...([[5.6, 4], [9.5, 5], [14.6, 6]] as const).flatMap(([y, n], i) => both((s) => [dot(s * (2.6 + i), y, 0.35), dot(s * (4.6 + i * 1.6), y, 0.35), text(s * (7.6 + i * 1.7), y, n, 1.8)])),
    ...both((s) => [line(s * 19, 0, s * EDGE, 0, 0.7)]),
    line(0, 19, 0, EDGE, 0.7),
  ],
};

const EBR9_MRAD: Reticle = {
  unit: "MRAD",
  source: `${VORTEX}, EBR-9 MRAD`,
  marks: [
    dot(0, 0, 0.2),
    ...[45, 135, 225, 315].map((mid): Mark => ({ k: "arc", r: 0.6, w: 0.2, from: (mid - 32) * DEG, to: (mid + 32) * DEG })),
    ...both((s) => [line(s * 0.8, 0, s * 8, 0, 0.05), line(s * 8.5, 0, s * EDGE, 0, 0.15), line(s * 10, -0.5, s * 10, 0.5, 0.1), text(s * 10, -0.95, 10, 0.55)]),
    ...ticks("x", steps(1, 8, 0.2), (v) => (whole(v, 1) ? 0.5 : 0.25), 0.05),
    ...steps(2, 8, 2).flatMap((v) => both((s) => [text(s * v, -0.8, v, 0.5)])),
    line(0, 0.8, 0, 11, 0.05),
    line(0, 11.5, 0, EDGE, 0.15),
    ...ticks("down", steps(1, 11, 0.5), (v) => (whole(v, 1) ? 1 : 0.2), 0.05),
    ...steps(1, 11, 1).flatMap((y) => steps(1, [2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5][y - 1], 1).flatMap((x) => both((s) => [dot(s * x, y, 0.2)]))),
    ...steps(2, 10, 2).flatMap((y) => both((s) => [text(s * ([3, 4, 5, 6, 6][y / 2 - 1] + (y < 6 ? 0.8 : 0)), y, y, 0.5)])),
  ],
};

const VMR2_MOA: Reticle = {
  unit: "MOA",
  source: `${VORTEX}, VMR-2 MOA, true at 6x`,
  marks: [
    dot(0, 0, 0.5),
    line(0, -1, 0, -EDGE, 0.6),
    line(0, 1, 0, 45, 0.5),
    line(0, 45, 0, EDGE, 1.75),
    ...both((s) => [line(s, 0, s * 35, 0, 0.5), line(s * 35, 0, s * EDGE, 0, 1.75)]),
    ...ticks("x", steps(4, 16, 4), (v) => (v % 8 ? 1.5 : 3), 0.5),
    ...ticks("down", steps(4, 24, 4), (v) => (v % 8 ? 1.5 : 3), 0.5),
  ],
};

const MOAR: Reticle = {
  unit: "MOA",
  source: "Nightforce MOAR reticle sheet, true at the highest power",
  marks: [
    // A floating two by two cross in the middle, then one MOA marks out to twenty.
    line(-1, 0, 1, 0, 0.14),
    line(0, -1, 0, 1, 0.14),
    ...both((s) => [line(s * 2, 0, s * 20, 0, 0.14), line(s * 21, 0, s * EDGE, 0, 1.7188)]),
    line(0, -2, 0, -10, 0.14),
    line(0, 2, 0, 20, 0.14),
    line(0, 21, 0, EDGE, 1.7188),
    ...both((s) => steps(2, 20, 1).map((v) => (v % 10 === 0 ? line(s * v, -2, s * v, 2, 0.14) : line(s * v, 0, s * v, v % 2 ? 0.5 : 1, 0.14)))),
    ...ticks("up", steps(2, 10, 1), (v) => (v === 10 ? 4 : v % 2 ? 1 : 2), 0.14),
    ...ticks("down", steps(2, 20, 1), (v) => (v % 10 === 0 ? 4 : v % 2 ? 1 : 2), 0.14),
    ...both((s) => [text(s * 10, -2.8, 10, 1.1), text(s * 20, -2.8, 20, 1.1)]),
    text(-3.2, 10, 10, 1.1),
    text(-3.2, 20, 20, 1.1),
  ],
};

const MIL_XT: Reticle = {
  unit: "MRAD",
  source: "Nightforce MIL-XT reticle sheet 2026. The line is .030 to .042 by scope, .033 here.",
  marks: [
    dot(0, 0, 0.05),
    ...both((s) => [line(s * 0.1, 0, s * 10, 0, 0.033), line(s * 10, 0, s * EDGE, 0, 0.5)]),
    line(0, -0.1, 0, -5, 0.033),
    line(0, 0.1, 0, 0.9, 0.033),
    ...both((s) => steps(0.2, 10, 0.2).map((v) => (whole(v, 1) ? line(s * v, -0.3, s * v, 0.3, 0.033) : line(s * v, -0.2, s * v, 0, 0.033)))),
    ...ticks("up", steps(0.2, 5, 0.2), (v) => (whole(v, 1) ? 0.6 : 0.2), 0.033),
    // Below the centre the line breaks at every mil and leaves a floating dot there.
    ...steps(1, 10, 1).flatMap((y) => [dot(0, y, 0.05), line(0, y + 0.1, 0, y + 0.9, 0.033), ...[0.2, 0.4, 0.6, 0.8].map((d) => line(0, y + d, 0.2, y + d, 0.033)), line(-0.2, y + 0.5, 0.2, y + 0.5, 0.033)]),
    ...[0.2, 0.4, 0.6, 0.8].map((d) => line(0, d, 0.2, d, 0.033)),
    ...tree({ rows: pairs(TEN, [3, 3, 3, 3, 4, 4, 4, 4, 5, 5]), step: 0.2, from: 0.4, big: 1, dot: 0.05, bigDot: 0.1, labels: () => false, h: 0.3 }),
    ...TEN.flatMap((y) => both((s) => [text(s * ([3, 3, 3, 3, 4, 4, 4, 4, 5, 5][y - 1] + 0.42), y, y, y % 2 ? 0.2 : 0.4)])),
    ...steps(1.5, 9.5, 1).flatMap((y) => steps(0.5, y < 4 ? 2.5 : 3.5, 1).flatMap((x) => both((s) => [dot(s * x, y, 0.05)]))),
    ...steps(1, 9, 1).flatMap((v) => both((s) => [text(s * v, -0.65, v, 0.26)])),
    ...steps(2, 5, 1).map((v) => text(-0.5, -v, v, 0.26)),
  ],
};

const MIL_C: Reticle = {
  unit: "MRAD",
  source: "Nightforce MIL-C reticle sheet 2026",
  marks: [
    dot(0, 0, 0.05),
    ...both((s) => [line(s * 0.2, 0, s * 5, 0, 0.033), line(s * 5.2, 0, s * EDGE, 0, 0.4)]),
    line(0, -0.2, 0, -5, 0.033),
    line(0, 0.2, 0, 10, 0.033),
    ...ticks("x", steps(0.2, 5, 0.2), (v) => (whole(v, 1) ? 0.6 : 0.2), 0.033),
    ...ticks("up", steps(0.2, 5, 0.2), (v) => (whole(v, 1) ? 0.6 : 0.2), 0.033),
    ...ticks("down", steps(0.2, 10, 0.2), (v) => (whole(v, 1) ? 0.6 : 0.2), 0.033),
    ...steps(1, 4, 1).flatMap((v) => both((s) => [text(s * v, -0.6, v, 0.28)])),
    ...TEN.map((v) => text(-0.6, v, v, 0.28)),
    // The ranging scale sits beside the lower line, two mils wide.
    line(1, 2, 3, 2, 0.033),
    ...steps(0, 2, 0.2).map((d) => line(1 + d, 2, 1 + d, 2 - (whole(d, 1) ? 0.2 : 0.1), 0.033)),
    line(2, 2, 2, 1, 0.033),
  ],
};

const FC_DMX: Reticle = {
  unit: "MRAD",
  source: "Nightforce FC-DMx reticle sheet",
  marks: [
    dot(0, 0, 0.2),
    ...[45, 135, 225, 315].map((mid): Mark => ({ k: "arc", r: 4.25 / 2 - 0.12, w: 0.24, from: (mid - 28) * DEG, to: (mid + 28) * DEG })),
    ...both((s) => [line(s * 2.5, 0, s * 10, 0, 0.06), line(s * 10.4, 0, s * EDGE, 0, 2)]),
    line(0, 13, 0, EDGE, 2),
    ...ticks("x", steps(3, 10, 0.5), (v) => (whole(v, 1) ? 1 : 0.5), 0.06),
    ...both((s) => [text(s * 5, -1.1, 5, 0.6), text(s * 10, -1.4, 10, 0.6)]),
    ...steps(3, 10, 1).flatMap((y) => [dot(0, y, 0.12), ...steps(1, 5, 1).flatMap((x) => both((s) => [dot(s * x, y, 0.12)]))]),
    ...steps(4, 10, 2).flatMap((y) => both((s) => [text(s * 6, y, y, 0.6)])),
  ],
};

const VCT34: Reticle = {
  unit: "MRAD",
  source: "Vector Optics VCT-34FFP reticle manual",
  marks: [
    dot(0, 0, 0.2),
    ...both((s) => [line(s * 0.3, 0, s * 8, 0, 0.04), line(s * 9, 0, s * EDGE, 0, 0.38)]),
    line(0, -0.3, 0, -4, 0.06),
    line(0, 0.3, 0, 10, 0.06),
    line(0, 11, 0, EDGE, 0.38),
    ...ticks("x", steps(0.2, 8, 0.2), (v) => (whole(v, 1) ? 0.5 : 0.16), 0.04),
    ...ticks("up", steps(0.2, 4, 0.2), (v) => (whole(v, 1) ? 0.5 : 0.16), 0.04),
    ...ticks("down", steps(0.2, 10, 0.2), (v) => (whole(v, 1) ? 0.5 : 0.16), 0.04),
    ...steps(1, 8, 1).flatMap((v) => both((s) => [text(s * v, -0.55, v, 0.3)])),
    ...steps(1, 4, 1).map((v) => text(0.5, -v, v, 0.3)),
    ...tree({ rows: pairs(TEN, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), step: 0.2, from: 0.4, big: 1, dot: 0.08, bigDot: 0.11, labels: (d) => d < 10, h: 0.3 }),
  ],
};

const MPX1: Reticle = {
  unit: "MRAD",
  source: "Vector Optics MPX1 FFP reticle manual",
  marks: [
    // The text of the manual says a 0.1 MIL dot, its drawing says 0.2. The drawing is followed.
    dot(0, 0, 0.2),
    ...both((s) => [line(s * 0.5, 0, s * 5, 0, 0.06), line(s * 5.2, 0, s * EDGE, 0, 0.5)]),
    line(0, -0.5, 0, -5, 0.06),
    line(0, 0.5, 0, 10, 0.06),
    line(0, 10.4, 0, EDGE, 0.5),
    ...ticks("x", steps(1, 5, 0.5), (v) => (whole(v, 1) ? 1 : 0.4), 0.06),
    ...both((s) => steps(4.2, 4.8, 0.2).map((v) => line(s * v, 0, s * v, 0.2, 0.04))),
    ...ticks("up", steps(1, 5, 0.5), (v) => (v === 5 ? 1 : whole(v, 1) ? 0.6 : 0.3), 0.06),
    ...ticks("down", steps(1, 10, 0.5), (v) => (whole(v, 2) ? 1 : whole(v, 1) ? 0.6 : 0.3), 0.06),
    ...steps(2, 10, 2).map((v) => text(-1.1, v, v, 0.6)),
  ],
};

/** The numbered cross the game draws itself, for glass whose maker publishes no drawing. */
export const SCALE_CROSS = "Scale cross";

export const RETICLES: Record<string, Reticle> = {
  "EBR-7C MRAD": EBR7C_MRAD,
  "EBR-7C MOA": EBR7C_MOA,
  "EBR-7D MRAD": EBR7D_MRAD,
  "EBR-7D MOA": EBR7D_MOA,
  "EBR-2C MRAD": EBR2C_MRAD,
  "EBR-2C MOA": EBR2C_MOA,
  "EBR-4 MOA": EBR4_MOA,
  "Dead-Hold BDC MOA": DEAD_HOLD,
  "V-Plex MOA": V_PLEX,
  "AR-BDC2 MOA": AR_BDC2,
  "EBR-8 MOA": EBR8_MOA,
  "EBR-9 MRAD": EBR9_MRAD,
  "VMR-2 MOA": VMR2_MOA,
  MOAR,
  "MIL-XT": MIL_XT,
  "MIL-C": MIL_C,
  "FC-DMx": FC_DMX,
  "VCT-34FFP": VCT34,
  MPX1,
};

export function publishedReticle(name: string | undefined): Reticle | null {
  return (name && RETICLES[name]) || null;
}
