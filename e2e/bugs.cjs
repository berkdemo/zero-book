// Faults found in the 31 December play-test.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, until, still, shoot, done } = await open("sandbox", { save: { showFps: true } });
  await page.waitForFunction(() => window.__zb);
  check("loading screen covers the start", await page.locator(".loading-screen").isVisible());
  const t0 = Date.now();
  await still();
  await page.waitForTimeout(300);
  check("loading screen goes away", !(await page.locator(".loading-screen").isVisible()));
  console.log(`     ready after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  check("rifle, shooter and tripods are there", await page.evaluate(() => Boolean(window.__zb.rifle?.visible && window.__zb.life?.self && window.__zb.life.onTripods.every((x) => x.parent))));
  const option = await page.evaluate(() => {
    const o = document.querySelector(".dist-pick option:not(:checked)");
    const s = getComputedStyle(o);
    return [s.color, s.backgroundColor];
  });
  check("distance options are light on dark", option.join() === "rgb(244, 241, 234),rgb(22, 25, 28)", option);
  await page.selectOption(".dist-pick select", "300");
  check("label follows the list at once", (await page.locator(".dist-readout").innerText()) === "300 m");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.down("q");
  let lean = 0;
  for (let i = 0; i < 60 && Math.abs(lean) <= 1; i++) {
    await page.waitForTimeout(200);
    lean = await page.evaluate(() => window.__zb.aimCantDeg);
  }
  await page.keyboard.up("q");
  check("Q leans the rifle", Math.abs(lean) > 1, lean);
  await shoot(2200);
  // It settles on the game's own clock, and a slow runner's clock lags behind.
  const level = () => page.evaluate(() => window.__zb.aimCantDeg);
  await until(async () => Math.abs(await level()) < 0.2);
  const after = await level();
  check("the rifle settles level after the shot", Math.abs(after) < 0.2, after);
  check("frame rate shows a number", /^\d+ FPS/.test(await page.locator(".fps-badge").innerText()), await page.locator(".fps-badge").innerText());
  await page.evaluate(() => (location.hash = "/settings"));
  await page.waitForSelector(".switch");
  const on = await page.locator(".switch", { hasText: "Mermi izi" }).getAttribute("aria-checked");
  await page.locator(".switch", { hasText: "Mermi izi" }).click();
  check("switches show their state", on === "true" && (await page.locator(".switch", { hasText: "Mermi izi" }).getAttribute("aria-checked")) === "false");
  await page.evaluate(() => (location.hash = "/sandbox"));
  await page.waitForSelector(".dist-readout");
  check("distance is kept", (await page.locator(".dist-readout").innerText()) === "300 m");
  check("camera is level", Math.abs(await page.evaluate(() => window.__zb.aimCantDeg)) < 0.01);
  check("turret clicks are kept", /2/.test(await page.locator(".drum .readout").first().innerText()), await page.locator(".drum .readout").first().innerText());
  await page.reload();
  await page.waitForSelector(".dist-readout");
  check("distance survives a reload", (await page.locator(".dist-readout").innerText()) === "300 m");
  const words = await page.evaluate(() => document.querySelector("#app").innerText);
  check("no English turret words", !/\b(UP|DOWN|LEFT|RIGHT)\b/.test(words), words.match(/.{12}\b(UP|DOWN|LEFT|RIGHT)\b.{12}/)?.[0]);
  await done();
});
