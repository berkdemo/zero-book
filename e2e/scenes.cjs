// Fixed scenes against their stored tones. A scene is kept as 24 x 15 mean colours, so grain and edge smoothing do not count,
// but a missing texture, a black sky or a lost target does.   node e2e/scenes.cjs [a|b|c] [--update]
const { readFileSync, writeFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const { open, run } = require("./lib.cjs");
const FILE = join(__dirname, "scenes.json");
const parts = ["a", "b", "c"].filter((p) => process.argv.includes(p));
const update = process.argv.includes("--update");
const [W, H] = [24, 15];
/** Mean difference of a scene and of its worst cell, 0 to 255. */
const LIMIT = { mean: 5, cell: 45 };

const SCENES = {
  a: [
    { id: "bench", save: { mapId: "club" }, view: { scoped: false } },
    { id: "side", save: { mapId: "club" }, view: { laneView: true, sideView: true }, cell: 65 }, // A neighbour a step further on is one light cell.
    { id: "scope-50", save: { mapId: "club", lastRange: { mapId: "club", distanceM: 50 } }, m: 50 },
  ],
  b: [
    { id: "scope-100", save: { mapId: "club" }, m: 100 },
    { id: "club-dusk", save: { mapId: "club", timeOfDay: "evening" }, m: 100 },
    { id: "scope-300", save: { mapId: "texas" }, m: 300 },
  ],
  c: [
    { id: "texas-dusk", save: { mapId: "texas", timeOfDay: "evening" }, m: 100 },
    { id: "valley-mist", save: { mapId: "valley", timeOfDay: "morning" }, view: { scoped: false } },
    { id: "valley-dusk", save: { mapId: "valley", timeOfDay: "evening" } },
  ],
};
const CHOSEN = Object.entries(SCENES).filter(([p]) => !parts.length || parts.includes(p)).flatMap(([, list]) => list);

run(async () => {
  const known = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
  let bad = 0;
  for (const scene of CHOSEN) {
    const { page, still, close } = await open("sandbox", { save: { quality: "medium", ...scene.save } });
    const check = (name, ok) => {
      if (!ok) bad += 1;
      console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
    };
    await still();
    if (scene.m) {
      await page.selectOption(".dist-pick select", String(scene.m)).catch(() => 0);
      await still();
    }
    const seen = await page.evaluate(([W, H, view]) => {
      const z = window.__zb;
      Object.assign(z.view, view ?? {});
      z.aimYaw = z.aimPitch = z.aimCantDeg = 0;
      for (let n = 0; n < 3; n++) z.draw(5);
      const from = document.querySelector("#world");
      const small = Object.assign(document.createElement("canvas"), { width: W * 8, height: H * 8 });
      const g = small.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(from, 0, 0, W * 8, H * 8);
      const d = g.getImageData(0, 0, W * 8, H * 8).data;
      const cells = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const sum = [0, 0, 0];
        for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) for (let c = 0; c < 3; c++) sum[c] += d[((y * 8 + v) * W * 8 + x * 8 + u) * 4 + c];
        cells.push(...sum.map((s) => Math.round(s / 64)));
      }
      return cells;
    }, [W, H, scene.view]);
    if (process.env.OUT) await page.locator("#world").screenshot({ path: `${process.env.OUT}/scene-${scene.id}.png` });
    if (update) {
      known[scene.id] = seen;
      console.log(`kept ${scene.id}`);
      await close();
      continue;
    }
    const want = known[scene.id];
    const off = want?.map((v, k) => Math.abs(v - seen[k])) ?? [255];
    const cell = off.reduce((a, _, k) => (k % 3 ? a : Math.max(a, (off[k] + off[k + 1] + off[k + 2]) / 3)), 0);
    const mean = off.reduce((a, b) => a + b, 0) / off.length;
    check(`${scene.id} looks as before (mean ${mean.toFixed(1)}, worst ${cell.toFixed(0)})`, mean <= LIMIT.mean && cell <= (scene.cell ?? LIMIT.cell));
    await close();
  }
  if (update) {
    const now = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
    for (const s of CHOSEN) now[s.id] = known[s.id];
    writeFileSync(FILE, `{\n${Object.entries(now).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  }
  process.exit(bad ? 1 : 0);
// Nine ranges one after another: ten minutes and more where there is no graphics card.
}, 22);
