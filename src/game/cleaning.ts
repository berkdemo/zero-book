/** Cleaning a bore, as a small exercise: the right tool, from the chamber, in the right order. */
export type Tool = "solvent" | "brush" | "dry" | "oil";

export interface Bore {
  /** 0 clean to 1 filthy. */
  carbon: number;
  /** Solvent in the bore, and how long it has worked, seconds. */
  wet: boolean;
  soakS: number;
  oiled: boolean;
  strokes: number;
  wrongWay: number;
}

export function startBore(rounds: number): Bore {
  return { carbon: Math.min(1, 0.25 + rounds / 500), wet: false, soakS: 0, oiled: false, strokes: 0, wrongWay: 0 };
}

export const CLEAN = 0.06;
/** Solvents ask for minutes. The bench runs the clock at sixty times. */
export const SOAK_S = 300;

export type Verdict = "good" | "dryBrush" | "tooSoon" | "wrongWay" | "stillDirty" | "done";

/** One full stroke of the rod. */
export function stroke(b: Bore, tool: Tool, fromChamber: boolean): Verdict {
  if (!fromChamber) {
    b.wrongWay += 1;
    return "wrongWay";
  }
  b.strokes += 1;
  if (tool === "solvent") {
    b.carbon *= b.wet ? 0.9 : 0.8;
    b.wet = true;
    b.soakS = 0;
    b.oiled = false;
    return "good";
  }
  if (tool === "brush") {
    if (!b.wet) return "dryBrush";
    const soaked = Math.min(1, b.soakS / SOAK_S);
    b.carbon *= 1 - 0.1 - 0.2 * soaked;
    return soaked < 0.5 ? "tooSoon" : "good";
  }
  if (tool === "dry") {
    b.carbon *= b.wet ? 0.6 : 0.97;
    b.wet = false;
    return b.carbon > CLEAN ? "stillDirty" : "good";
  }
  if (b.carbon > CLEAN || b.wet) return "stillDirty";
  b.oiled = true;
  return "done";
}

export function soak(b: Bore, seconds: number): void {
  if (b.wet) b.soakS += seconds;
}
