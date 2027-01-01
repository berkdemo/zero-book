import { expect, it } from "vitest";
import { defaultLoadout, profileFromLoadout } from "../data/gear";
import { examPlan, pairRead, pauseScore, readExam, WORN_TRACKING, type Exam } from "./drills";
import { seeded } from "./dispersion";
import { applyDial, fireRound, freshRifle } from "./rifle";

const profile = profileFromLoadout(defaultLoadout());
function run(exam: Exam, trackingError = 0, seed = 3) {
  const rifle = freshRifle(profile, 100);
  const rng = seeded(seed);
  return examPlan(exam, profile).map((p) => {
    applyDial(rifle, p.up - rifle.elevClicks, p.right - rifle.windClicks);
    return { ...fireRound(rifle, 100, { trackingError }, rng), ...p };
  });
}

it("walks a square of equal clicks and comes back", () => {
  expect(examPlan("box", { unit: "MOA", clickValue: 0.5 })).toEqual([{ up: 0, right: 0 }, { up: 8, right: 0 }, { up: 8, right: 8 }, { up: 0, right: 8 }, { up: 0, right: 0 }]);
  expect(examPlan("tall", { unit: "MRAD", clickValue: 0.1 }).map((p) => p.up)).toEqual([0, 12, 24, 36]);
});

it("finds a scope that tracks true, whatever the seed", () => {
  for (let s = 1; s < 30; s++) for (const exam of ["box", "tall"] as const) {
    const r = readExam(exam, run(exam, 0, s), profile, 100);
    expect(r.track).toBeGreaterThan(0.8);
    expect(r.track).toBeLessThan(1.2);
  }
  const mean = Array.from({ length: 60 }, (_, s) => readExam("tall", run("tall", 0, s + 1), profile, 100).track).reduce((a, b) => a + b, 0) / 60;
  expect(mean).toBeCloseTo(1, 1);
});

it("catches the worn example scope on a tall target most of the time", () => {
  const caught = Array.from({ length: 60 }, (_, s) => readExam("tall", run("tall", WORN_TRACKING, s + 1), profile, 100).faulty).filter(Boolean).length;
  const blamed = Array.from({ length: 60 }, (_, s) => readExam("tall", run("tall", 0, s + 1), profile, 100).faulty).filter(Boolean).length;
  expect(caught).toBeGreaterThan(45);
  expect(blamed).toBeLessThan(15);
});

it("scores the still part of the breath highest", () => {
  expect(pauseScore(0.82, 4.2)).toBe(100);
  expect(pauseScore(0.72, 4.2)).toBe(70);
  expect(pauseScore(0.3, 4.2)).toBe(0);
  expect(pauseScore(0.95, 4.2)).toBeGreaterThan(40);
});

it("reads the second shot", () => {
  expect(pairRead({ xM: 0, yM: 0 }, { xM: 0, yM: 0.0291 }, 1.4, 100)).toMatchObject({ steady: true });
  expect(pairRead({ xM: 0, yM: 0 }, { xM: 0, yM: 0.2 }, 0.4, 100).steady).toBe(false);
});
