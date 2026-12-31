import { describe, expect, it } from "vitest";
import { ICAO_SEA_LEVEL } from "./ballistics/atmosphere";
import { compareLoads } from "./loadDesk";

const shot = { load: { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const }, sightHeightM: 0.066, zeroRangeM: 100, atmosphere: ICAO_SEA_LEVEL };
describe("two loads side by side", () => {
  const rows = compareLoads(shot, shot.load, { muzzleVelocityMps: 790, bc: 0.39, dragModel: "G1" }, 4, 600);
  it("starts both under the sight and meets at the zero", () => {
    expect(rows[0].dropM).toEqual([-0.066, -0.066]);
    const zero = rows.find((r) => r.rangeM === 100)!;
    for (const v of zero.dropM) expect(Math.abs(v)).toBeLessThan(0.002);
  });
  it("shows the slow heavy bullet dropping more near and drifting less far", () => {
    const [near, far] = [rows.find((r) => r.rangeM === 300)!, rows[rows.length - 1]];
    expect(near.dropM[1]).toBeLessThan(near.dropM[0]);
    expect(far.driftM[1]).toBeLessThan(far.driftM[0]);
  });
});
