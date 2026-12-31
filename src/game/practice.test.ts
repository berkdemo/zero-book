import { describe, expect, it } from "vitest";
import type { GroupLog } from "./growth";
import { bests, dayOf, gentleStreak, monthGrid, planFor, readSkills, realFault, realMoa, realTotals, weeks, type RealSession } from "./practice";

const g = (o: Partial<GroupLog> = {}): GroupLog => ({ date: "2026-12-20", rangeM: 100, shots: 5, spreadMoa: 2, offXMoa: 0, offYMoa: 0, crossMps: 0, ...o });
const real: RealSession = { id: "a", date: "2026-12-20", rifle: "Saint", ammo: "STS", rangeM: 100, rounds: 20, spreadCm: 2.9, groupShots: 5, weather: "", price: 30 };

describe("practice", () => {
  it("reads each skill only from groups that show it, the last twenty", () => {
    const read = readSkills([...Array(5).fill(g({ spreadMoa: 9 })), ...Array(20).fill(g({ spreadMoa: 1.8, offXMoa: 0.3, offYMoa: 0.4 }))]);
    const by = Object.fromEntries(read.map((r) => [r.skill, r]));
    expect(by.trigger).toMatchObject({ groups: 20, load: 1 });
    expect(by.zero.moa).toBeCloseTo(0.5, 6);
    expect(by.wind).toMatchObject({ groups: 0, moa: null });
  });
  it("puts the worst first, then what was never tried, and leaves out what the player skipped", () => {
    const log = [...Array(3).fill(g({ spreadMoa: 6 })), ...Array(3).fill(g({ rangeM: 300, crossMps: 3, offXMoa: 0.1, spreadMoa: 6 }))];
    expect(planFor(log)[0]).toBe("trigger");
    expect(planFor(log, ["trigger"])).not.toContain("trigger");
    expect(planFor([])).toHaveLength(3);
  });
  it("forgives one day off a week, not two", () => {
    expect(gentleStreak([10, 9, 8], 10)).toBe(3);
    expect(gentleStreak([10, 9, 7, 6], 10)).toBe(4);
    expect(gentleStreak([10, 9, 6, 5], 10)).toBe(2);
    expect(gentleStreak([10, 8, 6], 10)).toBe(2);
    expect(gentleStreak([10, 9, 8, 7, 6, 5, 4, 2, 1], 10)).toBe(9);
    expect(gentleStreak([9, 8], 10)).toBe(2);
    expect(gentleStreak([7], 10)).toBe(0);
  });
  it("splits the weeks on whole UTC days", () => {
    const today = dayOf("2026-12-31");
    const w = weeks([g({ date: "2026-12-31", spreadMoa: 1 }), g({ date: "2026-12-25", spreadMoa: 3 }), g({ date: "2026-12-24", spreadMoa: 5 }), g({ date: "2026-12-17" })], today);
    expect(w).toEqual({ now: { groups: 2, moa: 2 }, before: { groups: 1, moa: 5 } });
  });
  it("keeps the best at each distance, more shots counting first", () => {
    const b = bests([g({ shots: 3, spreadMoa: 0.4 }), g({ spreadMoa: 2 }), g({ spreadMoa: 1.5 }), g({ rangeM: 300, shots: 2, spreadMoa: 0.1 })]);
    expect(b).toEqual([{ rangeM: 100, spreadMoa: 1.5, shots: 5, date: "2026-12-20" }]);
  });
  it("lays out a month from Monday", () => {
    const m = monthGrid(2026, 11);
    expect(m[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(m.flat().filter(Boolean)).toHaveLength(31);
    expect(monthGrid(2028, 1).flat().filter(Boolean)).toHaveLength(29);
  });
  it("counts real rounds and money apart from the game", () => {
    expect(realMoa(real)).toBeCloseTo(1, 1);
    expect(realTotals([real, { ...real, spreadCm: null, rounds: 10 }])).toMatchObject({ visits: 2, rounds: 30, cost: 900 });
    expect(realFault(real, "2026-12-31")).toBeNull();
    expect(realFault({ ...real, date: "2027-01-01" }, "2026-12-31")).toBe("date");
    expect(realFault({ ...real, rangeM: NaN }, "2026-12-31")).toBe("rangeM");
    expect(realFault({ ...real, spreadCm: 0 }, "2026-12-31")).toBe("spreadCm");
  });
});
