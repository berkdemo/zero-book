import { describe, expect, it } from "vitest";
import { clickLogLine, clicksPerRev, firstZeroFromStop, halfTravelClicks, moaToCm, repeatingMark, revolutionFromZero, turnsAndClicksFromStop } from "./turret";

describe("Whiskey3 multi-turn turret", () => {
  it("repeats the zero mark every 24 half-MOA clicks", () => {
    expect(clicksPerRev(0.5)).toBe(24);
    expect(repeatingMark(0, 24)).toBe(0);
    expect(repeatingMark(24, 24)).toBe(0);
    expect(repeatingMark(-24, 24)).toBe(0);
    expect(revolutionFromZero(24, 24)).toBe(1);
    expect(halfTravelClicks(0.5)).toBe(90);
    expect(firstZeroFromStop(-90, 1, 24)).toBe(-72);
    expect(turnsAndClicksFromStop(0, -90, 24)).toEqual({ turns: 3, clicks: 18 });
  });

  it("one wrong revolution is about 35 cm at 100 m and 17 cm at 50 m", () => {
    expect(moaToCm(12, 100)).toBeGreaterThan(34);
    expect(moaToCm(12, 100)).toBeLessThan(36);
    expect(moaToCm(12, 50)).toBeGreaterThan(16.5);
    expect(moaToCm(12, 50)).toBeLessThan(18.5);
  });

  it("writes the click log from zero", () => {
    expect(clickLogLine(3, 1, "en")).toContain("3 up, 1 right");
    expect(clickLogLine(0, 0, "tr")).toContain("sıfırda");
  });
});
