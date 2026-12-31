import { describe, expect, it } from "vitest";
import { FINISHES, finishOf, nextFinish } from "../data/finishes";
import { ACHIEVEMENTS, dailyChallenge, dayNumber } from "./growth";
import { challengeCode, compare, keepRival, monthlyCourse, readChallenge, rivalSpec, scoreOf, untilTomorrow, type Attempt, type Rival } from "./challenge";

const today = dayNumber(new Date("2026-12-31T12:00:00Z"));
const mine: Attempt = { day: today, name: "Ayşe Ğ", kit: "Saint 5.56", holeIn: 0.224, holes: [[0, 0], [1, 1], [-2, 0.5], [0, -3], [4, 4]] };

describe("a challenge in a code", () => {
  it("comes back as it was sent, with the points counted again from the holes", () => {
    const back = readChallenge(` hey, beat this: ${challengeCode(mine)} `, today) as Rival;
    expect(back).toMatchObject(mine);
    expect(scoreOf(back)).toEqual(scoreOf(mine));
    expect(scoreOf(mine).score).toBeGreaterThan(35);
    expect(scoreOf({ ...mine, holes: mine.holes.map(() => [900, 900]) }).score).toBe(0);
  });
  it("is open for seven days", () => {
    const code = challengeCode(mine);
    expect(typeof readChallenge(code, today + 7)).toBe("object");
    expect(readChallenge(code, today + 8)).toBe("late");
  });
  it("is refused when cut, changed or made up", () => {
    const code = challengeCode(mine);
    for (const bad of ["", "ZBC1.", code.slice(0, -4), code.slice(0, 12) + "x" + code.slice(13), challengeCode({ ...mine, holes: [[0, 0]] }), challengeCode({ ...mine, day: today + 30 }), challengeCode({ ...mine, holeIn: 40 }), challengeCode({ ...mine, holes: mine.holes.map(() => [NaN, 0]) })])
      expect(readChallenge(bad, today), bad.slice(0, 30)).toBe("broken");
    expect((readChallenge(challengeCode({ ...mine, name: "\u202e\n" }), today) as Rival).name).toBe("?");
  });
  it("is the same course, whatever the day it is answered", () => {
    const r = readChallenge(challengeCode(mine), today) as Rival;
    const { id, name, ...course } = rivalSpec(r);
    const { id: _id, name: _name, ...day } = dailyChallenge(new Date("2026-12-31"));
    expect(course).toEqual(day);
    expect([id, name.tr]).toEqual([`vs-${r.id}`, "Rakip: Ayşe Ğ"]);
    expect(keepRival(keepRival([], r), r)).toHaveLength(1);
  });
  it("goes to the better score", () => {
    const better = { ...mine, holes: mine.holes.map((): [number, number] => [0, 0]) };
    expect(compare(better, mine)).toBeGreaterThan(0);
    expect(compare(mine, better)).toBeLessThan(0);
    expect(compare(mine, mine)).toBe(0);
  });
});

it("the course of the month is one course from the first to the last minute", () => {
  const [a, b, c] = ["2027-01-01T00:00:00Z", "2027-01-31T23:59:59Z", "2027-02-01T00:00:00Z"].map((d) => monthlyCourse(new Date(d)));
  expect(a).toEqual(b);
  expect(c.id).not.toBe(a.id);
  expect(a.oneRifle).toBe(true);
  expect(untilTomorrow(new Date("2026-12-31T22:30:00Z"))).toEqual({ h: 1, m: 30 });
  expect(untilTomorrow(new Date("2026-03-29T00:00:00Z"))).toEqual({ h: 24, m: 0 });
});

it("colours are earned, all of them within reach", () => {
  expect(finishOf("winter", 3).id).toBe("black");
  expect(finishOf("earth", 4).id).toBe("earth");
  expect(nextFinish(0)?.id).toBe("earth");
  expect(nextFinish(99)).toBeNull();
  expect(Math.max(...FINISHES.map((f) => f.from))).toBeLessThanOrEqual(ACHIEVEMENTS.length);
});
