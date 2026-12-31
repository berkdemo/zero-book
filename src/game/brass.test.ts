import { describe, expect, it } from "vitest";
import { moveCase, throwCase, type Board } from "./brass";

const board: Board = { x0: -0.85, x1: 0.85, z0: -0.4, z1: 1, topM: 0.82 };
const lucky = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("spent brass", () => {
  it("comes to rest on the bench or on the ground, never inside or under it", () => {
    let onGround = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const c = throwCase(".223 Rem / 5.56", [0.04, 1.05, 0.35], seed % 2 === 0, lucky(seed * 7919));
      let lowest = 9;
      for (let i = 0; i < 400 && !c.rests; i++) {
        moveCase(c, 1 / 60, board, 0);
        lowest = Math.min(lowest, c.at[1]);
      }
      expect(c.rests).toBe(true);
      expect(lowest).toBeGreaterThanOrEqual(c.radiusM - 1e-9);
      expect(c.at[0]).toBeGreaterThan(0);
      const onBoard = c.at[1] > 0.5;
      if (onBoard) expect(c.at[1]).toBeCloseTo(board.topM + c.radiusM, 6);
      else onGround += 1;
    }
    expect(onGround).toBeGreaterThan(20);
  });

  it("does not fall through when the picture stutters", () => {
    const c = throwCase(".308 Win", [0.04, 1.05, 0.35], false, lucky(3));
    for (let i = 0; i < 60; i++) moveCase(c, 0.5, null, 0);
    expect(c.rests).toBe(true);
    expect(c.at[1]).toBeCloseTo(c.radiusM, 6);
  });
});
