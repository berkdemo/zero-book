// A finished group: its numbers, its picture, and its place in the logbook with a note.
const { readFileSync, writeFileSync } = require("node:fs");
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { mapId: "club", language: "tr" } });
  await still();
  // The first shot tells how far off the paper the rifle points. Swing by that much and start the group again.
  await shoot(700);
  const off = JSON.parse(await page.evaluate(() => window.__zbShot())).aimM;
  await page.evaluate(async ([x, y]) => {
    const app = document.querySelector("#app");
    const w = window.__zb;
    const goal = [w.aimYaw - x / 100, w.aimPitch - y / 100];
    Object.defineProperty(document, "pointerLockElement", { configurable: true, get: () => app });
    for (let i = 0; i < 60; i++) {
      const [dx, dy] = [goal[0] - w.aimYaw, goal[1] - w.aimPitch];
      if (Math.hypot(dx, dy) < 0.0004) break;
      const e = new MouseEvent("mousemove", { bubbles: true });
      const step = (v) => Math.sign(v) * Math.min(12, Math.abs(v) * 6000);
      Object.defineProperties(e, { movementX: { value: step(dx) }, movementY: { value: -step(dy) } });
      app.dispatchEvent(e);
      await new Promise((r) => setTimeout(r, 60));
    }
    delete document.pointerLockElement;
  }, [off.xM, off.yM]);
  await page.locator("button", { hasText: "Yeni grup" }).first().evaluate((b) => b.click());
  await page.waitForTimeout(300);
  const logged = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).growth?.groups?.length ?? 0);
  // One press finds the magazine empty and changes it, so count the group and not the presses.
  for (let i = 0; i < 9 && !(await logged()); i++) {
    await shoot(900);
  }
  page.on("console", (m) => m.type() === "error" && console.log("  page said:", m.text()));
  const line = await page.locator(".group-stats").first().textContent();
  check("the card tells mean radius and both deviations", /Ortalama yarıçap .*yatay .*dikey/.test(line), line);
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 12000 * (process.env.CI ? 4 : 1) }), page.locator("button", { hasText: "Grubu resim kaydet" }).first().evaluate((b) => b.click())]);
  const png = readFileSync(await file.path());
  check("the picture is 1600 by 1200", png.readUInt32BE(16) === 1600 && png.readUInt32BE(20) === 1200);
  if (process.env.SHOT) writeFileSync(`${process.env.SHOT}/group.png`, png);
  await page.evaluate(() => (location.hash = "#/dope"));
  check("the spotting scope stays on the range", await page.locator(".spotter").isHidden());
  const note = page.locator(".group-entry textarea").first();
  await note.fill("Rüzgâr soldan");
  await note.blur();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).growth.groups);
  const [g] = await saved();
  check("the group is in the book with map, kit and note", g?.note === "Rüzgâr soldan" && Boolean(g.map && g.kit) && g.shots === 5, g);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/book.png` });
  await page.locator(".group-entry button").last().click();
  const without = (await saved()).length;
  await page.locator(".group-entry button").last().click();
  check("deleting can be taken back", without === 0 && (await saved()).length === 1, without);
  await done();
});
