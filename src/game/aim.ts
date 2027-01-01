/**
 * Free aim. The player holds the rifle somewhere, the body moves it, and recoil throws it off.
 * All angles are radians from the straight line to the target centre: +yaw right, +pitch up.
 */

import { supportById, type GearLoadout } from "../data/gear";
import type { Position } from "../data/schema";
import type { ShooterState } from "./shooter";

const MOA = Math.PI / (180 * 60);
const DEG = Math.PI / 180;

/**
 * Steady-hold wobble with no support, MOA. Teaching approximations, not measured data.
 * supportFactor() brings these down for the bipod, bag and sling.
 */
const SWAY_MOA: Record<Position, number> = {
  bench: 0.32,
  prone: 0.6,
  sitting: 1.5,
  kneeling: 2.4,
  standing: 4.6,
  barricade: 1.7,
};

/** Recoil peak on an unsupported bare-muzzle .223, MOA. Approximate. */
const KICK_MOA: Record<Position, number> = {
  bench: 62,
  prone: 58,
  sitting: 84,
  kneeling: 98,
  standing: 120,
  barricade: 86,
};

const SPRING = 9;
/** What the kick below comes to for the owner's kit on the bench, MOA. The slowed showing scales from it. */
const OWN_KICK_MOA = 28.2;

export interface AimState {
  /** Where the player holds the rifle. */
  yaw: number;
  pitch: number;
  /** Extra lean the player adds, degrees. */
  cantDeg: number;
  swayYaw: number;
  swayPitch: number;
  kickYaw: number;
  kickPitch: number;
  kickVelYaw: number;
  kickVelPitch: number;
  time: number;
  /** Stiffness of the recoil, 1/s. Each shot sets its own. */
  spring: number;
  /** After a shot the rifle settles upright on its rest. The player's own lean ends this. */
  levelling: boolean;
}

export interface AimLimits {
  yaw: number;
  pitchUp: number;
  pitchDown: number;
  cantMinDeg: number;
  cantMaxDeg: number;
}

export function freshAim(yaw = 0, pitch = 0): AimState {
  return {
    yaw,
    pitch,
    cantDeg: 0,
    swayYaw: 0,
    swayPitch: 0,
    kickYaw: 0,
    kickPitch: 0,
    kickVelYaw: 0,
    kickVelPitch: 0,
    time: 0,
    spring: SPRING,
    levelling: false,
  };
}

export function aimYaw(a: AimState): number {
  return a.yaw + a.swayYaw + a.kickYaw;
}

export function aimPitch(a: AimState): number {
  return a.pitch + a.swayPitch + a.kickPitch;
}

/** Point under the reticle on the target plane, metres from the target centre. */
export function aimPointM(a: AimState, eyeToTargetM: number): { xM: number; yM: number } {
  return { xM: Math.tan(aimYaw(a)) * eyeToTargetM, yM: Math.tan(aimPitch(a)) * eyeToTargetM };
}

export function onBipod(position: Position, bipod: boolean): boolean {
  return bipod && (position === "bench" || position === "prone" || position === "sitting" || position === "barricade");
}

