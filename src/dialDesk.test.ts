import { describe, expect, it } from "vitest";
import { clicksFor } from "./dialDesk";

describe("turret by numbers", () => {
  it("rounds MOA and MRAD to whole clicks and tells the rest", () => {
    expect(clicksFor(3.2, "MOA", "MOA", 0.5)).toMatchObject({ clicks: 6 });
    expect(clicksFor(3.2, "MOA", "MOA", 0.5).left).toBeCloseTo(0.2, 9);
    // One MRAD is 3.438 MOA, so 6.9 half-MOA clicks.
    const mil = clicksFor(1, "MRAD", "MOA", 0.5);
    expect(mil.clicks).toBe(7);
    expect(mil.left).toBeCloseTo(1 - 3.5 / 3.43775, 3);
    expect(clicksFor(-4, "click", "MRAD", 0.1)).toMatchObject({ clicks: -4 });
  });
});
