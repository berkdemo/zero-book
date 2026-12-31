/** Finds a clear spot for every valley target and writes src/data/valleyTargets.json. Run: node scripts/bake-valley.mjs */
import { writeFileSync } from "node:fs";
import { clearance, eyeOver, riverX, STANDS, TARGET_M, VALLEY, valleyHeight, woodAt } from "../src/data/valley.ts";

const PLAN = {
  hut: { look: 0, spread: 33, ranges: [120, 150, 200, 250, 300, 350, 400, 450, 500, 600, 800, 1000, 1500] },
  ridge: { look: 28, spread: 38, ranges: [250, 330, 400, 500, 600, 700, 900, 1200, 1600, 2000, 2500, 3000] },
  rock: { look: -22, spread: 38, ranges: [150, 250, 350, 450, 550, 650, 850, 1100, 1400, 1800, 2200] },
  grass: { look: 5, spread: 45, ranges: [100, 130, 180, 240, 300, 380, 460, 560, 750, 1000] },
};
const face = (m, i) => (m <= 300 ? ["mishen4", "mishen4", "ipscSteel"][i % 3] : m <= 460 ? ["ipscSteel", "mishen4"][i % 2] : m <= 650 ? ["ipscSteel", "gong60"][i % 2] : m <= 1100 ? "gong60" : m <= 2000 ? "plate100" : "plate200");
const out = [];
for (const stand of STANDS) {
  const { look, spread, ranges } = PLAN[stand.id];
  const taken = [];
  ranges.forEach((range, i) => {
    let best = null;
    const wantWood = i % 3 === 2;
    for (let deg = -spread; deg <= spread; deg += 0.25) {
      const a = ((look + deg) * Math.PI) / 180;
      const x = stand.x + Math.sin(a) * range;
      const z = stand.z - Math.cos(a) * range;
      if (x < VALLEY.west + 80 || x > VALLEY.east - 80 || z < VALLEY.north + 80 || Math.abs(x - riverX(z)) < 30) continue;
      if (Math.hypot(x - 430, z + 900) < 60) continue;
      const apart = Math.min(99, ...taken.map((t) => Math.abs(t - deg)));
      if (apart < 2.2) continue;
      const clear = clearance(stand, x, z);
      if (clear < 0.45) continue;
      const wood = woodAt(x, z);
      const rise = valleyHeight(x, z) + TARGET_M - eyeOver(stand);
      const score = Math.min(apart, 9) * 0.25 + (wantWood ? wood * 3 : -wood * 2) + Math.min(clear, 3) * 0.4 + Math.min(4, Math.abs(rise) / range * 50) * 0.3 - Math.abs(deg) * 0.02;
      if (!best || score > best.score) best = { score, deg, x, z, wood, rise };
    }
    if (!best) return console.log("no place", stand.id, range);
    taken.push(best.deg);
    const flat = Math.hypot(best.x - stand.x, best.z - stand.z);
    out.push({ id: `${stand.id}-${range}`, stand: stand.id, kind: face(range, i), x: Math.round(best.x * 10) / 10, z: Math.round(best.z * 10) / 10, rangeM: Math.round(Math.hypot(flat, best.rise) * 10) / 10, slopeDeg: Math.round((Math.atan2(best.rise, flat) * 1800) / Math.PI) / 10, wood: best.wood > 0.5 });
  });
}
writeFileSync(new URL("../src/data/valleyTargets.json", import.meta.url), `[\n${out.map((t) => `  ${JSON.stringify(t)}`).join(",\n")}\n]\n`);
console.log(out.length, "targets,", out.filter((t) => t.wood).length, "in the wood; slopes", Math.min(...out.map((t) => t.slopeDeg)), "to", Math.max(...out.map((t) => t.slopeDeg)));
