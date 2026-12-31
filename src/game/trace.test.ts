import { describe, expect, it } from "vitest";
import { breathDebrief, faultWords, readTrace, TraceRecorder, type AirState } from "./trace";

/** Two seconds of holding, then a shot. `hand` moves the rifle by itself. */
function shoot(air: AirState, pressS: number, hand: (t: number) => number = () => 0) {
  const r = new TraceRecorder();
  for (let i = 0; i <= 120; i++) {
    const t = i / 60;
    r.push({ t, xMoa: hand(t) + Math.sin(t * 3) * 0.1, yMoa: Math.sin(t * 4) * 0.1, handX: hand(t), handY: 0, trigger: 0 });
  }
  const trace = r.fire(2, air, pressS);
  for (let i = 121; i <= 200; i++) r.push({ t: i / 60, xMoa: 0, yMoa: 40, handX: 0, handY: 0, trigger: 0 });
  return trace;
}

describe("aim trace", () => {
  it("keeps one second before and half a second after", () => {
    const { points } = shoot("hold", 0.5);
    expect(points[0].t).toBeCloseTo(-1, 1);
    expect(points[points.length - 1].t).toBeGreaterThan(0.45);
    expect(points[points.length - 1].t).toBeLessThanOrEqual(0.5);
  });
  it("calls a calm shot clean and names what went wrong otherwise", () => {
    expect(readTrace(shoot("hold", 0.5))).toEqual([{ id: "clean", sure: true }]);
    expect(readTrace(shoot("hold", 0.05))[0]).toEqual({ id: "snatch", sure: true });
    expect(readTrace(shoot("empty", 0.5))[0].id).toBe("empty");
    expect(readTrace(shoot("hold", 0.5, (t) => (t > 1.95 ? (t - 1.95) * 60 : 0)))[0]).toEqual({ id: "flinch", sure: true });
  });
  it("does not take breath for a flinch, and says when it is unsure", () => {
    const calls = readTrace(shoot("moving", 0.5));
    expect(calls.map((c) => c.id)).toEqual(["breath"]);
    expect(calls[0].sure).toBe(false);
    expect(faultWords(calls[0], "en")).toMatch(/^Not certain/);
  });
  it("blames the breath for a tall group only when the breath moved", () => {
    const tall = (air: AirState) => [0, 0.03, -0.03].map((yM) => ({ xM: 0, yM, air }));
    expect(breathDebrief(tall("moving"), "en")).toMatch(/3 of 3/);
    expect(breathDebrief(tall("hold"), "en")).toBeNull();
  });
});