/** Bipod pan and tilt are published totals, so each side gets half. Unpublished heads get a small approximate swivel. */
export function aimLimits(position: Position, load: GearLoadout): AimLimits {
  const support = supportById(load.bipodId);
  if (support && onBipod(position, true)) {
    const pan = (support.panDeg || 20) / 2;
    const tilt = (support.tiltDeg || 16) / 2;
    return {
      yaw: pan * DEG,
      pitchUp: 9 * DEG,
      pitchDown: 6 * DEG,
      // The lean already dialled on the gear page uses part of the same travel.
      cantMinDeg: Math.min(0, -tilt + load.bipodCantDeg),
      cantMaxDeg: Math.max(0, tilt + load.bipodCantDeg),
    };
  }
  return { yaw: 48 * DEG, pitchUp: 22 * DEG, pitchDown: 14 * DEG, cantMinDeg: -30, cantMaxDeg: 30 };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function clampAim(a: AimState, lim: AimLimits): void {
  a.yaw = clamp(a.yaw, -lim.yaw, lim.yaw);
  a.pitch = clamp(a.pitch, -lim.pitchDown, lim.pitchUp);
  a.cantDeg = clamp(a.cantDeg, lim.cantMinDeg, lim.cantMaxDeg);
}

export function moveAim(a: AimState, dYaw: number, dPitch: number, lim: AimLimits): void {
  a.yaw += dYaw;
  a.pitch += dPitch;
  clampAim(a, lim);
}

export function leanAim(a: AimState, dDeg: number, lim: AimLimits): void {
  if (dDeg) a.levelling = false;
  a.cantDeg += dDeg;
  clampAim(a, lim);
}

/** Radians per mouse pixel. The picture follows the hand 1:1 at sensitivity 1, so 2x is fast and 7x is slow. */
export function radiansPerPixel(fovDeg: number, viewPx: number, sensitivity: number): number {
  return ((fovDeg * DEG) / Math.max(viewPx, 1)) * sensitivity;
}

/** Stick deflection to turn rate, radians per second. The curve leaves room for fine work near the centre. */
export function stickRate(axis: number, fovDeg: number, sensitivity: number): number {
  const dead = 0.12;
  const mag = Math.abs(axis);
  if (mag <= dead) return 0;
  const t = Math.min(1, (mag - dead) / (1 - dead));
  return Math.sign(axis) * t ** 2.2 * fovDeg * DEG * 0.9 * sensitivity;
}

/** Holding the breath steadies the rifle for a few seconds, then the body asks for air. */
export function breathHoldFactor(s: ShooterState): number {
  if (s.holding) return s.holdS < 6 ? 0.45 : Math.min(2, 0.45 + (s.holdS - 6) * 0.28);
  return 1;
}

/** One-number size of the wobble, MOA. The coach reports this as the shooter's share. */
export function swaySizeMoa(s: ShooterState, support: number): number {
  return SWAY_MOA[s.position] * support * breathHoldFactor(s) * (1 + s.exertion * 0.6);
}

export function tickAim(a: AimState, s: ShooterState, support: number, dt: number): void {
  a.time += dt;
  const t = a.time;
  const size = swaySizeMoa(s, support) * MOA;
  // Slow drift plus a small muscle tremor. The frequencies share no common period, so it never loops visibly.
  const driftX = Math.sin(t * 1.13) * 0.62 + Math.sin(t * 2.71 + 1.3) * 0.36 + Math.sin(t * 0.47 + 4) * 0.5;
  const driftY = Math.sin(t * 0.97 + 2.1) * 0.58 + Math.sin(t * 2.33 + 0.4) * 0.34 + Math.sin(t * 0.41 + 1) * 0.42;
  const tremorX = Math.sin(t * 49.3) * 0.07 + Math.sin(t * 57.9 + 2) * 0.06;
  const tremorY = Math.sin(t * 52.7 + 1) * 0.07 + Math.sin(t * 61.1) * 0.06;
  // The chest lifts the stock, so the muzzle dips on the inhale and rests at the pause.
  const inhale = s.breath < 0.72 ? Math.sin((Math.PI * s.breath) / 0.72) ** 2 : 0;
  const breath = -inhale * SWAY_MOA[s.position] * support * 1.9 * MOA;
  // Two quick bumps per heartbeat.
  const beat = Math.exp(-(((s.heart - 0.12) / 0.05) ** 2)) - 0.45 * Math.exp(-(((s.heart - 0.3) / 0.07) ** 2));
  const pulse = beat * (0.28 + s.exertion * 0.7) * SWAY_MOA[s.position] * support * MOA;
  a.swayYaw = (driftX + tremorX) * size + pulse * 0.35;
  a.swayPitch = (driftY + tremorY) * size + breath + pulse;

  if (a.levelling) {
    a.cantDeg *= Math.exp(-dt * 6);
    if (Math.abs(a.cantDeg) < 0.05) {
      a.cantDeg = 0;
      a.levelling = false;
    }
  }

  // Critically damped return from recoil, in small steps so a slow frame cannot blow it up.
  for (let left = dt; left > 0; left -= 0.01) {
    const h = Math.min(0.01, left);
    a.kickVelYaw += (-2 * a.spring * a.kickVelYaw - a.spring * a.spring * a.kickYaw) * h;
    a.kickVelPitch += (-2 * a.spring * a.kickVelPitch - a.spring * a.spring * a.kickPitch) * h;
    a.kickYaw += a.kickVelYaw * h;
    a.kickPitch += a.kickVelPitch * h;
  }
}

export interface KickContext {
  position: Position;
  support: number;
  suppressed: boolean;
  bipodLoaded: boolean;
  /** Free recoil against the owner's kit. */
  recoil?: number;
  /** 0–1. Reduced-motion players get a small jump. */
  jump?: number;
  /** The short jump of a slowed shot: top in MOA for the owner's kit, and stiffness in 1/s². */
  soft?: { peakMoa: number; stiffness: number };
}

/** Throw the view. It springs back to where the player held, and the rifle settles level. */
export function kickAim(a: AimState, ctx: KickContext, rng: () => number = Math.random): void {
  const steadied = 0.55 + 0.45 * Math.min(1.4, ctx.support);
  const peak =
    KICK_MOA[ctx.position] * steadied * (ctx.suppressed ? 0.72 : 1) * (ctx.bipodLoaded ? 0.85 : 1.1) * (ctx.recoil ?? 1) * (0.85 + rng() * 0.3) * MOA;
  const side = (rng() - 0.35) * 0.7 * peak;
  a.spring = ctx.soft ? Math.sqrt(ctx.soft.stiffness) : SPRING;
  const jump = (ctx.jump ?? 1) * (ctx.soft ? ctx.soft.peakMoa / OWN_KICK_MOA : 1) * a.spring * Math.E;
  a.kickVelPitch += peak * jump;
  a.kickVelYaw += side * jump;
  a.levelling = true;
}

/** A fresh target is near the glass but not under the cross. The player brings it in. */
export function startOffTarget(fovDeg: number, lim: AimLimits, rng: () => number = Math.random): AimState {
  const side = rng() < 0.5 ? -1 : 1;
  const a = freshAim(side * fovDeg * DEG * (0.16 + rng() * 0.12), fovDeg * DEG * (rng() - 0.5) * 0.18);
  clampAim(a, lim);
  return a;
}
