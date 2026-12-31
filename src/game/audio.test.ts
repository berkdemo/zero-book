import { describe, expect, it } from "vitest";
import { freshState } from "./storage";
import { blastGain, impactDelayS, neighbourGain } from "./audio";

describe("impact timing", () => {
  it("waits for time of flight plus the sound trip back to the bench", () => {
    expect(impactDelayS(0.12, 100, 343)).toBeCloseTo(0.12 + 100 / 343, 5);
  });
});

describe("levels", () => {
  it("puts the suppressed blast 20 to 30 dB under the bare muzzle", () => {
    const db = 20 * Math.log10(blastGain(true) / blastGain(false));
    expect(db).toBeLessThanOrEqual(-20);
    expect(db).toBeGreaterThanOrEqual(-30);
  });

  it("makes the next lane quieter than the player and far guns quieter still", () => {
    expect(neighbourGain(".308", 3.2)).toBeLessThan(blastGain(false));
    expect(neighbourGain(".308", 90)).toBeLessThan(neighbourGain(".308", 3.2) / 5);
    expect(neighbourGain(".22lr", 3.2)).toBeLessThan(neighbourGain(".308", 3.2) / 5);
  });

  it("keeps the voice coach silent until it is asked for", () => {
    expect(freshState().voiceCoach).toBe(false);
  });
});
