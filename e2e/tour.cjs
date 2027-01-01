// The fifteen minutes of docs/investor.md on a clean profile, step by step. Every step has to answer on the first try.
const { open, run, swing } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, until, done } = await open("", { fresh: true });
  const said = () => page.evaluate(() => document.body.innerText);
  const to = async (path) => {
    await page.evaluate((p) => (location.hash = `#/${p}`), path);
    await page.waitForTimeout(600);
  };
  await still();
  check("0  it starts on the bench", (await page.evaluate(() => location.hash)) === "#/sandbox", await page.evaluate(() => location.hash));
  await page.keyboard.press("Enter");
  for (let i = 0; i < 4 && (await page.locator(".tour, .tip").first().isVisible().catch(() => false)); i++) await page.keyboard.press("Enter");
  const left = async () => Number(/(\d+) \/ \d+ (mermi|rounds)/.exec(await said())?.[1]);
  const full = await left();
  for (let i = 0; i < 3; i++) {
    await shoot();
    if (!i) await swing(page);
  }
  check("1  three shots, three rounds fewer", (await left()) === full - 3, [full, await left()]);
  check("1  the card says how far and which way", /\d+(,\d+)? cm (yukarı|aşağı|sağ|sol)/.test(await page.locator(".hit-card").innerText()), await page.locator(".hit-card").innerText());
  const dial = () => page.evaluate(() => document.querySelector(".turret")?.textContent);
  const before = await dial();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowUp");
  check("3  the turret turns", await until(async () => (await dial()) !== before), before);
  await page.keyboard.press("KeyM");
  check("5  the shot can be seen again", await until(() => page.evaluate(() => /flying|film|replay/.test(document.body.className) || Boolean(document.querySelector(".film, .replay, .flight-bar")))), await page.evaluate(() => document.body.className));
  await page.keyboard.press("Escape");
  await to("lesson/scope");
  check("6  the instructor's zero opens", !(await said()).includes("bulunamadı"));
  await to("rifle");
  check("8  gear links to its sources", (await page.locator('a[href^="https://"]').count()) > 0);
  await to("maps");
  await to("sandbox");
  const pick = page.locator("#distance, .dist-pick select").first();
  check("10 distances can be picked", (await pick.count()) > 0);
  await to("dope");
  check("13 the logbook opens", (await page.locator("main").innerText()).length > 60);
  await to("settings");
  check("14 accessibility is in the settings", /Erişilebilirlik|Accessibility/.test(await page.evaluate(() => document.querySelector("main").textContent)));
  await page.reload();
  check("a reload comes back to the same place", await until(async () => (await page.evaluate(() => location.hash)) === "#/settings"));
  await done();
});
