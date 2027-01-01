/**
 * The solver against ten loads from Federal's 2025 catalogue, pages 50–53 ("Federal Premium Gold Medal", long range columns).
 * Published there: 59 °F, 29.53 inHg, sights 1.5 in above the bore, 200 yd zero, 10 mph full crosswind, inches to one decimal, fps.
 * The catalogue does not name the humidity; dry air is used here. docs/ACCURACY.md is written by: ZB_WRITE=1 npx vitest run published
 */
import { expect, it } from "vitest";
import { ICAO_SEA_LEVEL } from "./atmosphere";
import { G1, G7 } from "./dragTables";
import { impactFromZero } from "./solver";
// @ts-expect-error node modules carry no types in this project
import { readFileSync, writeFileSync } from "node:fs";

const YD = 0.9144;
const FPS = 0.3048;
const RANGES = [100, 200, 300, 400, 500];
/** Code, load, G1, muzzle and 100–500 yd speed, height at 100, 300, 400 and 500 yd, drift at 100–500 yd. */
const TABLE: [string, string, number, number[], number[], number[]][] = [
  ["GM223M", ".223 Rem 69 gr", 0.301, [2950, 2642, 2353, 2084, 1832, 1604], [1.7, -8.1, -24.1, -51.0], [1.0, 4.3, 10.3, 19.3, 32.4]],
  ["GM223M3", ".223 Rem 77 gr", 0.372, [2720, 2481, 2255, 2041, 1838, 1652], [2.1, -9.0, -26.1, -54.1], [0.9, 3.8, 9.0, 16.7, 27.9]],
  ["GM224VLK1", ".224 Valkyrie 90 gr", 0.563, [2700, 2542, 2388, 2241, 2098, 1961], [1.9, -8.1, -23.2, -45.9], [0.6, 2.4, 5.7, 10.6, 16.9]],
  ["GM65CRD1", "6.5 Creedmoor 140 gr", 0.535, [2675, 2509, 2350, 2196, 2048, 1905], [2.0, -8.4, -23.9, -47.5], [0.6, 2.6, 6.2, 11.3, 18.1]],
  ["GM308M", ".308 Win 168 gr", 0.462, [2650, 2460, 2277, 2103, 1936, 1778], [2.1, -8.9, -25.5, -51.5], [0.7, 3.1, 7.4, 13.4, 22.0]],
  ["GM308M2", ".308 Win 175 gr", 0.505, [2600, 2427, 2262, 2102, 1949, 1803], [2.2, -9.1, -25.8, -51.8], [0.6, 2.9, 6.9, 12.5, 20.3]],
  ["GM3006M", ".30-06 168 gr", 0.463, [2700, 2508, 2324, 2148, 1980, 1819], [2.0, -8.5, -24.5, -49.2], [0.7, 3.0, 7.2, 13.2, 21.3]],
  ["GM300WM", ".300 Win Mag 190 gr", 0.533, [2900, 2725, 2557, 2395, 2239, 2089], [1.6, -6.9, -19.9, -39.9], [0.6, 2.4, 5.5, 10.1, 16.4]],
  ["GM338LM", ".338 Lapua 250 gr", 0.587, [2950, 2789, 2634, 2484, 2339, 2199], [1.5, -6.5, -18.5, -37.1], [0.5, 2.1, 4.9, 8.8, 14.3]],
  ["GM338LM2", ".338 Lapua 300 gr", 0.768, [2580, 2466, 2355, 2248, 2143, 2040], [2.1, -8.5, -23.8, -46.6], [0.4, 1.8, 4.3, 8.0, 12.8]],
];

const air = { ...ICAO_SEA_LEVEL, temperatureC: 15, pressureHpa: 29.53 * 33.8639, humidity: 0 };
const rows = TABLE.map(([code, name, bc, speeds, heights, drifts]) => {
  const shot = { load: { muzzleVelocityMps: speeds[0] * FPS, bc, dragModel: "G1" as const }, sightHeightM: 1.5 * 0.0254, zeroRangeM: 200 * YD, atmosphere: air };
  const calm = RANGES.map((yd) => impactFromZero(shot, yd * YD));
  const windy = RANGES.map((yd) => impactFromZero({ ...shot, windMps: { x: 0, y: 0, z: 10 * 0.44704 } }, yd * YD));
  return {
    code, name,
    speed: calm.map((h, i) => h.speedMps - speeds[i + 1] * FPS),
    height: [0, 2, 3, 4].map((r, i) => calm[r].yM * 100 - heights[i] * 2.54),
    drift: windy.map((h, i) => (Math.abs(h.zM - calm[i].zM) * 100) - drifts[i] * 2.54),
  };
});

it.each(rows)("$code agrees with the maker's table", ({ speed, height, drift }) => {
  expect(Math.abs(height[0])).toBeLessThan(0.3);
  expect(Math.abs(height[1])).toBeLessThan(1);
  expect(Math.abs(height[3])).toBeLessThan(3);
  expect(Math.max(...speed.map(Math.abs))).toBeLessThan(3);
  expect(Math.abs(drift[2])).toBeLessThan(1);
});

