import { describe, expect, it } from "vitest";
import { capReading, capSvg } from "./turretFace";
import { eyeBox } from "./render/scopeOptics";

describe("the cap of the turret", () => {
  it("repeats its numbers every turn and counts from its own zero", () => {
    expect(capReading(0, 24, { zero: 0, line: null })).toEqual({ mark: 0, turns: 0, lineOff: null });
    expect(capReading(31, 24, { zero: 0, line: 4 })).toEqual({ mark: 7, turns: 1, lineOff: 27 });
    expect(capReading(-3, 24, { zero: 0, line: null }).mark).toBe(21);
    // A cap put back at 0 after the zero was found.
    expect(capReading(6, 24, { zero: 6, line: null })).toEqual({ mark: 0, turns: 0, lineOff: null });
  });
  it("prints 0 to 11 on a cap of 12 MOA a turn in halves", () => {
    const svg = capSvg(5, 24, 0.5, { zero: 0, line: 0 }, "UP");
    expect([...svg.matchAll(/<text x=[^>]*>(\d+)</g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(svg).toContain('class="cap-ring" transform="rotate(-75.00)"');
  });
});

describe("the eye box", () => {
  it("is clear in the middle and closes as the eye leaves", () => {
    const { shift, clear } = eyeBox(0, 0.5);
    expect([shift, clear > 1.08]).toEqual([0, true]);
    expect(eyeBox(0.008, 0.5).shift).toBeGreaterThan(0.3);
    expect(eyeBox(0, 0).clear).toBeLessThan(0.7);
    expect(eyeBox(0, 0).clear).toBeCloseTo(eyeBox(0, 1).clear);
  });
});
