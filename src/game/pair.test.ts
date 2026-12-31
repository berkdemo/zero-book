import { describe, expect, it } from "vitest";
import { finishGroup, meanOf, over, pairSize, startPair, turnOf, winner } from "./pair";

const seat = (p: ReturnType<typeof startPair>) => ({ ...p, waiting: false });
describe("two on one computer", () => {
  it("takes turns and keeps each player's groups apart", () => {
    let p = startPair(" Ali ", "", 2, ["1. oyuncu", "2. oyuncu"]);
    expect(p.names).toEqual(["Ali", "2. oyuncu"]);
    const order: number[] = [];
    for (const moa of [2, 3, 1, 1.5]) {
      order.push(turnOf(p));
      p = finishGroup(p, moa);
      expect(finishGroup(p, 0.1)).toBe(p);
      p = seat(p);
    }
    expect(order).toEqual([0, 1, 0, 1]);
    expect(p.moa).toEqual([[2, 1], [3, 1.5]]);
    expect(over(p)).toBe(true);
    expect(meanOf(p, 1)).toBe(2.25);
    expect(winner(p)).toBe(0);
    expect(finishGroup(p, 1)).toBe(p);
  });
  it("does not let a tight group in the grass win", () => {
    const shots = [{ xM: 1.1, yM: 0 }, { xM: 1.12, yM: 0 }];
    expect(pairSize(shots, 100, true)).toBeCloseTo(0.69, 1);
    expect(pairSize(shots, 100, false)).toBeGreaterThan(70);
  });
  it("knows a tie and an unfinished match", () => {
    const p = startPair("a", "b", 1, ["", ""]);
    expect(winner(p)).toBeNull();
    expect(winner(seat(finishGroup(seat(finishGroup(p, 1)), 1.004)))).toBe("tie");
  });
});
