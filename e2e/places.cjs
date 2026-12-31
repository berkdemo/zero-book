// A distance typed by hand, units each on their own, links that lead nowhere, and the places played last.
const { open, run } = require("./lib.cjs");
const OUT = process.env.OUT;
run(async () => {
  const { page, still, check, done } = await open("sandbox");
  await still();
  await page.selectOption(".dist-pick select", "type");
  await page.keyboard.type("137");
  if (OUT) await page.locator(".stage-bar").screenshot({ path: `${OUT}/type.png` });
  await page.keyboard.press("Enter");
  check("137 m typed is 137 m", (await page.textContent(".dist-readout")) === "137 m", await page.textContent(".dist-readout"));
  await page.selectOption(".dist-pick select", "type");
  await page.keyboard.type("99999");
  await page.keyboard.press("Enter");
  check("never past the end of the lane", (await page.textContent(".dist-readout")) === "2000 m", await page.textContent(".dist-readout"));
  await page.selectOption(".dist-pick select", "type");
  await page.keyboard.press("Escape");
  check("Escape leaves it as it was", (await page.textContent(".dist-readout")) === "2000 m");

  await page.evaluate(() => (location.hash = "#/settings"));
  for (const [name, value] of [["Sıcaklık", "F"], ["Rüzgâr", "kmh"], ["Basınç", "inHg"]]) await page.locator("label", { hasText: new RegExp(`^${name}`) }).locator("select").first().selectOption(value);
  await page.evaluate(() => (location.hash = "#/sandbox"));
  await still();
  const card = await page.innerText(".wind-card, .hud-wind").catch(() => page.evaluate(() => document.querySelector(".wind-open").parentElement.innerText));
  check("each unit is its own", /°F/.test(card) && /inHg/.test(card) && /km\/h/i.test(card), card);

  for (const [path, back] of [["no-such-page", "#/"], ["lesson/none", "#/academy"], ["stage/none", "#/stages"]]) {
    await page.evaluate((h) => (location.hash = `#/${h}`), path);
    await page.locator("main.page .btn").first().click();
    const at = await page.evaluate(() => location.hash);
    check(`${path} says so and leads on`, at === back, at);
  }
  await page.evaluate(() => (location.hash = "#/lesson/bore"));
  await page.waitForSelector("#world", { state: "attached" });
  await page.evaluate(() => (location.hash = "#/"));
  await page.waitForSelector(".title-recent");
  const names = await page.locator(".title-recent .btn").allTextContents();
  check("the last places are on the title screen", names.length >= 1 && /2000 m/.test(names.join()), names);
  if (OUT) await page.screenshot({ path: `${OUT}/recent.png` });
  await done();
});
