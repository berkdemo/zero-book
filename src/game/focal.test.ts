import { describe, expect, it } from "vitest";
import { moaToMeters, sfpHoldError, sfpScale } from "./focal";

describe("focal plane subtension", () => {
  it("keeps 1 MOA near 2.91 cm at 100 m", () => {
    expect(moaToMeters(1, 100) * 100).toBeCloseTo(2.91, 1);
  });

  it("makes an SFP hold calibrated at 7x read long at 4x", () => {
    expect(sfpHoldError(2.75, 4, 7)).toBeCloseTo(2.75 * (7 / 4), 5);
    expect(sfpScale(4, 7)).toBeCloseTo(1.75, 5);
    expect(sfpScale(7, 7)).toBe(1);
  });
});
