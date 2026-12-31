import { describe, expect, it } from "vitest";
import { frameDue, paceFor, presetFor, trackpadGain } from "./pace";

const free = { fpsCap: 0, batterySaver: "auto", batteryFps: 30 } as const;

describe("pace", () => {
  it("follows a ProMotion display when plugged in", () => {
    expect(paceFor(free, 120, false)).toEqual({ cap: 0, target: 120, scale: 1, saving: false });
  });
  it("saves by itself on battery, unless told not to", () => {
    expect(paceFor(free, 120, true)).toEqual({ cap: 30, target: 30, scale: 0.75, saving: true });
    expect(paceFor({ ...free, batterySaver: "off" }, 120, true).cap).toBe(0);
  });
  it("keeps the lower of the two caps", () => {
    expect(paceFor({ fpsCap: 60, batterySaver: "on", batteryFps: 30 }, 60, false).cap).toBe(30);
  });
  it("draws every second beat of 120 Hz at a 60 cap", () => {
    let last = 0;
    let drawn = 0;
    for (let i = 1; i <= 120; i++) {
      const now = (i * 1000) / 120;
      if (!frameDue(now, last, 60)) continue;
      last = now;
      drawn += 1;
    }
    expect(drawn).toBe(60);
  });
  it("picks a lighter preset for a slower machine", () => {
    expect([3, 10, 20, 60].map((ms) => presetFor(ms, 60))).toEqual(["ultra", "high", "medium", "low"]);
  });
  it("makes slow trackpad moves finer and quick ones longer", () => {
    expect(trackpadGain(1)).toBeLessThan(0.6);
    expect(trackpadGain(12)).toBeGreaterThan(1.4);
    expect(trackpadGain(500)).toBe(2.2);
  });
});
