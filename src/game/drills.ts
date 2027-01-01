/** Exercises that judge themselves: turret tests, the pause between breaths, the second shot. Pure rules. */
import { clickRadians, offsetToMoa } from "../ballistics/units";

export type Exam = "box" | "tall";
/** What the worn example scope loses of every dial. */
export const WORN_TRACKING = 0.15;

export interface ExamShot {
  xM: number;
  yM: number;
  /** Where the reticle stood. A hold error is not the turret's. */
  aimM?: { xM: number; yM: number };
  /** Turret clicks at the shot, from the first shot of the exam. */
  up: number;
  right: number;
}

/** Turret positions in order, clicks from the start. About 4 MOA a side, or 4 MOA a step up a tall target. */
export function examPlan(exam: Exam, scope: { unit: "MOA" | "MRAD"; clickValue: number }): { up: number; right: number }[] {
  const n = Math.round(clickRadians("MOA", 4) / clickRadians(scope.unit, scope.clickValue));
  return exam === "box"
    ? [[0, 0], [n, 0], [n, n], [0, n], [0, 0]].map(([up, right]) => ({ up, right }))
    : [0, 1, 2, 3].map((i) => ({ up: i * n, right: 0 }));
}

export interface ExamResult {
  /** Measured travel over dialled travel, 1 is perfect. */
  track: number;
  /** Farthest corner from where it belongs, MOA. */
  worstMoa: number;
  /** Distance between the first and the last hit of the box, MOA. Null for the tall target. */
  returnMoa: number | null;
  /** True when the miss is larger than the rifle's own scatter can explain. */
  faulty: boolean;
}

/** One hole a corner carries the scatter of the rifle, so only a plain error is called one. */
const SCATTER_MOA = 1;

export function readExam(exam: Exam, shots: ExamShot[], scope: { unit: "MOA" | "MRAD"; clickValue: number }, rangeM: number): ExamResult {
  const click = Math.tan(clickRadians(scope.unit, scope.clickValue)) * rangeM;
  const at = shots.map((s) => ({ x: s.xM - (s.aimM?.xM ?? 0), y: s.yM - (s.aimM?.yM ?? 0), wantX: s.right * click, wantY: s.up * click }));
  const mean = (f: (s: (typeof at)[number]) => number) => at.reduce((n, s) => n + f(s), 0) / at.length;
  const [mx, my, wx, wy] = [mean((s) => s.x), mean((s) => s.y), mean((s) => s.wantX), mean((s) => s.wantY)];
  // Least squares of measured against dialled, both axes together.
  let over = 0;
  let under = 0;
  for (const s of at) {
    over += (s.wantX - wx) * (s.x - mx) + (s.wantY - wy) * (s.y - my);
    under += (s.wantX - wx) ** 2 + (s.wantY - wy) ** 2;
  }
  const track = under > 0 ? over / under : 1;
  const worst = Math.max(...at.map((s) => Math.hypot(s.x - mx - (s.wantX - wx), s.y - my - (s.wantY - wy))));
  const [a, z] = [at[0], at[at.length - 1]];
  const farthest = Math.max(...at.map((s) => Math.hypot(s.wantX - at[0].wantX, s.wantY - at[0].wantY)));
  return {
    track,
    worstMoa: offsetToMoa(worst, rangeM),
    returnMoa: exam === "box" ? offsetToMoa(Math.hypot(z.x - a.x, z.y - a.y), rangeM) : null,
    faulty: offsetToMoa(Math.abs(track - 1) * farthest, rangeM) > SCATTER_MOA * 0.7,
  };
}

/** 0 to 100 for the moment of the break: 100 in the middle of the still part, 0 half a second outside it. `breath` is the phase, 0 to 1. */
export function pauseScore(breath: number, cycleS: number): number {
  const [from, to] = [0.72, 0.92];
  const middle = (from + to) / 2;
  const off = Math.min(Math.abs(breath - middle), 1 - Math.abs(breath - middle)) * cycleS;
  const inside = ((to - from) / 2) * cycleS;
  return Math.round(off <= inside ? 100 - (off / inside) * 30 : Math.max(0, 70 - ((off - inside) / 0.5) * 70));
}

/** The second shot: how long the sight took to come back and how far the two hits lie apart. */
export function pairRead(first: { xM: number; yM: number }, second: { xM: number; yM: number }, splitS: number, rangeM: number): { splitS: number; apartMoa: number; steady: boolean } {
  const apartMoa = offsetToMoa(Math.hypot(second.xM - first.xM, second.yM - first.yM), rangeM);
  return { splitS, apartMoa, steady: apartMoa <= 3 };
}