/** Read on 2027-01-01. What Federal's catalogue has no match load for. Hornady: tables "adjusted to standard conditions", 59 °F, 29.53 inHg, 78 %. CCI names no air. */
const MORE = [
  { name: "6 mm Creedmoor 108 gr ELD Match", from: "hornady.com 81391", bc: 0.536, sightIn: 1.5, zeroYd: 200, air: { ...air, humidity: 0.78 }, yards: [100, 200, 300, 400, 500], speeds: [2960, 2784, 2615, 2453, 2296, 2144], heights: [1.5, 0, -6.6, -19, -38] },
  { name: ".50 BMG 750 gr A-Tip Match", from: "hornady.com 8270", bc: 1.05, sightIn: 1.8, zeroYd: 200, air: { ...air, humidity: 0.78 }, yards: [100, 200, 300, 400, 500], speeds: [2815, 2727, 2641, 2557, 2474, 2393], heights: [1.4, 0, -6.4, -18.2, -35.6] },
  { name: ".22 LR 40 gr CCI Standard Velocity", from: "cci-ammunition.com 35", bc: 0.12, sightIn: 1.5, zeroYd: 100, air, yards: [25, 50, 75, 100], speeds: [1070, null, 977, 940, 908], heights: [2.2, 3.8, 3.1, 0] },
].map((t) => {
  const shot = { load: { muzzleVelocityMps: t.speeds[0]! * FPS, bc: t.bc, dragModel: "G1" as const }, sightHeightM: t.sightIn * 0.0254, zeroRangeM: t.zeroYd * YD, atmosphere: t.air };
  const hits = t.yards.map((yd) => impactFromZero(shot, yd * YD));
  return { ...t, height: hits.map((h, i) => h.yM * 100 - t.heights[i] * 2.54), speed: hits.map((h, i) => (t.speeds[i + 1] === null ? null : h.speedMps - t.speeds[i + 1]! * FPS)) };
});

it.each(MORE)("$name agrees with the maker's page", ({ height, speed }) => {
  expect(Math.max(...height.map(Math.abs))).toBeLessThan(1);
  expect(Math.max(...speed.map((v) => Math.abs(v ?? 0)))).toBeLessThan(3);
});

it("docs/ACCURACY.md shows these numbers", () => {
  const f = (v: number) => (Math.abs(v) < 0.05 ? "0.0" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`);
  const doc = `# How close the solver is to a published table

Ten loads from the Federal 2025 catalogue (pages 50–53, long range columns): 59 °F, 29.53 inHg, sights 1.5 in over the bore, 200 yd zero, 10 mph full crosswind, G1.
Every cell is our figure minus theirs. The catalogue rounds to 0.1 in, so ±0.13 cm is its own rounding. It does not give the humidity; we used dry air.

Height, cm:

| Load | 91 m | 274 m | 366 m | 457 m |
|---|---|---|---|---|
${rows.map((r) => `| ${r.name} (${r.code}) | ${r.height.map(f).join(" | ")} |`).join("\n")}

Wind drift, cm, and speed at 457 m, m/s:

| Load | 91 m | 183 m | 274 m | 366 m | 457 m | Speed |
|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r.name} | ${r.drift.map(f).join(" | ")} | ${f(r.speed[4])} |`).join("\n")}

Three cartridges the catalogue has no match load for, from the makers' own pages (2027-01-01). Hornady says its tables are adjusted to 59 °F, 29.53 inHg and 78 % humidity; CCI names no air, so the same dry air is used. Height, cm, and speed, m/s, at each distance the page prints:

| Load | Page | Zero, sights | Distances, yd | Height | Speed |
|---|---|---|---|---|---|
${MORE.map((r) => `| ${r.name} | ${r.from} | ${r.zeroYd} yd, ${r.sightIn} in | ${r.yards.join(", ")} | ${r.height.map(f).join(", ")} | ${r.speed.map((v) => (v === null ? "not given" : f(v))).join(", ")} |`).join("\n")}

No maker's table for a 5.56 NATO load was found that names its figures; .223 Rem stands in for it.

The G1 and G7 curves are JBM's files. On 2027-01-01 every point (79 and 84) was held against the tables in py-ballisticcalc 3.1.1, a separate project: no difference.

This compares two calculations. It says nothing about how one real rifle shoots; for that, chronograph the load and confirm on paper.
The catalogue stops at 500 yd, so nothing here covers 600 m. Hornady 4DOF and JBM were not used: both are calculators, not published tables.
`;
  const url = new URL("../../docs/ACCURACY.md", import.meta.url);
  if ((globalThis as { process?: { env: Record<string, string> } }).process?.env.ZB_WRITE) writeFileSync(url, doc);
  expect(readFileSync(url, "utf8")).toBe(doc);
});

it("the drag curves hold at low, sound and high speed", () => {
  const at = (table: readonly (readonly [number, number])[], mach: number) => table.find(([m]) => m === mach)?.[1];
  expect([0.5, 1, 2].map((m) => at(G1, m))).toEqual([0.2032, 0.4805, 0.5934]);
  expect([0.5, 1, 2].map((m) => at(G7, m))).toEqual([0.1194, 0.3803, 0.2980]);
});
