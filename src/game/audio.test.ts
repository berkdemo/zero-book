import { describe, expect, it } from "vitest";
import { bermEcho, blastGain, impactDelayS, neighbourGain } from "./audio";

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
});

describe("the echo from the bank", () => {
  it("takes the sound's way there and back and fades with distance", () => {
    expect(bermEcho(343, 343).delayS).toBeCloseTo(2);
    expect(bermEcho(400, 343).gain).toBeLessThan(bermEcho(100, 343).gain);
    expect(bermEcho(5, 343).gain).toBeLessThanOrEqual(0.2);
  });
});
