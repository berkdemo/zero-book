import { describe, expect, it } from "vitest";
import { impactDelayS } from "./audio";

describe("impact timing", () => {
  it("waits for time of flight plus the sound trip back to the bench", () => {
    expect(impactDelayS(0.12, 100, 343)).toBeCloseTo(0.12 + 100 / 343, 5);
  });
});
