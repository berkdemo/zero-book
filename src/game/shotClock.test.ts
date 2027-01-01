import { describe, expect, it } from "vitest";
import { SHOT_FEEL } from "../data/shotFeel";
import { STS_BOX_ATM } from "../data/defaults";
import { trajectoryFromZero } from "../ballistics/solver";
import { aimPitch, freshAim, kickAim, tickAim } from "./aim";
import { buildFlight, clicksToCentre, flightAt, sightCrossings } from "./flight";
import { clickWords, groupVerdict } from "./hitReport";
import { flightLabel, paceFor, ShotClock, shownFlightS, slowness, trueTime } from "./shotClock";
import { freshShooter } from "./shooter";

const shot = { load: { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const }, sightHeightM: 0.07, zeroRangeM: 50, atmosphere: STS_BOX_ATM };
const at = (rangeM: number, hit = { xM: 0.021, yM: -0.034 }) => buildFlight(shot, rangeM, 55, { xM: 0.01, yM: 0.01 }, hit);

describe("showing a shot", () => {
  it("ends the drawn path within a millimetre of the hit", () => {
    for (const rangeM of [25, 50, 100, 300, 800]) {
      const f = at(rangeM);
      const end = flightAt(f, f.timeS);
      expect(Math.hypot(end.z - f.hit.xM, end.y - f.hit.yM, end.x - rangeM)).toBeLessThan(0.001);
    }
  });

  it("slows 50 m to 0.9 s and still writes the true time", () => {
    const f = at(50);
    expect(shownFlightS(f.timeS, "slowed")).toBe(0.9);
    expect(f.timeS).toBeGreaterThan(0.05);
    expect(f.timeS).toBeLessThan(0.06);
    expect(flightLabel(50, 50, f.timeS, "en")).toMatch(/^50 m \/ 0\.05\d s$/);
    expect(flightLabel(50, 50, f.timeS, "tr")).toMatch(/^50 m \/ 0,05\d s$/);
  });

  it("lands the same shot at the same spot at 30, 60 and 144 frames, in both paces", () => {
    const f = at(50);
    for (const pace of ["slowed", "real"] as const)
      for (const fps of [30, 60, 144]) {
        const clock = new ShotClock<typeof f>();
        const down: (typeof f)[] = [];
        const air = clock.fire(f.timeS, pace, f, (w) => down.push(w));
        let s = 0;
        while (!down.length && s < 5) {
          // Nothing is known before the bullet is there.
          expect(trueTime(air)).toBeLessThan(f.timeS);
          clock.tick(1 / fps);
          s += 1 / fps;
        }
        expect(down[0].hit).toEqual(f.hit);
        expect(trueTime(air)).toBeCloseTo(f.timeS, 9);
        const due = pace === "slowed" ? SHOT_FEEL.presenterDelay + 0.9 : f.timeS;
        expect(s).toBeGreaterThanOrEqual(due - 1e-6);
        expect(s).toBeLessThan(due + 1 / fps + 1e-6);
      }
  });

  it("holds the trigger for a slowed bullet only, and lets real ones overlap", () => {
    const clock = new ShotClock<number>();
    const down: number[] = [];
    clock.fire(0.8, "real", 1, (n) => down.push(n));
    clock.tick(0.1);
    clock.fire(0.5, "real", 2, (n) => down.push(n));
    expect([clock.locked, clock.count]).toEqual([false, 2]);
    clock.tick(5);
    expect(down).toEqual([2, 1]);
    clock.fire(0.055, "slowed", 3, (n) => down.push(n));
    expect(clock.locked).toBe(true);
    clock.clear();
    clock.tick(5);
    expect(down).toEqual([2, 1]);
  });

  it("slows lessons and near lanes, and never a course", () => {
    expect(paceFor("auto", { kind: "lesson", distanceM: 100 })).toBe("slowed");
    expect(paceFor("auto", { kind: "sandbox", distanceM: 600 })).toBe("real");
    expect(paceFor("slowed", { kind: "stage", distanceM: 50 })).toBe("real");
    expect(slowness({ realS: 0.055, shownS: 0.9, delayS: 0, elapsed: 0, pace: "slowed" })).toBeCloseTo(16.4, 1);
  });

  it("finds both places where the bullet crosses the line of sight", () => {
    const { samples } = trajectoryFromZero(shot, 300);
    const end = samples.reduce((a, b) => (Math.abs(b.x - 300) < Math.abs(a.x - 300) ? b : a));
    const f = buildFlight(shot, 300, 55, { xM: 0, yM: 0 }, { xM: 0, yM: end.y });
    const { near, far } = sightCrossings(f);
    expect(near).toBeCloseTo(50, 0);
    expect(far!).toBeGreaterThan(150);
    expect(far!).toBeLessThan(260);
  });

  it("keeps the slowed recoil near 15 MOA and back in half a second", () => {
    const a = freshAim();
    const body = { ...freshShooter("bench"), breath: 0.9 };
    kickAim(a, { position: "bench", support: 0.43, suppressed: true, bipodLoaded: true, soft: { peakMoa: SHOT_FEEL.recoilPeakMoa, stiffness: SHOT_FEEL.recoilStiffness } }, () => 0.5);
    const moa = () => (a.kickPitch * 10800) / Math.PI;
    let top = 0;
    let topAt = 0;
    for (let t = 0; t < 0.5; t += 0.005) {
      tickAim(a, body, 0.43, 0.005);
      if (moa() > top) [top, topAt] = [moa(), t];
    }
    expect(top).toBeGreaterThan(12);
    expect(top).toBeLessThan(18);
    expect(topAt).toBeLessThan(0.09);
    expect(moa()).toBeLessThan(0.3);
    expect(Math.abs(aimPitch({ ...a, swayPitch: 0, kickPitch: 0 }))).toBe(0);
  });
});

