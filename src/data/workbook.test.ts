import { describe, expect, it } from "vitest";
import { impactFromZero } from "../ballistics/solver";
import { defaultLoadout, profileFromLoadout } from "./gear";
import { loadFromProfile } from "../game/rifle";
import { ALL_BOOKS, bookById, clicksAt, EXAM, isRight, laidOut, placement, reviewAsks, seeded, type Kit } from "./workbook";

const p = profileFromLoadout(defaultLoadout());
const kit: Kit = {
  name: p.name,
  load: "55 gr",
  shot: { load: loadFromProfile(p), sightHeightM: p.sightHeightIn * 0.0254, zeroRangeM: 100 },
  spin: { weightGr: p.bulletWeightGr, diameterIn: p.diameterIn, twistIn: p.twistIn, muzzleMps: p.muzzleVelocityMps },
  unit: p.unit,
  click: p.clickValue,
  units: "metric",
};

describe("question lessons", () => {
  it("has a right answer to every question, in both languages and both unit systems", () => {
    for (const units of ["metric", "us"] as const)
      for (const book of ALL_BOOKS)
        for (let seed = 0; seed < 12; seed++) {
          const both = (["tr", "en"] as const).map((lang) => book.asks({ ...kit, units }, lang, seeded(seed)));
          expect(both[0].map((a) => a.id), book.id).toEqual(both[1].map((a) => a.id));
          for (const asks of both)
            for (const raw of asks) {
              const a = laidOut(raw, seeded(seed + 1));
              const text = [a.ask, a.hint, a.why, a.sum, ...(a.answer.kind === "pick" ? a.answer.options : [])].join(" ");
              expect(text, a.id).not.toMatch(/NaN|undefined|Infinity|null/);
              if (a.answer.kind === "pick") {
                expect(new Set(a.answer.options).size, a.id).toBe(a.answer.options.length);
                expect(raw.answer.kind === "pick" && raw.answer.options[raw.answer.right]).toBe(a.answer.options[a.answer.right]);
              } else {
                expect(a.answer.value, a.id).toBeGreaterThan(0);
                expect(a.answer.tol, a.id).toBeLessThan(Math.max(1.6, a.answer.value * 0.6));
                expect(isRight(a, a.answer.value)).toBe(true);
                expect(isRight(a, a.answer.value * 2 + 3)).toBe(false);
              }
            }
        }
  });

  it("asks nothing twice under one name", () => {
    const ids = ALL_BOOKS.filter((b) => b !== EXAM).flatMap((b) => b.asks(kit, "en", seeded(1)).map((a) => a.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives clicks that bring the hit back within one click", () => {
    for (const r of [150, 200, 300, 400]) {
      const c = clicksAt(kit, r);
      const y = impactFromZero({ ...kit.shot, dialElevationRad: (c * 0.5 * Math.PI) / 10800 }, r).yM;
      expect(Math.abs(y)).toBeLessThan(((0.5 * Math.PI) / 10800) * r);
    }
  });

  it("draws five different faults", () => {
    const five = EXAM.asks(kit, "tr", seeded(7)).map((a) => a.id);
    expect(new Set(five).size).toBe(5);
  });

  it("asks again what went wrong, newest first and once each", () => {
    const again = reviewAsks(["mean", "angle-grows", "mean", "fault-turn", "gone"], kit, "tr", seeded(3)).map((a) => a.id);
    expect(again).toEqual(["fault-turn", "mean", "angle-grows"]);
    expect(reviewAsks(["a", "b"], kit, "tr", seeded(3))).toEqual([]);
  });

  it("sends wide groups to the beginning and tight ones ahead", () => {
    expect([placement(6), placement(2.5), placement(1)]).toEqual(["basic", "after", "senior"]);
    expect(bookById("angle")?.tier).toBe("basic");
  });
});
