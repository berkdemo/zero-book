import { turretError } from "./dispersion";
import { describe, expect, it } from "vitest";
import { defaultLoadout, profileFromLoadout } from "../data/gear";
import type { Position } from "../data/schema";
import { scopeFovDeg } from "../render/fov";
import {
  aimLimits,
  aimPitch,
  aimPointM,
  aimYaw,
  freshAim,
  kickAim,
  leanAim,
  moveAim,
  radiansPerPixel,
  stickRate,
  tickAim,
} from "./aim";
import { fireRound, freshRifle, saveMechanicalZero } from "./rifle";
import { freshShooter, tickShooter } from "./shooter";
import { supportFactor } from "./support";

const MOA = Math.PI / (180 * 60);
const DEG = Math.PI / 180;
const load = defaultLoadout();
const mid = () => 0.5;

function swayRms(position: Position, support: number, hold = false): number {
  const s = freshShooter(position);
  const a = freshAim();
  s.holding = hold;
  let sum = 0;
  let n = 0;
  for (let t = 0; t < 5; t += 1 / 60) {
    tickShooter(s, 1 / 60, t * 1000);
    tickAim(a, s, support, 1 / 60);
    sum += (aimYaw(a) ** 2 + aimPitch(a) ** 2) / MOA ** 2;
    n++;
  }
  return Math.sqrt(sum / n);
}

describe("free aim", () => {
  it("keeps the bipod inside the MAG933 pan and tilt", () => {
    const lim = aimLimits("prone", load);
    const a = freshAim();
    moveAim(a, 2, 0, lim);
    expect(a.yaw / DEG).toBeCloseTo(20, 6);
    leanAim(a, 90, lim);
    expect(a.cantDeg).toBe(25 + load.bipodCantDeg);
    expect(aimLimits("standing", load).yaw).toBeGreaterThan(lim.yaw);
  });

  it("moves all the time, and bag, bipod, position and breath hold calm it", () => {
    const steady = supportFactor("bench", { bipod: true, rearBag: true, sling: false }, load);
    expect(swayRms("bench", steady)).toBeGreaterThan(0.03);
    expect(swayRms("bench", steady)).toBeLessThan(swayRms("bench", 1));
    expect(swayRms("prone", 1)).toBeLessThan(swayRms("standing", 1));
    expect(swayRms("standing", 1, true)).toBeLessThan(swayRms("standing", 1) * 0.7);
  });

  it("turns faster at 2x than at 7x, by the magnification ratio", () => {
    const at = (mag: number) => radiansPerPixel(scopeFovDeg(100, 0.28, mag), 500, 1);
    expect(at(2) / at(7)).toBeGreaterThan(3);
    expect(stickRate(1, scopeFovDeg(100, 0.28, 2), 1)).toBeGreaterThan(stickRate(1, scopeFovDeg(100, 0.28, 7), 1) * 3);
    expect(stickRate(0.08, 5, 1)).toBe(0);
  });

  it("kicks up on the shot, returns to the hold and settles level", () => {
    const a = freshAim(3 * MOA, -2 * MOA);
    a.cantDeg = 9;
    const s = freshShooter("bench");
    kickAim(a, { position: "bench", support: 0.43, suppressed: true, bipodLoaded: true }, mid);
    let peak = 0;
    for (let t = 0; t < 2; t += 1 / 60) {
      tickAim(a, s, 0, 1 / 60);
      peak = Math.max(peak, aimPitch(a));
    }
    expect(peak / MOA).toBeGreaterThan(18);
    expect(aimPitch(a) / MOA).toBeCloseTo(-2, 1);
    expect(aimYaw(a) / MOA).toBeCloseTo(3, 1);
    expect(a.cantDeg).toBe(0);
  });

  it("survives a slow frame", () => {
    const a = freshAim();
    kickAim(a, { position: "standing", support: 1, suppressed: false, bipodLoaded: false }, mid);
    for (let i = 0; i < 40; i++) tickAim(a, freshShooter("standing"), 1, 0.05);
    expect(Math.abs(a.kickPitch / MOA)).toBeLessThan(1);
  });

  it("sends the bullet where the reticle is at the break, not to the paper centre", () => {
    const rifle = freshRifle(profileFromLoadout(load), 100);
    saveMechanicalZero(rifle, 100);
    const a = freshAim(12 * MOA, -7 * MOA);
    const aim = aimPointM(a, 100);
    const fire = (aimM: { xM: number; yM: number }) =>
      fireRound(rifle, 100, { shooter: freshShooter("bench"), triggerQuality: 1, aimM }, mid);
    const centred = fire({ xM: 0, yM: 0 });
    const off = fire(aim);
    expect(off.xM - centred.xM).toBeCloseTo(aim.xM, 6);
    expect(off.yM - centred.yM).toBeCloseTo(aim.yM, 6);
    expect(aim.xM).toBeCloseTo(0.349, 2);
  });
});

describe("turret share of a group", () => {
  const moa = (m: number) => (m / 100) * (10800 / Math.PI);

  it("leaves out a reticle that was held off centre", () => {
    const aimM = { xM: 1, yM: 0.5 };
    const error = turretError([{ xM: 1.02, yM: 0.47, aimM }, { xM: 1.04, yM: 0.49, aimM }], 100);
    expect(error.heldOff).toBe(true);
    expect(moa(error.xM)).toBeCloseTo(1.03, 1);
    expect(error.yM).toBeCloseTo(-0.02, 5);
  });

  it("keeps the whole error when the reticle was on the centre", () => {
    const aimM = { xM: 0.005, yM: 0 };
    const error = turretError([{ xM: 0.1, yM: 0.05, aimM }], 100);
    expect(error).toEqual({ xM: 0.1, yM: 0.05, heldOff: false });
  });
});
