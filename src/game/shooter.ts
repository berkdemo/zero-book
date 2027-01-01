import type { Position } from "../data/schema";
import { gauss } from "./dispersion";

export interface ShooterState {
  breath: number;
  heart: number;
  exertion: number;
  lastShotAt: number;
  position: Position;
  trigger: number;
  pressing: boolean;
  /** Player is holding the breath. */
  holding: boolean;
  /** Seconds of air debt. Climbs while holding and falls back after. */
  holdS: number;
}

/** One breath in and out at rest, seconds. */
export const BREATH_S = 4.2;

/** Seconds a held breath keeps the rifle still. */
export const HOLD_S = 7;

const POSITION_MOA: Record<Position, number> = {
  bench: 0.18,
  prone: 0.28,
  sitting: 0.48,
  kneeling: 0.78,
  standing: 1.45,
  barricade: 0.9,
};

export function freshShooter(position: Position): ShooterState {
  return {
    breath: 0,
    heart: 0,
    exertion: 0.08,
    lastShotAt: 0,
    position,
    trigger: 0,
    pressing: false,
    holding: false,
    holdS: 0,
  };
}

/** Advance breath, pulse and recovery. dt in seconds. */
export function tickShooter(s: ShooterState, dt: number, now: number): void {
  if (s.holding) {
    s.holdS += dt;
    if (s.holdS > 6) s.exertion = Math.min(1, s.exertion + dt * 0.12);
  } else {
    s.holdS = Math.max(0, s.holdS - dt * 1.6);
    s.breath = (s.breath + dt / BREATH_S) % 1;
  }
  const bpm = 68 + s.exertion * 46;
  s.heart = (s.heart + dt * (bpm / 60)) % 1;
  const since = (now - s.lastShotAt) / 1000;
  if (since > 1.2) s.exertion = Math.max(0.06, s.exertion - dt * 0.08);
  if (s.pressing) s.trigger = Math.min(1, s.trigger + dt / PULL_S);
}

/** A held breath counts until the air runs out. Otherwise the natural respiratory pause sits near the bottom of the exhale, phase ~0.72–0.92. */
export function inRespiratoryPause(s: ShooterState): boolean {
  if (s.holding) return s.holdS < HOLD_S;
  return s.breath >= 0.72 && s.breath <= 0.92;
}

/** Where the slack of the trigger ends and it stands against the wall, as a share of the press. From here a shot breaks clean. */
export const WALL = 0.82;

/** A full press takes this long. */
const PULL_S = 0.55;

/** Pictures longer than a twentieth of a second are cut short, so on a slow computer the press would lag behind the finger. The clock sets it right. */
export function catchUp(s: ShooterState, heldS: number): void {
  if (s.pressing) s.trigger = Math.max(s.trigger, Math.min(1, heldS / PULL_S));
}

export function beginPress(s: ShooterState): void {
  s.pressing = true;
  s.trigger = 0;
}

export function releasePress(s: ShooterState, now: number): { quality: number; broke: boolean } {
  s.pressing = false;
  // A short click still fires. A rushed press is a poor shot, not a missed input.
  const broke = true;
  const timing = s.trigger >= WALL ? 1 - Math.abs(s.trigger - 0.94) * 1.4 : 0.28 + s.trigger * 0.2;
  const pause = inRespiratoryPause(s) ? 1 : 0.45;
  const quality = Math.max(0.15, Math.min(1, timing * pause));
  s.trigger = 0;
  if (broke) {
    const gap = (now - s.lastShotAt) / 1000;
    s.exertion = Math.min(1, s.exertion + (gap < 2.2 ? 0.22 : 0.08));
    s.lastShotAt = now;
  }
  return { quality, broke };
}

/**
 * What the trigger finger adds when the player aims freely. Breath, pulse and position
 * already moved the reticle on screen, so they must not be charged to the shot twice.
 */
export function triggerJerkM(
  rangeM: number,
  quality: number,
  rng: () => number = Math.random,
): { xM: number; yM: number; explainMoa: number } {
  const sigmaMoa = (1 - quality) * 0.55;
  const sigmaM = Math.tan((sigmaMoa * Math.PI) / (180 * 60)) * rangeM;
  return { xM: gauss(rng) * sigmaM, yM: gauss(rng) * sigmaM, explainMoa: sigmaMoa };
}

export function shooterOffsetM(
  s: ShooterState,
  rangeM: number,
  quality: number,
  support = 1,
  rng: () => number = Math.random,
): { xM: number; yM: number; explainMoa: number } {
  const base = POSITION_MOA[s.position] * support;
  const breath = inRespiratoryPause(s) ? 0.08 : 0.28 + Math.sin(s.breath * Math.PI * 2) * 0.12;
  const pulse = 0.06 + s.exertion * 0.22;
  const trigger = (1 - quality) * 0.55;
  const sigmaMoa = Math.hypot(base, breath, pulse, trigger);
  const sigmaRad = (sigmaMoa * Math.PI) / (180 * 60);
  const sigmaM = Math.tan(sigmaRad) * rangeM;
  // Heartbeat nudges the rifle on a regular beat, not only as noise.
  const beat = Math.sin(s.heart * Math.PI * 2) * pulse * 0.35;
  const beatM = Math.tan((beat * Math.PI) / (180 * 60)) * rangeM;
  return {
    xM: gauss(rng) * sigmaM + beatM * 0.35,
    yM: gauss(rng) * sigmaM + beatM,
    explainMoa: sigmaMoa,
  };
}
