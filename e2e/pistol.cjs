// The pistol range: a clean press, a slapped one, a timed drill, irons and a dot.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, done } = await open("pistol");
  const say = () => page.locator(".pistol-say").textContent();
  const view = page.locator(".pistol-view");
  const aim = async (dx = 0) => {
    await page.evaluate(() => scrollTo(0, document.querySelector(".pistol-view").getBoundingClientRect().top + scrollY - 60));
    const b = await view.boundingBox();
    await page.mouse.move(b.x + b.width * (0.5 + dx), b.y + b.height * 0.42);
  };
  const press = async (ms) => {
    await page.mouse.down();
    await page.waitForTimeout(ms);
    await page.mouse.up();
  };
  await aim();
  await press(900);
  check("a held trigger breaks a shot", /puan|Iska/.test(await say()), await say());
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/pistol1.png` });
  const count = async () => Number((await page.locator(".pistol-count").textContent()).split("/")[0]);
  const left = await count();
  await press(40);
  check("a tap fires too, once", (await count()) === left - 1);
  await page.getByLabel("Nişangâh").selectOption("acro");
  await page.getByText("Kur", { exact: true }).nth(2).click();
  await page.getByText("Başla").click();
  await aim();
  await page.waitForFunction(() => document.querySelector(".pistol-say").textContent === "", null, { timeout: 8000 });
  await page.waitForTimeout(1200);
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/pistol2.png` });
  for (let i = 0; i < 6; i++) await press(620);
  await page.waitForFunction(() => /hedef süre/.test(document.querySelector(".pistol-say").textContent), null, { timeout: 8000 });
  check("the drill gives time, points and hits", /\d s \(hedef süre 3,0\).*\/6 isabet/.test(await say()), await say());
  check("the best result is kept", await page.evaluate(() => Boolean(JSON.parse(localStorage.getItem("zerobook.v2")).pistol.best.bill)));
  await page.getByLabel("Model").selectOption("fort-17");
  check("a missing figure is called missing", (await page.locator("main").innerText()).includes("yayımlanmış değer bulunamadı"));
  await done();
});
