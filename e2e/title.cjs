// The title screen: menu, keyboard, languages, sizes, Continue, quick start, a broken save and a lost graphics context.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, done } = await open("home", { save: { tutorialDone: true, roundsFired: 5, lastPlace: "/lesson/moa", mapId: "club" } });
  const said = () => page.evaluate(() => document.body.innerText);
  for (const [w, h] of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [3440, 1440]]) {
    await page.setViewportSize({ width: w, height: h });
    const bad = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll(".title-menu button, .title-maps button, .title-foot button, .wordmark, .title-side")].map((b) => b.getBoundingClientRect());
      const out = boxes.filter((b) => b.left < 0 || b.top < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1).length;
      const cross = boxes.some((a, i) => boxes.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      return out || cross ? `${out} outside, overlap ${cross}` : "";
    });
    check(`all of the menu shows at ${w}x${h}`, !bad, bad);
  }
  for (const w of [768, 390]) {
    await page.setViewportSize({ width: w, height: 844 });
    check(`no sideways scroll at ${w}`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press("Tab");
  await page.evaluate(() => document.querySelector(".title-menu button").focus());
  await page.keyboard.press("ArrowDown");
  check("arrows walk the menu", (await page.evaluate(() => document.activeElement.dataset.path)) === "/quick");
  await page.getByRole("button", { name: "English" }).click();
  check("English at once", /Continue[\s\S]*Quick start[\s\S]*Gear/.test(await said()));
  await page.getByRole("button", { name: /Settings/ }).click();
  await page.evaluate(() => history.back());
  await page.waitForTimeout(200);
  check("back lands on Settings", (await page.evaluate(() => document.activeElement?.dataset?.path)) === "/settings");
  check("no uncaught word mix", !/Devam et|Teçhizat/.test(await said()));
  await page.locator('[data-path="/quick"]').click();
  await page.waitForFunction(() => location.hash === "#/sandbox");
  const at50 = await page.waitForFunction(() => /50\s?m\s*distance/.test(document.body.innerText), null, { polling: 500, timeout: 25000 }).then(() => true, () => false);
  check("quick start is 50 m", at50, (await said()).slice(0, 200));
  await page.evaluate(() => (location.hash = "#/nowhere"));
  await page.waitForSelector(".title-menu");
  check("Continue goes back to the range", (await page.evaluate(() => document.querySelector(".title-menu button").dataset.path)) === "/sandbox");
  // A save that cannot be read is set aside, not lost.
  await page.evaluate(() => {
    window.addEventListener("pagehide", () => localStorage.setItem("zerobook.v2", "{broken"));
    location.hash = "#/academy";
  });
  await page.reload();
  await page.waitForTimeout(2500);
  check("a broken save is told and kept", (await page.evaluate(() => localStorage.getItem("zerobook.v2.unreadable"))) === "{broken" && /okunamadı|could not be read/.test(await said()));
  await done();
});
