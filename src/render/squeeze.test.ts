import { expect, it } from "vitest";
import { squeezed } from "./rangeEnv";

it("closes the bag at the waist, lifts its top and leaves its foot on the bench", () => {
  const [side] = squeezed(1, 0, 0, 1);
  expect(side).toBeLessThan(0.75);
  expect(squeezed(1, -1, 0.5, 1)[1]).toBe(-1);
  expect(squeezed(1, 1, 0, 1)[1]).toBeGreaterThan(squeezed(1, 1, 0, 0)[1]);
});
