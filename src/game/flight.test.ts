import { describe, expect, it } from "vitest";
import { STS_BOX_ATM } from "../data/defaults";
import { impactFromZero } from "../ballistics/solver";
import { buildFlight, clicksToCentre, flightAt, flightTable } from "./flight";

const sts = { load: { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const }, sightHeightM: 0.07, zeroRangeM: 100, atmosphere: STS_BOX_ATM };

describe("flight", () => {
  const wind = { x: 0, y: 0, z: 2 };
  const solved = impactFromZero({ ...sts, windMps: wind }, 300);
  const flight = buildFlight({ ...sts, windMps: wind }, 300, 55, { xM: 0.03, yM: -0.02 }, { xM: solved.zM + 0.05, yM: solved.yM - 0.04 });

  it("starts under the scope and ends exactly in the hole", () => {
    expect(flight.points[0].y).toBeCloseTo(-0.07, 6);
    expect(flight.points.at(-1)!.y).toBeCloseTo(flight.hit.yM, 6);
    expect(flight.points.at(-1)!.z).toBeCloseTo(flight.hit.xM, 6);
  });

  it("reports the solver's own time, speed, drop and drift", () => {
    expect(flight.timeS).toBeCloseTo(solved.timeS, 3);
    expect(flight.impactMps).toBeCloseTo(solved.speedMps, 0);
    expect(flight.dropM).toBeCloseTo(solved.yM, 3);
    // Maker's box: 17.2 cm of drift at 300 m in a 2 m/s crosswind.
    expect(flight.driftM * 100).toBeGreaterThan(15);
    expect(flight.driftM * 100).toBeLessThan(19);
    expect(flight.energyJ).toBeCloseTo(0.5 * 0.003564 * flight.impactMps ** 2, 0);
  });

  it("follows the slope of the land like the solver", () => {
    const steep = { ...sts, windMps: wind, slopeRad: 0.35 };
    const there = impactFromZero(steep, 300);
    expect(there.yM).toBeGreaterThan(solved.yM + 0.01);
    expect(buildFlight(steep, 300, 55, { xM: 0, yM: 0 }, { xM: there.zM, yM: there.yM }).dropM).toBeCloseTo(there.yM, 3);
  });

  it("knows the way it would go without wind", () => {
    const calm = buildFlight({ ...sts }, 300, 55, { xM: 0, yM: 0 }, { xM: 0, yM: 0 });
    expect(flight.calmZ).toHaveLength(flight.points.length);
    expect(flight.points.at(-1)!.z - flight.calmZ.at(-1)!).toBeCloseTo(flight.driftM, 4);
    expect(calm.calmZ.at(-1)).toBeCloseTo(calm.points.at(-1)!.z, 6);
    expect(flight.zones).toBe(false);
  });

  it("slows down along the way", () => {
    const speeds = [0, 0.1, 0.2, 0.3].map((t) => flightAt(flight, t).speed);
    expect(speeds[0]).toBeCloseTo(940, 0);
    for (let i = 1; i < speeds.length; i++) expect(speeds[i]).toBeLessThan(speeds[i - 1]);
    expect(flightAt(flight, 9).x).toBe(300);
  });

  it("turns up and right for a hit low and left", () => {
    expect(clicksToCentre({ xM: -0.0146, yM: -0.0291 }, "MOA", 0.5, 100)).toEqual({ up: 2, right: 1 });
  });

  it("fills the lesson table from the same solver", () => {
    const rows = flightTable(sts, 2, [100, 200, 300], "MOA", 0.5);
    expect(rows[0].dropM).toBeCloseTo(0, 3);
    expect(rows[0].upClicks).toBe(0);
    expect(rows[2].upClicks).toBeGreaterThan(rows[1].upClicks);
    expect(rows[2].driftM).toBeGreaterThan(rows[1].driftM);
    expect(rows[2].windClicks).toBeLessThan(0);
  });
});
