import { expect, it } from "vitest";
import { airShare } from "./air";

it("leaves the near ground clear and fades the far hills", () => {
  expect(airShare(5)).toBe(0);
  expect(airShare(20)).toBe(0);
  expect(airShare(100)).toBeLessThan(0.03);
  expect(airShare(4220)).toBeCloseTo(1 - 1 / Math.E);
  expect(airShare(2000)).toBeGreaterThan(airShare(500));
});
