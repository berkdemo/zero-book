import { expect, it, vi } from "vitest";
vi.stubGlobal("matchMedia", () => ({ matches: false }));
const { GaugeTimes, GAUGES, SHOWN_MS } = await import("./quietHud");

it("a reading shows for two seconds after it changed, and only then", () => {
  const t = new GaugeTimes();
  expect(t.quiet(0)).toEqual([...GAUGES]);
  t.tell("zoom", "7×", 1000);
  expect(t.quiet(1000 + SHOWN_MS - 1)).not.toContain("zoom");
  t.tell("zoom", "7×", 2500);
  expect(t.quiet(1000 + SHOWN_MS)).toContain("zoom");
  t.tell("zoom", "6×", 4000);
  expect(t.quiet(4100)).not.toContain("zoom");
  expect(t.quiet(4100)).toContain("turret");
});
