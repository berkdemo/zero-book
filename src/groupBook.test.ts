import { describe, expect, it } from "vitest";
import { logGroup, type GroupLog } from "./game/growth";
import { freshView, groupBefore, inView } from "./groupBook";

const g = (o: Partial<GroupLog>): GroupLog => ({ date: "2026-12-30", rangeM: 100, shots: 5, spreadMoa: 2, offXMoa: 0, offYMoa: 0, crossMps: 0, ...o });
const now = new Date("2026-12-31T12:00:00Z");

describe("the group book", () => {
  const log = [g({ date: "2026-01-02", kit: "A", spreadMoa: 1 }), g({ kit: "B", rangeM: 300, spreadMoa: 3, pinned: true }), g({ kit: "A" })];
  it("shows the newest first and filters by everything asked at once", () => {
    expect(inView(log, freshView(), now)).toEqual([log[2], log[1], log[0]]);
    expect(inView(log, { ...freshView(), kit: "A", days: 30 }, now)).toEqual([log[2]]);
    expect(inView(log, { ...freshView(), pinned: true }, now)).toEqual([log[1]]);
    expect(inView(log, { ...freshView(), sort: "best" }, now)[0]).toBe(log[0]);
    expect(inView(log, { ...freshView(), sort: "range" }, now)[0]).toBe(log[1]);
  });
  it("lets go of the oldest group but never of a pinned one", () => {
    let full: GroupLog[] = [g({ pinned: true }), ...Array.from({ length: 399 }, (_, i) => g({ kit: String(i) }))];
    full = logGroup(full, [{ xM: 0.01, yM: 0 }, { xM: -0.01, yM: 0.02 }], 100, 0, now);
    expect(full).toHaveLength(400);
    expect(full[0].pinned).toBe(true);
    expect(full[1].kit).toBe("1");
    expect(full.at(-1)!.holes).toEqual([[1, 0], [-1, 2]]);
  });
});

it("finds the group before with the same kit and distance", () => {
  const g = (kit: string, rangeM: number, holes?: [number, number][]) => ({ kit, rangeM, holes }) as never;
  const log = [g("a", 100, [[0, 0]]), g("b", 100, [[1, 1]]), g("a", 200, [[2, 2]]), g("a", 100), g("a", 100, [[3, 3]])];
  expect(groupBefore(log, log[4])).toBe(log[0]);
  expect(groupBefore(log, log[1])).toBeUndefined();
});
