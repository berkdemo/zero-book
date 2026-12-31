/** Two players taking turns on one computer. Smaller mean group wins. Pure rules. */
import { extremeSpreadM } from "./dispersion";
import { moaAt } from "./growth";

export interface Pair {
  names: [string, string];
  /** Groups each player shoots. */
  rounds: number;
  /** Size of every finished group in MOA, by player. */
  moa: [number[], number[]];
  /** The group is over and the other player has not sat down yet. */
  waiting: boolean;
}

/** The size of a group in MOA. With a shot off the paper it is measured from the aim, so a tight group in the grass cannot win. */
export function pairSize(shots: { xM: number; yM: number }[], rangeM: number, allOnPaper: boolean): number {
  const spread = extremeSpreadM(shots);
  return moaAt(allOnPaper ? spread : Math.max(spread, 2 * Math.max(...shots.map((s) => Math.hypot(s.xM, s.yM)))), rangeM);
}

export const startPair = (a: string, b: string, rounds: number, first: [string, string]): Pair => ({
  names: [a.trim().slice(0, 20) || first[0], b.trim().slice(0, 20) || first[1]],
  rounds: Math.max(1, Math.min(10, Math.round(rounds) || 1)),
  moa: [[], []],
  waiting: false,
});

/** Whose group is next: the one with fewer, the first player on a tie. */
export const turnOf = (p: Pair): 0 | 1 => (p.moa[1].length < p.moa[0].length ? 1 : 0);
export const over = (p: Pair): boolean => p.moa.every((g) => g.length >= p.rounds);

export function finishGroup(p: Pair, moa: number): Pair {
  if (over(p) || p.waiting) return p;
  const next: Pair = { ...p, moa: [[...p.moa[0]], [...p.moa[1]]], waiting: true };
  next.moa[turnOf(p)].push(moa);
  return next;
}

export const meanOf = (p: Pair, who: 0 | 1): number | null => (p.moa[who].length ? p.moa[who].reduce((s, v) => s + v, 0) / p.moa[who].length : null);

/** 0 or 1, "tie" within a hundredth of an MOA, or null while it goes on. */
export function winner(p: Pair): 0 | 1 | "tie" | null {
  if (!over(p)) return null;
  const d = meanOf(p, 0)! - meanOf(p, 1)!;
  return Math.abs(d) < 0.01 ? "tie" : d < 0 ? 0 : 1;
}
