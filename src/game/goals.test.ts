import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, dayNumber, type GroupLog } from "./growth";
import { division, GOALS, isRecord, keepWeek, visitOf, weekGoals, weekMet, weekStart } from "./goals";

const g = (date: string, over: Partial<GroupLog> = {}): GroupLog => ({ date, rangeM: 100, shots: 5, spreadMoa: 1, offXMoa: 0.1, offYMoa: 0, crossMps: 0, ...over });
const monday = dayNumber(new Date("2027-01-04"));

describe("the week", () => {
  it("starts on Monday and is the same for seven days", () => {
    for (let i = 0; i < 7; i++) expect(weekStart(monday + i)).toBe(monday);
    expect(weekStart(monday + 7)).toBe(monday + 7);
  });

  it("asks five different things over five skills, and changes", () => {
    const year = Array.from({ length: 52 }, (_, i) => weekGoals(monday + i * 7));
    for (const five of year) {
      expect(new Set(five.map((x) => x.id)).size).toBe(5);
      expect(new Set(five.map((x) => x.skill)).size).toBeGreaterThanOrEqual(3);
    }
    expect(new Set(year.flat().map((x) => x.id)).size).toBe(GOALS.length);
    for (let i = 1; i < 52; i++) expect(year[i].map((x) => x.id)).not.toEqual(year[i - 1].map((x) => x.id));
  });

  it("counts only what was shot in it, and never the same thing twice", () => {
    const old = [g("2027-01-03"), g("2027-01-11")];
    expect(weekMet(monday, old, {})).toEqual([false, false, false, false, false]);
    const log = Array.from({ length: 9 }, (_, i) => g(`2027-01-0${4 + (i % 6)}`, { rangeM: [100, 200, 300][i % 3], spreadMoa: 0.9 }));
    const met = weekMet(monday, log, { [`day-${monday}`]: 44, [`day-${monday + 1}`]: 20, [`day-${monday - 1}`]: 50 });
    expect(met).toEqual([true, true, true, true, true]);
    const once = keepWeek({}, monday, 5);
    expect(keepWeek(once, monday, 5)).toBe(once);
    expect(keepWeek(once, monday, 2)).toEqual({ [monday]: 5 });
  });
});

describe("division, record and visit", () => {
  it("needs five groups, then reads size and centre together", () => {
    expect(division(Array(4).fill(g("")))).toBeNull();
    expect(division(Array(9).fill(g("", { spreadMoa: 0.6 })))!.id).toBe("expert");
    expect(division(Array(9).fill(g("", { spreadMoa: 0.6, offXMoa: 2 })))!.id).toBe("intermediate");
    expect(division(Array(9).fill(g("", { spreadMoa: 8 })))!.id).toBe("beginner");
  });

  it("calls a record only against an earlier group of the same kind", () => {
    expect(isRecord([g("")])).toBe(false);
    expect(isRecord([g("", { spreadMoa: 2 }), g("")])).toBe(true);
    expect(isRecord([g("", { spreadMoa: 0.8 }), g("")])).toBe(false);
    expect(isRecord([g("", { spreadMoa: 2, rangeM: 200 }), g("")])).toBe(false);
    expect(isRecord([g("", { spreadMoa: 2 }), g("", { shots: 2, spreadMoa: 0.1 })])).toBe(false);
  });

  it("sums up a visit against the groups before it", () => {
    const log = [g("", { spreadMoa: 3 }), g("", { spreadMoa: 3 }), g("", { spreadMoa: 3 }), g("", { spreadMoa: 2 }), g("", { spreadMoa: 1, rangeM: 200 })];
    expect(visitOf(log, 5)).toBeNull();
    expect(visitOf(log, 3)).toEqual({ groups: 2, rounds: 10, meanMoa: 1.5, bestMoa: 1, bestRangeM: 200, before: 3 });
    expect(visitOf(log, 0)!.before).toBeNull();
  });

  it("has thirty achievements, each with its own name in both languages", () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    for (const key of ["tr", "en"] as const) expect(new Set(ACHIEVEMENTS.map((a) => a.name[key])).size).toBe(ACHIEVEMENTS.length);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });
});
