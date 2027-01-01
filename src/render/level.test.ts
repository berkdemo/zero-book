import { describe, expect, it } from "vitest";
import { bubbleAt } from "./flightHud";

describe("the bubble level", () => {
  it("stands in the middle on a level rifle and climbs to the high side", () => {
    expect(bubbleAt(0)).toBeCloseTo(0);
    expect(bubbleAt(2)).toBeLessThan(0);
    expect(bubbleAt(-2)).toBeGreaterThan(0);
    expect(bubbleAt(40)).toBe(-1);
  });
});
