// Writes docs/gear-report.md: how many parts of each class, how many figures have a source, and which sources are old.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (p) => JSON.parse(readFileSync(new URL(`../src/data/${p}`, import.meta.url), "utf8"));
const gear = read("gear.json");
const sources = read("gear-sources.json");
const today = process.env.TODAY ? new Date(process.env.TODAY) : new Date();
const old = (id) => today - Date.parse(`${sources[id]?.checked}T00:00:00Z`) > 366 * 864e5;
// The game's own estimates, not something a maker prints.
const MODEL = ["sightHeightIn", "trackingError", "velocityDeltaMps", "poiShiftMoa", "heightIn"];
const line = (name, rows) => {
  const linked = rows.filter((r) => sources[r.id]?.url).length;
  const maker = rows.filter((r) => ["maker", "site"].includes(sources[r.id]?.kind)).length;
  const whole = rows.filter((r) => !r.unverified?.some((f) => !MODEL.includes(f))).length;
  return `| ${name} | ${rows.length} | ${linked} | ${maker} | ${whole} |`;
};
const head = "| Class | Entries | With a source link | From the maker | Every figure confirmed |\n|---|---|---|---|---|";
// The eight classes the catalogue is audited against, fifteen rifles each.
const CLASSES = {
  "AR-15 pattern": (r) => ["carbine", "spr"].includes(r.category) && r.stock !== "bullpup",
  "AR-10 pattern": (r) => r.category === "battle",
  "Hunting, bolt action": (r) => r.category === "hunting",
  "Precision and PRS": (r) => r.category === "precision",
  ".300 magnum": (r) => r.category === "magnum",
  ".338 Lapua": (r) => r.category === "lapua338",
  ".50 BMG": (r) => r.category === "bmg50",
  ".22 LR trainers": (r) => r.category === "rimfire",
};
const classes = Object.keys(CLASSES);
const inClass = (c) => gear.rifles.filter(CLASSES[c]);
const outside = gear.rifles.filter((r) => !classes.some((c) => CLASSES[c](r)));
const all = Object.values(gear).filter(Array.isArray).flat();
const stale = all.filter((r) => sources[r.id] && old(r.id)).map((r) => r.id);
const short = classes.filter((c) => inClass(c).length < 15);
mkdirSync(new URL("../docs/", import.meta.url), { recursive: true });
writeFileSync(new URL("../docs/gear-report.md", import.meta.url), `# Gear catalogue

Written by \`npm run gear:report\`. Unconfirmed figures are marked in the game.

## Rifles

${head}
${classes.map((c) => line(c, inClass(c))).join("\n")}

Fewer than fifteen entries: ${short.join(", ") || "none"}. The gap is left open rather than filled with figures nobody published. One rifle in several barrel lengths counts once for each length its maker lists.

In the catalogue but outside these classes: ${outside.map((r) => `${r.brand} ${r.name}`).join(", ") || "none"}.

## Other parts

${head}
${["scopes", "suppressors", "lasers", "mounts", "supports", "adapters", "muzzles", "threads", "stocks", "slings", "instruments"].filter((k) => gear[k]).map((k) => line(k, gear[k])).join("\n")}

## Sources not opened for a year

${stale.length ? stale.map((id) => `- ${id}`).join("\n") : "None."}
`);
console.log(`docs/gear-report.md: ${all.length} parts, ${stale.length} old sources`);
