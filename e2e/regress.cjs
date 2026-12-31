// Changes in the middle of things: settings during a group, a shot right after a new range, a new rifle over an open replay, no network.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, until, done } = await open("sandbox", { save: { mapId: "club" } });
  const said = () => page.locator("body").innerText();
  const left = async () => Number(/(\d+) \/ \d+ mermi/.exec(await said())?.[1]);
  await still();
  await page.context().setOffline(true);
  const full = await left();
  await shoot();
  await shoot();
  check("two shots are counted without a network", await until(async () => (await left()) === full - 2), [full, await left()]);
  await page.evaluate(() => (location.hash = "#/settings"));
  await page.locator("label.setting-row", { has: page.locator("option[value=ultra]") }).locator("select").selectOption("medium");
  await page.evaluate(() => (location.hash = "#/sandbox"));
  await page.context().setOffline(false);
  await still();
  check("the group outlives a change of picture quality", (await left()) === full - 2, await left());

  // The rifle changes while the last shot is being watched again.
  await page.keyboard.press("KeyB");
  await page.waitForTimeout(300);
  await page.evaluate(() => (location.hash = "#/rifle"));
  const rifle = page.locator('select[name="rifle"]');
  await rifle.selectOption(await rifle.locator("option").nth(3).getAttribute("value"));
  await page.evaluate(() => (location.hash = "#/sandbox"));
  await still();
  const loaded = await left();
  await shoot(1500);
  check("a new rifle fires after an open replay", (await left()) === loaded - 1, [loaded, await left()]);

  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("zerobook.v2"));
    localStorage.setItem("zerobook.v2", JSON.stringify({ ...s, mapId: "texas" }));
  });
  await page.reload();
  await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 100 });
  const before = await left();
  await page.keyboard.down("Space");
  await page.waitForTimeout(650);
  await page.keyboard.up("Space");
  await page.waitForTimeout(1500);
  check("the first moment on a new range takes a shot", await until(async () => (await left()) === before - 1), [before, await left()]);
  check("the settings page tells the build", (await page.evaluate(() => (location.hash = "#/settings")), /Sürüm 0\.\d+\.\d+ · \w{5,7} · 20\d\d-/.test(await page.locator(".build-line").innerText())));
  await done();
});
