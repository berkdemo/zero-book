import { expect, it } from "vitest";
import { bestSame, bestWind, trendCuts, type GroupLog } from "./growth";
import { windZones } from "./windField";
// The text of the file, not its exports: the wind must not know the graphics setting.
import source from "./windField.ts?raw";

it("the same seed gives the same wind on every graphics preset", () => {
  expect(source).not.toMatch(/quality|preset|renderScale/);
  const base = { speedMps: 4, clock: 3 } as never;
  for (let t = 0; t < 60; t += 7) expect(windZones(base, 1.2, 9, t)).toEqual(windZones(base, 1.2, 9, t));
  expect(windZones(base, 1.2, 9, 5)).not.toEqual(windZones(base, 1.2, 10, 5));
});

const group = (kit: string, rangeM: number, spreadMoa: number, offXMoa = 1): GroupLog => ({ date: "2026-01-01", rangeM, shots: 5, spreadMoa, offXMoa, offYMoa: 0, crossMps: 3, kit, holes: [[0, 0]] });
it("compares a group only with the same kit at the same distance", () => {
  const log = [group("a", 100, 2), group("b", 100, 0.5), group("a", 200, 0.4), group("a", 100, 1.5)];
  expect(bestSame(log, "a", 100)?.spreadMoa).toBe(1.5);
  expect(bestSame(log, "c", 100)).toBeNull();
  expect(trendCuts(log)).toEqual({ kits: ["a"], ranges: [100] });
});
it("counts five groups in a row for the wind record", () => {
  expect(bestWind([1, 1, 1, 1].map((v) => group("a", 100, 1, v)))).toBeNull();
  expect(bestWind([5, 1, 1, -1, 1, 1, 9].map((v) => group("a", 100, 1, v)))).toBe(1);
});
