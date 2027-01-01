import { describe, expect, it } from "vitest";
import { cleanStage, layoutFaults, LOST_TURN, STAGES } from "../data/stages";
import { targetById } from "../data/targets";
import { better, bookShot, elapsedS, fireShot, mayFire, openStage, packStage, repaired, resultOf, startStage, tickStage, unpackStage, readStageFile, stageFile } from "./stageRun";

const stage = (id: string) => STAGES.find((s) => s.id === id)!;
const shoot = (run: ReturnType<typeof openStage>, x: number, y: number, at: number) => {
  fireShot(run);
  return bookShot(run, x, y, 0.0028, at, at + 300);
};

describe("a stage", () => {
  it("runs the barricade: eight shots, four places, one point a hit", () => {
    const run = openStage(stage("prs-barricade"));
    expect(mayFire(run, 0)).toBe(false);
    startStage(run, 1000);
    let now = 2000;
    for (let i = 0; i < 8; i++) {
      now = Math.max(now + 3000, run.movingTo + 1);
      expect(mayFire(run, now)).toBe(true);
      // Every fourth shot goes by the plate.
      shoot(run, i % 4 === 3 ? 0.2 : 0.05, 0, now);
    }
    expect(run.state).toBe("done");
    expect(resultOf(run)).toMatchObject({ score: 6, max: 8, hits: 6, shots: 8 });
    expect(mayFire(run, now + 1)).toBe(false);
  });

  it("holds fire while the shooter moves, and never gives a target more than its rounds", () => {
    const run = openStage(stage("prs-barricade"));
    startStage(run, 0);
    fireShot(run);
    fireShot(run);
    expect(mayFire(run, 1000)).toBe(false);
    expect(bookShot(run, 0, 0, 0, 900, 1000)).toBe(false);
    expect(bookShot(run, 0, 0, 0, 1000, 1200)).toBe(true);
    expect(run.part).toBe(1);
    expect(mayFire(run, 1300)).toBe(false);
    expect(mayFire(run, 1200 + run.spec.moveS * 1000)).toBe(true);
  });

  it("stops on time, and a bullet already in the air still counts", () => {
    const run = openStage(stage("prs-barricade"));
    startStage(run, 0);
    fireShot(run);
    expect(tickStage(run, 89_000)).toBe(false);
    expect(tickStage(run, 90_100)).toBe(true);
    bookShot(run, 0, 0, 0, 89_900, 90_400);
    expect(resultOf(run)).toMatchObject({ score: 1, shots: 1, timeS: 90 });
    expect(elapsedS(run, 200_000)).toBe(90);
  });

  it("scores F-Class by the ring the hole touches, with X's to break ties", () => {
    const run = openStage(stage("f-class-600"));
    startStage(run, 0);
    const inch = 0.0254;
    shoot(run, 0, 1.4 * inch, 1);
    shoot(run, 0, 2.9 * inch, 2);
    shoot(run, 5 * inch, 0, 3);
    shoot(run, 0, 30 * inch, 4);
    expect(run.shots.map((s) => s.points)).toEqual([10, 10, 9, 0]);
    expect(resultOf(run)).toMatchObject({ score: 29, max: 200, xs: 1 });
    const base = resultOf(run);
    expect(better(run.spec, { ...base, xs: 2 }, base)).toBe(true);
    expect(better(run.spec, { ...base, score: 28, xs: 5 }, base)).toBe(false);
  });

  it("averages benchrest groups in MOA and gives none until all five are shot", () => {
    const run = openStage(stage("benchrest-100"));
    startStage(run, 0);
    const oneMoa = Math.tan(Math.PI / 10800) * run.spec.parts[0].distanceM;
    for (let i = 0; i < 24; i++) shoot(run, i % 5 === 0 ? oneMoa : 0, 0, i);
    expect(resultOf(run, 99).meanMoa).toBeNull();
    shoot(run, 0, 0, 25);
    expect(resultOf(run).meanMoa).toBeCloseTo(1, 3);
  });

  it("uses the ring sizes of the rule book", () => {
    const mr = targetById("mr1fc");
    expect(mr.xRingM! / 0.0254).toBeCloseTo(3);
    expect(mr.rings.map((r) => Math.round(r.diameterM / 0.0254))).toEqual([6, 12, 18, 24, 36, 48]);
    expect(targetById("lrfc").rings[0].diameterM / 0.0254).toBeCloseTo(10);
  });
});

describe("a shared range", () => {
  it("comes back from its link as it was", () => {
    const own = cleanStage({ id: "abc", name: "Çayır", mapId: "texas", windMps: 4, windClock: 9, gust: 0.2, seed: 12, parS: 60, scoring: "hits", parts: [{ distanceM: 320, target: "disc8", position: "kneeling", shots: 4 }] })!;
    const code = packStage(own, [3, 13]);
    expect(code).toMatch(/^[\w-]+$/);
    const back = unpackStage(code)!;
    expect(back.votes).toEqual([3, 13]);
    expect(cleanStage(back.raw)).toEqual(own);
  });

  it("comes back from its file as it was", () => {
    const own = cleanStage({ id: "abc", name: "Çayır", mapId: "club", parts: [{ distanceM: 120, target: "disc8", position: "prone", shots: 4 }] })!;
    const back = readStageFile(stageFile(own, [2, 9]))!;
    expect(back.votes).toEqual([2, 9]);
    expect(cleanStage(back.raw)).toEqual(own);
    for (const text of ["", "{", "null", "[]", '{"kind":"save"}']) expect(readStageFile(text)).toBeNull();
  });

  it("finds targets that stand in each other or behind the earth wall", () => {
    const at = (...d: number[]) => d.map((distanceM) => ({ distanceM, target: "steel" as const, position: "prone" as const, shots: 1 }));
    expect(layoutFaults({ mapId: "club", parts: at(100, 100, 102, 300) })).toEqual([]);
    expect(layoutFaults({ mapId: "club", parts: at(100, 101, 301) })).toEqual([{ part: 1, kind: "overlap", with: 0 }, { part: 2, kind: "behind", maxM: 300 }]);
    expect(layoutFaults({ mapId: "texas", parts: at(301, 2000) })).toEqual([]);
  });

  it("refuses broken or hostile codes", () => {
    expect(unpackStage("%%%")).toBeNull();
    for (const raw of [null, 5, {}, { parts: [] }, { parts: [{ target: "nope" }] }]) expect(cleanStage(raw)).toBeNull();
    const odd = cleanStage({ id: "x\"><b>", windMps: 1e9, gust: NaN, parts: Array(500).fill({ target: "steel", distanceM: -5, position: "flying", shots: 1e6 }) })!;
    expect(odd.parts).toHaveLength(20);
    expect(odd.parts[0]).toEqual({ target: "steel", distanceM: 10, position: "prone", shots: 20 });
    expect(odd).toMatchObject({ id: "own-xb", windMps: 12, gust: 0.3 });
  });
});

describe("the lost turn", () => {
  it("is solved only by three shots near the middle on one setting", () => {
    const at = (cm: number, dial = "0/0") => ({ xM: 0, yM: cm / 100, dial });
    expect(LOST_TURN.parts[0].distanceM).toBe(50);
    expect(repaired([at(17.5), at(17.4), at(17.6)], "0/0", 50).ok).toBe(false);
    expect(repaired([at(0.5), at(1)], "0/0", 50).ok).toBe(false);
    expect(repaired([at(0.5), at(1), at(0.2, "24/0")], "0/0", 50).ok).toBe(false);
    expect(repaired([at(17), at(0.5), at(1), at(-0.4)], "0/0", 50).ok).toBe(true);
  });
});
