import { describe, expect, it } from "vitest";
import { calmNow, FlashGate, FRESH_ACCESS, helpUsed, PALETTES, readAccess, type Vision } from "./access";

// Machado, Oliveira and Fernandes 2009, full severity, on linear light.
const SEEN: Record<Exclude<Vision, "off">, number[]> = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};
const linear = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const through = (m: number[], [r, g, b]: number[]) => [0, 1, 2].map((i) => Math.min(1, Math.max(0, m[i * 3] * r + m[i * 3 + 1] * g + m[i * 3 + 2] * b)));
const lab = ([r, g, b]: number[]) => {
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const apart = (a: number[], b: number[]) => 100 * Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
const light = (rgb: number[]) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];

describe("access", () => {
  it("reads any save, and turns the old switch into a colour profile", () => {
    expect(readAccess(undefined)).toEqual(FRESH_ACCESS);
    expect(readAccess(undefined, true).vision).toBe("deutan");
    expect(readAccess({ scale: 9, kick: -1, vision: "x", calm: "on", speak: "yes", untimed: true })).toEqual({ ...FRESH_ACCESS, scale: 1.5, kick: 0, calm: "on", untimed: true });
  });
  it("follows the computer until told otherwise", () => {
    expect(calmNow(FRESH_ACCESS, true)).toBe(true);
    expect(calmNow({ ...FRESH_ACCESS, calm: "off" }, true)).toBe(false);
    expect(helpUsed({ ...FRESH_ACCESS, easyTrigger: true, untimed: true })).toEqual(["trigger", "clock"]);
  });
  it("keeps hit and miss apart for the eyes each palette is for, and readable on paper", () => {
    for (const v of ["protan", "deutan", "tritan"] as const) {
      const { hit, miss } = PALETTES[v];
      expect(apart(through(SEEN[v], linear(hit)), through(SEEN[v], linear(miss))), v).toBeGreaterThan(15);
      for (const c of [hit, miss]) expect((light(linear("#f6f1e6")) + 0.05) / (light(linear(c)) + 0.05), c).toBeGreaterThan(4.5);
    }
  });
  it("never lets more than three flashes into a second", () => {
    const gate = new FlashGate();
    const seen = Array.from({ length: 1000 }, (_, i) => i / 100).filter((t) => gate.open(t));
    for (const t of seen) expect(seen.filter((x) => x >= t && x < t + 1).length).toBeLessThanOrEqual(3);
    expect(seen.length).toBeGreaterThan(20);
    expect(gate.open(0)).toBe(true);
  });
});
