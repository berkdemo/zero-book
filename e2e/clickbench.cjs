// The lesson on the size of a click: one click of the turret moves the dot about 0.7 cm on the 50 m sheet and twice that at 100 m.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, until, done } = await open("lesson/clicks", { save: { mapId: "club" } });
  await still();
  // The lesson lies in the panel behind its button.
  await page.keyboard.press("KeyJ");
  await page.getByText("Ders ve ölçüm").click();
  const dots = () => page.evaluate(() => [...document.querySelectorAll(".click-sheets circle")].map((c) => -Number(c.getAttribute("cy"))));
  check("the turret and two sheets are there", await page.locator("#turret-cut").count() === 1 && (await dots()).length === 2);
  const up = page.getByRole("button", { name: "1 tık yukarı" });
  await up.click();
  const one = await dots();
  check("one click", await until(async () => { const [a, b] = await dots(); return a > 0.68 && a < 0.78 && b > 1.4 && b < 1.52; }), one);
  check("it is said too", /1 tık yukarı: 50 m'de 0,7 cm, 100 m'de 1,5 cm/.test(await page.locator(".click-line").textContent()), await page.locator(".click-line").textContent());
  await page.keyboard.press("ArrowUp");
  check("the key of the rifle turns it as well", await until(async () => (await dots())[1] > 2.8), await dots());
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "1 tık aşağı" }).evaluate((n) => n.click());
  check("down goes down", await until(async () => (await dots())[0] < -0.6), await dots());
  if (process.env.SHOT) { await page.locator(".click-bench").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOT}/click.png` }); }
  await done();
});
