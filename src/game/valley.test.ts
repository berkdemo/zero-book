import { describe, expect, it } from "vitest";
import { STANDS, targetsOf } from "../data/valley";
import { atmosphereFor } from "./instruments";
import { mapById } from "../data/maps";
import { firstTarget, headingDeg, isOpen, laserReachM, laserReading, markerFade, nextTarget, rebase, shelter, soundLimits, valleyTarget, valleyWind, visibilityM, weatherAir, WEATHERS } from "./valley";

const DEG = Math.PI / 180;
const STS = { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const };

describe("moving from target to target", () => {
  it("keeps the rifle pointing the same way", () => {
    for (const stand of STANDS) {
      const all = targetsOf(stand.id);
      all.slice(1).forEach((to, i) => {
        const from = all[i];
        const aim = { yaw: 0.06, pitch: -0.01 };
        const there = rebase(aim, from, to);
        expect(headingDeg(to) + there.yaw / DEG).toBeCloseTo(headingDeg(from) + aim.yaw / DEG, 6);
        const back = rebase(there, to, from);
        expect(back.yaw).toBeCloseTo(aim.yaw, 9);
        expect(back.pitch).toBeCloseTo(aim.pitch, 9);
      });
    }
  });

  it("changes target only when another one is clearly nearer, and never to a closed one", () => {
    const now = firstTarget("hut");
    const other = targetsOf("hut").find((t) => t !== now && t.rangeM < 600)!;
    const onOther = { yaw: (headingDeg(other) - headingDeg(now)) * DEG, pitch: (other.slopeDeg - now.slopeDeg) * DEG };
    expect(nextTarget({ yaw: 0, pitch: 0 }, now, () => true)).toBe(now);
    expect(nextTarget(onOther, now, () => true)).toBe(other);
    expect(nextTarget(onOther, now, (t) => t === now)).toBe(now);
  });
});

describe("what a calibre can reach", () => {
  it("opens 5.56 up to about 600 m and the rest with a bigger cartridge", () => {
    const far = valleyTarget("hut-1000");
    const near = valleyTarget("hut-600");
    expect(isOpen(near, { caliber: "5.56/.223" })).toBe(true);
    expect(isOpen(far, { caliber: "5.56/.223" })).toBe(false);
    for (const caliber of [".308 Win", "6.5 Creedmoor", ".300 Win Mag", ".338 Lapua", ".50 BMG"]) expect(isOpen(far, { caliber }), caliber).toBe(true);
  });

  it("finds where the STS load slows to the speed of sound", () => {
    const air = atmosphereFor(mapById("valley"), "midday");
    const { transonicM, subsonicM } = soundLimits(STS, 0.07, air);
    expect(transonicM!).toBeGreaterThan(450);
    expect(subsonicM!).toBeGreaterThan(transonicM!);
    expect(subsonicM!).toBeLessThan(900);
  });
});

describe("wind in the valley", () => {
  const zones = [0, 1, 2].map(() => ({ speedMps: 4, clock: 3 })) as Parameters<typeof valleyWind>[0];

  it("turns with the line of fire", () => {
    const right = targetsOf("ridge").reduce((a, b) => (headingDeg(b) > headingDeg(a) ? b : a));
    const seen = valleyWind(zones, right, [1, 1, 1]);
    // A wind from the east blows more into the face of a man who turns east.
    expect(seen[0].clock).toBeCloseTo(3 - headingDeg(right) / 30, 6);
    expect(seen[0].speedMps).toBe(4);
  });

  it("is weaker in the last part when the target stands in the wood", () => {
    const wooded = targetsOf("grass").find((t) => t.wood)!;
    expect(shelter(wooded)[2]).toBeLessThan(0.8);
    for (const share of shelter(valleyTarget("hut-300"))) expect(share).toBeGreaterThan(0.3);
  });
});

describe("the laser", () => {
  it("has an end, and fog brings it close", () => {
    expect(laserReading(3000, "good", "clear", false, 0.9, 0)).toBeNull();
    expect(laserReading(500, "good", "clear", false, 0.9, 1)!.shownM).toBeLessThanOrEqual(502);
    expect(laserReachM("good", "fog", true)).toBeLessThan(600);
    expect(laserReachM("cheap", "rain", false)).toBeLessThan(laserReachM("cheap", "clear", false));
  });

  it("sometimes answers from the mist, and then the number is too small", () => {
    const wrong = laserReading(350, "good", "fog", false, 0.05, 0)!;
    expect(wrong.mist).toBe(true);
    expect(wrong.shownM).toBeLessThan(300);
  });
});

it("fades the markers out with power", () => {
  expect(markerFade(false, 7, 7)).toBe(1);
  expect(markerFade(true, 1, 7)).toBe(1);
  expect(markerFade(true, 7, 7)).toBe(0);
  expect(markerFade(true, 4, 7)).toBeCloseTo(0.5, 6);
});

describe("weather", () => {
  it("cools and wets the air, and snow brings frost at any hour", () => {
    expect(weatherAir("clear", 22, 0.55)).toEqual({ temperatureC: 22, humidity: 0.55 });
    expect(weatherAir("rain", 22, 0.55)).toEqual({ temperatureC: 17, humidity: 0.95 });
    for (const t of [-10, 5, 22, 35]) expect(weatherAir("snow", t, 0.4).temperatureC).toBeLessThan(0);
    expect(weatherAir("snow", 22, 0.4).temperatureC).toBe(-3);
  });

  it("closed cloud alone hides nothing, everything that falls does", () => {
    for (const w of WEATHERS) {
      expect(visibilityM(w)).toBeGreaterThanOrEqual(750);
      expect(laserReachM("good", w, false)).toBeLessThanOrEqual(laserReachM("good", "clear", false));
    }
    expect(laserReachM("good", "overcast", false)).toBe(laserReachM("good", "clear", false));
    expect(visibilityM("snow")).toBeLessThan(visibilityM("rain"));
  });
});
