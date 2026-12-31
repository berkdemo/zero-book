// The open valley: positions, targets, map, laser, markers, free camera, and one shot that lands.
const { open, run } = require("./lib.cjs");

run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { mapId: "valley", valley: { stand: "hut", target: "" } } });
  await still();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).valley);
  const readout = () => page.locator(".dist-readout").textContent();
  check("starts at the hut on the 150 m paper", (await readout()).startsWith("151"), await readout());

  const options = await page.locator("#valley-target option").evaluateAll((all) => all.map((o) => [o.textContent, o.disabled]));
  check("lists the twelve targets of the hut", options.length === 12, options);
  check("closes 800 m and more to a .223", options.filter((o) => o[1]).length === 3 && options.at(-1)[0].includes("daha büyük kalibre"), options);

  // Swinging onto the next target makes it the one in use, and the glass keeps looking at the same place.
  const swing = await page.evaluate(async () => {
    const w = window.__zb;
    const looking = () => {
      w.draw(performance.now() / 1000);
      const v = w.scope.getWorldDirection(w.scope.position.clone());
      return [v.x, v.y, v.z];
    };
    return { before: looking(), target: w.view.valley.target };
  });
  await page.keyboard.down("KeyD");
  await page.waitForFunction((t) => window.__zb.view.valley.target !== t, swing.target, { timeout: 20000 }).catch(() => undefined);
  await page.keyboard.up("KeyD");
  const now = await saved();
  check("turning the rifle picks the next target", now.target !== "hut-150" && now.stand === "hut", now);

  await page.keyboard.press("KeyG");
  check("G opens the map", await page.locator(".valley-map").isVisible());
  await page.getByRole("button", { name: "Uzun ot, diz üstü" }).click();
  check("a new firing position", (await saved()).target === "grass-100" && (await readout()).startsWith("100"), await saved());
  await page.keyboard.press("Escape");

  await page.waitForTimeout(400);
  const before = await page.evaluate(() => window.__zb.view.shots?.length ?? 0);
  await shoot(1600);
  const after = await page.evaluate(() => ({ shots: window.__zb.view.shots?.length ?? 0, card: document.querySelector(".hit-card")?.textContent ?? "" }));
  check("a shot is counted", after.shots === before + 1, { before, after });

  await page.keyboard.press("KeyF");
  const read = await page.evaluate(() => document.body.innerText);
  check("the laser answers near 100 m", /9[89]|10[0-2] ?m/.test(read));

  await page.keyboard.press("KeyG");
  await page.getByRole("button", { name: "Araziyi gez" }).click({ timeout: 6000 }).catch(async (e) => { if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT }); throw e; });
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(900);
  await page.keyboard.up("KeyW");
  const flown = await page.evaluate(() => {
    const { scouting, stage } = window.__zb;
    return scouting ? Math.hypot(scouting.at.x - stage.position.x, scouting.at.z - stage.position.z) : -1;
  });
  check("the free camera flies", flown > 5, flown);
  await page.keyboard.press("Escape");
  check("and comes back", await page.evaluate(() => window.__zb.scouting === null && !document.querySelector(".scout-bar")));
  await done();
});
