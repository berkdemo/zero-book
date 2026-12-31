/** How the rifle feels in the hands, in numbers. Backlog phase 4. */
import { describe, expect, it } from "vitest";
import type { Position } from "../data/schema";
import { freshAim, radiansPerPixel, stickRate, tickAim } from "./aim";
import { freshShooter, tickShooter } from "./shooter";

const POSITIONS: Position[] = ["bench", "prone", "kneeling", "standing"];
/** A minute of holding still, sixty steps a second. */
function hold(position: Position, support = 1, seconds = 60) {
  const s = freshShooter(position);
  const a = freshAim();
  const path: { yaw: number; pitch: number; breath: number }[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    tickShooter(s, 1 / 60, 1e6 + i * 16.7);
    tickAim(a, s, support, 1 / 60);
    path.push({ yaw: a.swayYaw, pitch: a.swayPitch, breath: s.breath });
  }
  const rms = Math.sqrt(path.reduce((n, p) => n + p.yaw ** 2 + p.pitch ** 2, 0) / path.length);
  return { path, rms };
}

describe("the feel of the rifle", () => {
  it("is steadiest on the bench and loosest standing", () => {
    const sizes = POSITIONS.map((p) => hold(p).rms);
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
    expect(hold("bench", 0.5).rms).toBeLessThan(sizes[0]);
  });
  it("breathes ten to sixteen times a minute", () => {
    const { path } = hold("bench");
    const breaths = path.filter((p, i) => i && p.breath < path[i - 1].breath).length;
    expect(breaths).toBeGreaterThanOrEqual(10);
    expect(breaths).toBeLessThanOrEqual(16);
  });
  it("rests at the end of the breath out", () => {
    const { path } = hold("bench", 1, 120);
    const spread = (from: number, to: number) => {
      const v = path.filter((p) => p.breath >= from && p.breath < to).map((p) => p.pitch);
      const mean = v.reduce((n, x) => n + x, 0) / v.length;
      return Math.sqrt(v.reduce((n, x) => n + (x - mean) ** 2, 0) / v.length);
    };
    expect(spread(0.74, 0.9)).toBeLessThan(spread(0.05, 0.65));
  });
  it("never jumps from one picture to the next", () => {
    for (const position of POSITIONS) {
      const { path, rms } = hold(position);
      const steps = path.slice(1).map((p, i) => Math.hypot(p.yaw - path[i].yaw, p.pitch - path[i].pitch));
      expect(Math.max(...steps)).toBeLessThan(rms);
    }
  });
  it("beats 60 to 90 times a minute at rest and faster after effort", () => {
    const beats = (exertion: number) => {
      const s = freshShooter("bench");
      s.exertion = exertion;
      let n = 0;
      for (let i = 0; i < 600; i++) {
        const before = s.heart;
        tickShooter(s, 1 / 60, 0);
        s.exertion = exertion;
        if (s.heart < before) n++;
      }
      return n * 6;
    };
    expect(beats(0.06)).toBeGreaterThanOrEqual(60);
    expect(beats(0.06)).toBeLessThanOrEqual(90);
    expect(beats(0.8)).toBeGreaterThan(beats(0.06));
  });
  it("turns the mouse and the stick slower at more power", () => {
    expect(radiansPerPixel(2, 800, 1) / radiansPerPixel(8, 800, 1)).toBeCloseTo(0.25, 6);
    expect(stickRate(1, 2, 1) / stickRate(1, 8, 1)).toBeCloseTo(0.25, 6);
    expect(stickRate(0.1, 8, 1)).toBe(0);
  });
});