describe("what to turn", () => {
  const words = (xM: number, yM: number, unit: "MOA" | "MRAD" = "MOA", click = 0.5, rangeM = 100) => {
    const { up, right } = clicksToCentre({ xM, yM }, unit, click, rangeM);
    return { up, right, say: clickWords(up, right, "en") };
  };
  it("never turns the wrong way", () => {
    expect(words(0, -0.05).say).toMatch(/UP$/);
    expect(words(0, 0.05).say).toMatch(/DOWN$/);
    expect(words(0.05, 0).say).toMatch(/LEFT$/);
    expect(words(-0.05, 0).say).toMatch(/RIGHT$/);
  });
  it("counts clicks by distance and by unit", () => {
    expect(words(0, -0.0291, "MOA", 0.25, 100).up).toBe(4);
    expect(words(0, -0.0291, "MOA", 0.25, 50).up).toBe(8);
    expect(words(0, -0.05, "MRAD", 0.1, 100).up).toBe(5);
  });
  it("leaves the next hit within half a click of the centre", () => {
    const size = Math.tan((0.5 * Math.PI) / 10800) * 100;
    for (const miss of [0.0312, -0.077, 0.004, 0.19]) {
      const { up } = words(0, miss);
      expect(Math.abs(miss + up * size)).toBeLessThanOrEqual(size / 2 + 1e-4);
    }
  });
  it("says one thing about a group", () => {
    const group = (x: number, spread: number, n = 5) => Array.from({ length: n }, (_, i) => ({ xM: x + ((i % 2) - 0.5) * spread, yM: 0 }));
    expect(groupVerdict(group(0, 0.03, 2), 100, "en")).toBeNull();
    expect(groupVerdict(group(0.1, 0.03), 100, "en")).toContain("move it");
    expect(groupVerdict(group(0, 0.12), 100, "en")).toContain("wide");
    expect(groupVerdict(group(0, 0.03), 100, "en")).toBe("Zeroed.");
    expect(groupVerdict(group(0, 0.03, 3), 100, "en")).toContain("five");
  });
});
