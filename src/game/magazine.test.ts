import { expect, it } from "vitest";
import { canFire, freshMagazine, startReload, tickMagazine } from "./magazine";

it("holds five, stops when empty and fills after the reload", () => {
  const m = freshMagazine();
  expect(startReload(m, 0)).toBe(false);
  m.rounds = 0;
  expect(canFire(m)).toBe(false);
  expect(startReload(m, 1000)).toBe(true);
  expect(startReload(m, 1100)).toBe(false);
  tickMagazine(m, 2000);
  expect(canFire(m)).toBe(false);
  tickMagazine(m, 2801);
  expect(m.rounds).toBe(5);
  expect(canFire(m)).toBe(true);
  m.rounds = 0;
  expect(startReload(m, 3000, 0)).toBe(true);
  expect([m.rounds, canFire(m)]).toEqual([5, true]);
});
