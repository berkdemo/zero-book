// Hours in one go: maps, rifles and pages change all the time, and nothing may pile up.   node e2e/soak.cjs [minutes]
const { open, run } = require("./lib.cjs");
run(async () => {
  const minutes = Number(process.argv[2] ?? 3);
  const { page, check, done } = await open("sandbox", { save: { mapId: "club" }, width: 480, height: 300 });
  const end = Date.now() + minutes * 60000;
  const began = Date.now();
  const seen = [];
  const maps = ["club", "arizona", "valley", "tunnel", "snow"];
  for (let round = 0; Date.now() < end || round < 4; round++) {
    for (const map of maps) {
      await page.evaluate(() => (location.hash = "#/maps"));
      // Polled, not tied to frames: software drawing can be many frames behind.
      await page.waitForFunction(() => document.querySelector(".map-card"), null, { polling: 200 });
      await page.evaluate((id) => document.querySelector(`[data-map=${id}]`).click(), map);
      await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 300, timeout: 60000 });
      await page.keyboard.press("Space", { delay: 600 });
      await page.waitForTimeout(700);
      if (process.env.SAY) console.log(`${map} ${Math.round((Date.now() - began) / 1000)} s`);
    }
    const now = await page.evaluate(() => {
      const { geometries, textures } = window.__zb.renderer.info.memory;
      window.gc?.();
      return { geometries, textures, heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6), nodes: document.getElementsByTagName("*").length };
    });
    seen.push(now);
    console.log(`round ${round + 1}: ${JSON.stringify(now)}`);
  }
  // The first round fills the stores; from the second on every round must look alike.
  const [a, b] = [seen[1], seen[seen.length - 1]];
  check(`shapes do not pile up over ${seen.length} rounds`, b.geometries <= a.geometries * 1.05 + 10, seen);
  check("nor do pictures", b.textures <= a.textures * 1.05 + 5, seen);
  check("nor does the page", b.nodes <= a.nodes * 1.1 + 20, seen);
  check("memory stays level", b.heapMB <= a.heapMB * 1.4 + 40, seen);
  await done();
// Four rounds take about a dozen minutes on the shared runner.
}, Math.max(22, Number(process.argv[2] ?? 3) + 10));
