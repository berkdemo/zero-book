import { describe, expect, it } from "vitest";
import { groupStats } from "./dispersion";
import { freshState } from "./storage";
import { ACHIEVEMENTS, CAREER, careerAt, dailyChallenge, dayNumber, logGroup, skillOf, spreadTrend, streak, windTrend, type GroupLog } from "./growth";
import { windTest, WIND_LESSONS } from "../data/windSchool";
import { profileFromLoadout, defaultLoadout } from "../data/gear";
import { loadFromProfile } from "./rifle";
import { STAGES } from "../data/stages";

const at = (moa: number) => (100 * Math.tan((moa / 60) * (Math.PI / 180)));

describe("progress", () => {
  it("logs a group in MOA", () => {
    const [g] = logGroup([], [{ xM: at(1), yM: 0 }, { xM: at(3), yM: 0 }], 100, 2, new Date("2026-12-31"));
    expect(g).toMatchObject({ date: "2026-12-31", spreadMoa: 2, offXMoa: 2, offYMoa: 0, crossMps: 2 });
    expect(logGroup([], [{ xM: 0, yM: 0 }], 100, 0, new Date())).toEqual([]);
  });

  it("measures a group by hand", () => {
    const s = groupStats([{ xM: 0, yM: 0 }, { xM: 0.03, yM: 0 }, { xM: 0, yM: 0.03 }]);
    expect(s.spreadM).toBeCloseTo(Math.SQRT2 * 0.03, 9);
    // From the centre (1, 1) cm: √2, √5 and √5 cm.
    expect(s.radiusM).toBeCloseTo((Math.SQRT2 + 2 * Math.sqrt(5)) / 300, 9);
    expect(s.sdXM).toBeCloseTo(0.01732, 5);
    expect(groupStats([{ xM: 0, yM: 0 }, { xM: 1, yM: 0 }]).sdYM).toBeNull();
  });

  it("shows a change only when there is enough to compare", () => {
    const g = (spreadMoa: number, crossMps = 0): GroupLog => ({ date: "", rangeM: 100, shots: 5, spreadMoa, offXMoa: 1, offYMoa: 0, crossMps });
    expect(spreadTrend(Array(9).fill(g(3))).change).toBeNull();
    expect(spreadTrend([...Array(10).fill(g(3)), ...Array(10).fill(g(2))]).change).toBeCloseTo(-1);
    expect(windTrend([g(1), g(1, 2)]).points).toHaveLength(1);
  });

  it("places three shots", () => {
    const three = (m: number) => [{ xM: 0, yM: 0 }, { xM: at(m), yM: 0 }, { xM: 0, yM: at(m / 2) }];
    expect([skillOf(three(1), 100), skillOf(three(4), 100), skillOf(three(9), 100)]).toEqual(["senior", "mid", "beginner"]);
  });

  it("gives the whole world one course a day", () => {
    const [a, b, c] = ["2027-01-01T00:00:00Z", "2027-01-01T23:59:00Z", "2027-01-02T00:00:00Z"].map((d) => dailyChallenge(new Date(d)));
    expect(a).toEqual(b);
    expect(c.id).not.toBe(a.id);
    const month = Array.from({ length: 60 }, (_, i) => dailyChallenge(new Date(Date.UTC(2027, 0, 1 + i))));
    expect(new Set(month.map((s) => s.parts[0].distanceM)).size).toBeGreaterThan(2);
    for (const s of month) expect(s.mapId === "texas" || s.parts[0].distanceM <= 300).toBe(true);
  });

  it("counts days in a row and forgives an unfinished today", () => {
    const t = dayNumber(new Date("2027-01-10"));
    expect(streak([t - 1, t - 2, t - 4], t)).toBe(2);
    expect(streak([t, t - 1], t)).toBe(2);
    expect(streak([t - 2], t)).toBe(0);
  });

  it("starts with nothing earned, and every career step points somewhere real", () => {
    const s = freshState();
    expect(ACHIEVEMENTS.filter((a) => a.got(s))).toEqual([]);
    expect(careerAt(s)).toBe(0);
    for (const step of CAREER) if (step.path.startsWith("/stage/")) expect(STAGES.some((x) => step.path.endsWith(x.id))).toBe(true);
  });
});

describe("wind school", () => {
  const p = profileFromLoadout(defaultLoadout());
  const shot = { load: loadFromProfile(p), sightHeightM: p.sightHeightIn * 0.0254, zeroRangeM: 100 };
  it("has ten lessons and ten questions with one right answer each", () => {
    expect(WIND_LESSONS).toHaveLength(10);
    for (const seed of [1, 99, 12345]) {
      const test = windTest(seed, shot);
      expect(test).toHaveLength(10);
      for (const q of test) {
        expect(q.right).toBeGreaterThanOrEqual(0);
        expect(new Set(q.answers).size).toBe(q.answers.length);
        expect(q.answers.length).toBeGreaterThanOrEqual(3);
        // Wind from the right pushes left, so the hold goes right.
        if (q.clock > 1 && q.clock < 5 && q.rangeM >= 200) expect(q.answers[q.right]).toBeGreaterThan(0);
      }
    }
  });
});
