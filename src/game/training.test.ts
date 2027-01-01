import { describe, expect, it } from "vitest";
import { freshState } from "./storage";
import { coldMean, keepCold, keepSetup, MAX_SETUPS, setupOf, type ColdShot } from "./training";

const cold = (o: Partial<ColdShot> = {}): ColdShot => ({ date: "2027-01-01", gear: "a", rangeM: 100, xM: 0, yM: 0.0291, ...o });

describe("training", () => {
  it("counts one cold shot a day for a rifle and a distance", () => {
    let list = keepCold([], cold());
    list = keepCold(list, cold({ yM: 9 }));
    expect(list).toHaveLength(1);
    expect(list[0].yM).toBe(0.0291);
    list = keepCold(list, cold({ rangeM: 200, yM: 0.0582 }));
    list = keepCold(list, cold({ date: "2027-01-02" }));
    expect(list).toHaveLength(3);
  });

  it("averages cold shots as angles", () => {
    const m = coldMean([cold(), cold({ rangeM: 200, yM: 0.0582 }), cold({ gear: "b", yM: 1 })], "a")!;
    expect(m.shots).toBe(2);
    expect(m.yMoa).toBeCloseTo(1, 2);
    expect(coldMean([], "a")).toBeNull();
  });

  it("keeps a lane by name and replaces an older one of that name", () => {
    const s = freshState();
    const lane = { distanceM: 200, windMps: 3, windClock: 9 };
    let list = keepSetup([], setupOf(s, " Sabah ", lane));
    list = keepSetup(list, setupOf({ ...s, position: "prone" }, "Sabah", lane));
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: "Sabah", position: "prone", distanceM: 200, windClock: 9 });
    for (let i = 0; i < 30; i++) list = keepSetup(list, setupOf(s, `n${i}`, lane));
    expect(list).toHaveLength(MAX_SETUPS);
  });
});
