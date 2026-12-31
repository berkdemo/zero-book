import { expect, it } from "vitest";
import { litterSpots } from "./litter";

it("the same ground each time, off the slab, and never far from where one looks", () => {
  const spots = litterSpots(700, 71, [-6, 0, 6], [50, 100, 300]);
  expect(spots).toEqual(litterSpots(700, 71, [-6, 0, 6], [50, 100, 300]));
  expect(spots).not.toEqual(litterSpots(700, 72, [-6, 0, 6], [50, 100, 300]));
  expect(Math.max(...spots.map((s) => s.z))).toBeLessThanOrEqual(-1.9);
  for (const d of [50, 100, 300]) expect(spots.filter((s) => Math.abs(s.z + d) < 5).length, `${d} m`).toBeGreaterThan(20);
  // Clumps, not an even sprinkle: in squares of one metre many are empty and some hold several.
  const near = spots.filter((s) => s.z > -20 && Math.abs(s.x) < 12);
  const squares = new Set(near.map((s) => `${Math.floor(s.x)},${Math.floor(s.z)}`));
  expect(squares.size).toBeLessThan(near.length * 0.6);
});
