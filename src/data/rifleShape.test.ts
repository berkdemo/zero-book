import { expect, it } from "vitest";
import { GEAR } from "./gear";
import { rifleShape } from "./rifleShape";

it("draws every rifle as long as its maker says, with the barrel it has", () => {
  for (const r of GEAR.rifles) {
    const shape = rifleShape(r);
    const end = Math.max(...shape.solids.map((s) => s.x[1]));
    expect(end, r.id).toBeCloseTo(shape.drawnM, 6);
    expect(shape.solids[0].x[1], r.id).toBeCloseTo(r.barrelIn * 0.0254, 6);
    for (const s of shape.solids) expect(s.x[1] > s.x[0] && s.y[1] > s.y[0] && s.x[0] >= 0, `${r.id} ${s.part}`).toBe(true);
    if (r.oalIn) expect(shape.drawnM).toBeCloseTo(r.oalIn * 0.0254, 6);
    else expect(shape.lengthM).toBeNull();
  }
});
