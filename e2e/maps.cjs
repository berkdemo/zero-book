// Every open range: it loads, the sheet is in the glass, and one shot at the nearest and the farthest target is fired and counted.
// `node e2e/maps.cjs 1/3` takes one third of the ranges, about half a minute each. SHOT=dir keeps a scoped picture of each; e2e/pictures.cjs takes the wide ones.
const { open, run } = require("./lib.cjs");
const { readFileSync } = require("node:fs");
/** Here the targets have numbers and the page must not tell the distance. */
const UNPOSTED = new Set(["field"]);
const all = [...readFileSync(`${__dirname}/../src/data/maps.ts`, "utf8").matchAll(/ {4}id: "(\w+)",\n {4}status: "open"[\s\S]*?distancesM: \[([^\]]*)\]/g)].map((m) => [m[1], m[2].split(",").map(Number), UNPOSTED.has(m[1])]).filter(([id]) => id !== "valley");
const [part, of] = (process.argv[2] ?? "1/1").split("/").map(Number);
const OUT = process.env.SHOT;
run(async () => {
  const mine = all.filter((_, i) => i % of === part - 1);
  const { page, still, shoot, check, until, done } = await open("sandbox", { save: { mapId: "club", quality: "low" }, width: 1100, height: 690 });
  await still();
  for (const [id, distances, unposted] of mine) {
    const name = (d) => (unposted ? `Hedef ${distances.indexOf(d) + 1}` : `${d} m`);
    // Every range is reached through the page of ranges, the way a player gets there.
    {
      await page.evaluate(() => (location.hash = "#/maps"));
      await page.waitForFunction(() => document.querySelector(".map-card"), null, { polling: 200 });
      await page.evaluate((id) => document.querySelector(`[data-map=${id}]`).click(), id);
    }
    await still();
    check(`${id} is the range asked for`, (await page.evaluate(() => window.__zb.view.mapId)) === id);
    for (const d of [distances[0], distances.at(-1)]) {
      if ((await page.textContent(".dist-readout")) !== name(d)) await page.selectOption(".dist-pick select", String(d));
      check(`${id} ${d} m is on the line`, await until(async () => (await page.textContent(".dist-readout")) === name(d)));
      await page.evaluate(() => window.__zb.draw());
      // What stands between the muzzle and the middle of the sheet, by the pictures' own shapes.
      const near = await page.evaluate((d) => {
        const w = window.__zb;
        const at = w.env.paper.getWorldPosition(new w.wide.position.constructor());
        const ground = w.env.ground;
        let low = Infinity;
        for (let s = 0.02; s < 0.98; s += 0.004) low = Math.min(low, 1.06 + (at.y - 1.06) * s - ground(0, -d * s));
        return { low, high: at.y - ground(0, -d) };
      }, d);
      check(`${id} ${d} m: nothing in the line of sight`, near.low > 0.3 && near.high > 0.9 && near.high < 2.2, near);
      const left = () => page.evaluate(() => document.querySelectorAll(".shell:not(.spent)").length);
      // A last round would start a reload of its own in the middle of the check.
      if ((await left()) < 2) {
        await page.keyboard.press("KeyR");
        await until(async () => (await left()) > 1);
      }
      await until(() => page.evaluate(() => window.__zb.progress().ready));
      const before = await left();
      await shoot(d > 600 ? 3200 : 1400);
      check(`${id} ${d} m: the shot is counted`, await until(async () => (await left()) === before - 1), [before, await left()]);
      if (OUT && d === distances[0]) await page.screenshot({ path: `${OUT}/${id}-scope.png` });
    }
  }
  await done();
});
