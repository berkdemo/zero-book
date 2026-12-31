/** How fast to draw and how many pixels to spend, from the player's choices, the display and the power source. */

import type { QualityPreset } from "../render/range3d";

export type BatterySaver = "auto" | "on" | "off";

export interface PaceChoice {
  /** Frames per second at most. 0 means as many as the display shows. */
  fpsCap: number;
  batterySaver: BatterySaver;
  /** Frames per second while saving. */
  batteryFps: number;
}

export interface Pace {
  cap: number;
  /** The rate the picture is tuned for. Below it, pixels are dropped. */
  target: number;
  /** Share of the preset's pixels. */
  scale: number;
  saving: boolean;
}

export function paceFor(choice: PaceChoice, displayHz: number, onBattery: boolean): Pace {
  const saving = choice.batterySaver === "on" || (choice.batterySaver === "auto" && onBattery);
  const caps = [choice.fpsCap, saving ? choice.batteryFps : 0].filter((v) => v > 0);
  const cap = caps.length ? Math.min(...caps) : 0;
  return { cap, target: Math.min(cap || 120, displayHz, 120), scale: saving ? 0.75 : 1, saving };
}

/** True when the next picture is due. A little early counts, because the display only offers whole beats. */
export function frameDue(now: number, last: number, cap: number): boolean {
  return cap <= 0 || now - last >= 1000 / cap - 2;
}

/** The preset for a machine that needs `ms` for one picture at "high". A quarter of the time is left for the rest. */
export function presetFor(ms: number, targetFps: number): QualityPreset {
  const budget = (1000 / targetFps) * 0.75;
  if (ms <= budget * 0.45) return "ultra";
  if (ms <= budget) return "high";
  if (ms <= budget * 2) return "medium";
  return "low";
}

/**
 * Trackpad steps come from a finger that travels a few centimetres. Slow moves are finer than the finger, for
 * holding on the bull; quick ones go further, for crossing the lane in one stroke.
 */
export function trackpadGain(pixels: number): number {
  return Math.min(2.2, 0.55 + Math.max(0, pixels - 1) * 0.09);
}
