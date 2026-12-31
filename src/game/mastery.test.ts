import { describe, expect, it } from "vitest";
import type { GroupLog } from "./growth";
import { certified, CERTIFICATES, HIDDEN, hourMark, longAway, mapMastery, milestone, rifleMastery } from "./mastery";
import { freshState } from "./storage";
import { dayNumber } from "./growth";
import { weekStart } from "./goals";

const g = (over: Partial<GroupLog>): GroupLog => ({ date: "2026-12-30", rangeM: 100, shots: 5, spreadMoa: 1.2, offXMoa: 0.2, offYMoa: 0.2, crossMps: 0, mapId: "club", cal: ".223 Rem", pos: "bench", ...over });
const cert = (id: string) => CERTIFICATES.find((c) => c.id === id)!;

describe("certificates", () => {
  it("zeroing needs two groups in a row at one distance", () => {
    expect(certified(cert("zero"), [g({}), g({ offXMoa: 3 }), g({})])).toBe(false);
    expect(certified(cert("zero"), [g({}), g({ rangeM: 200 })])).toBe(false);
    expect(certified(cert("zero"), [g({}), g({})])).toBe(true);
  });
  it("changing distance goes 50, 100, 200 in that order", () => {
    const [a, b, c] = [50, 100, 200].map((rangeM) => g({ rangeM }));
    expect(certified(cert("distance"), [c, b, a])).toBe(false);
    expect(cert("distance").needs.map((n) => n.met([b, a]))).toEqual([true, false, false]);
    expect(certified(cert("distance"), [c, a, g({ rangeM: 300 }), b, c])).toBe(true);
    expect(cert("distance").needs.map((n) => n.met([]))).toEqual([false, false, false]);
  });
  it("positions need all four", () => {
    const log = ["bench", "prone", "kneeling"].map((pos) => g({ pos }));
    expect(certified(cert("position"), log)).toBe(false);
    expect(certified(cert("position"), [...log, g({ pos: "standing", spreadMoa: 12 })])).toBe(true);
    // Groups from before positions were kept say nothing about them.
    expect(certified(cert("position"), [g({ pos: undefined })])).toBe(false);
  });
});

it("a range is known by the different things done there, not by how often", () => {
  expect(mapMastery(Array.from({ length: 40 }, () => g({ spreadMoa: 3 })))).toMatchObject([{ id: "club", level: 1, of: 5 }]);
  expect(mapMastery([g({}), g({ mapId: "texas", rangeM: 400, crossMps: 3 })]).map((m) => [m.id, m.level])).toEqual([["club", 2], ["texas", 3]]);
  expect(rifleMastery([g({}), g({ cal: undefined })])).toHaveLength(1);
});

it("hours, days away and what is hidden", () => {
  expect([hourMark(3500, 3601), hourMark(3601, 3700), hourMark(35990, 36010)]).toEqual([1, null, 10]);
  expect([longAway(undefined, 100), longAway(86, 100), longAway(85, 100)]).toEqual([false, false, true]);
  const s = freshState();
  expect(HIDDEN.some((h) => h.got(s))).toBe(false);
  s.growth.groups = [g({ holes: [[1, 1], [4, 4], [1.2, 1.1]] }), g({ rangeM: 1600, tempC: -18 })];
  expect(HIDDEN.every((h) => h.got(s))).toBe(true);
  expect(milestone(10, s)).toMatchObject({ groups: 2, ranges: 2, best: { spreadMoa: 1.2 } });
});

it("weeks turn at midnight UTC on Monday, whatever the clocks do in spring and autumn", () => {
  for (const monday of ["2026-03-30", "2026-10-26", "2027-03-15"]) {
    const at = Date.parse(`${monday}T00:00:00Z`);
    const start = weekStart(dayNumber(new Date(at)));
    expect(start * 86400000).toBe(at);
    expect(weekStart(dayNumber(new Date(at - 1)))).toBe(start - 7);
    expect(weekStart(dayNumber(new Date(at + 7 * 86400000 - 1)))).toBe(start);
  }
});
