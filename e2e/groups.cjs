// A finished group: its numbers, its picture, and its place in the logbook with a note.
const { readFileSync, writeFileSync } = require("node:fs");
const { open, run, swing } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { mapId: "club", language: "tr" } });
  await still();
  await shoot(700);
  await swing(page);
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
