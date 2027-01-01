import { expect, it } from "vitest";
import { tipSpot } from "./tips";

it("stands beside the control and inside the window", () => {
  const win = { w: 1280, h: 720 };
  for (const at of [{ left: 0, right: 40, top: 0, bottom: 40 }, { left: 1240, right: 1280, top: 680, bottom: 720 }, { left: 600, right: 640, top: 300, bottom: 340 }]) {
    const tip = { w: 220, h: 50 };
    const p = tipSpot(at, tip, win);
    expect(p.left).toBeGreaterThanOrEqual(8);
    expect(p.left + tip.w).toBeLessThanOrEqual(win.w - 8);
    expect(p.top).toBeGreaterThanOrEqual(8);
    expect(p.top + tip.h <= at.top || p.top >= at.bottom).toBe(true);
  }
});
