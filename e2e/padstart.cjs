// The first start, from an empty save to the first lesson, with a gamepad and nothing else.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, until, done } = await open("", { fresh: true, width: 1100, height: 760 });
  await page.evaluate(() => {
    const pad = { id: "Xbox Wireless Controller (STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__pad = pad;
    navigator.getGamepads = () => [pad];
  });
  const hold = (i, on) => page.evaluate(([i, on]) => Object.assign(window.__pad.buttons[i], { pressed: on, value: Number(on) }), [i, on]);
  /** Long enough for a slow machine to see it, and let go long enough for the next one. */
  const press = async (i, ms = 120) => {
    await hold(i, true);
    await page.waitForFunction(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
    await page.waitForTimeout(ms);
    await hold(i, false);
    await page.waitForFunction(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  };
  await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 300, timeout: 60000 });
  await page.evaluate(() => { window.__zb.render = () => {}; });
  const step = (n) => until(() => page.evaluate((n) => document.querySelector(".callout small")?.textContent.startsWith(String(n)) ?? false, n));
  const words = () => page.evaluate(() => document.querySelector(".callout")?.textContent ?? "");
  check("a new player starts at the range with the first pointer", await step(1));
  await page.evaluate(() => (window.__pad.axes[0] = 0.8));
  check("the stick swings the rifle", await step(2));
  await page.evaluate(() => (window.__pad.axes[0] = 0));
  check("the pointer names the button of the pad", await until(async () => (await words()).includes("Y / A")), await words());
  for (let i = 0; i < 2; i++) await press(0);
  check("zoomed", await step(3));
  check("the trigger has its name", (await words()).includes("RT"), await words());
  await press(7, 1200);
  check("a shot brings the turret pointer", await page.waitForFunction(() => document.querySelector(".callout small")?.textContent.startsWith("4"), null, { timeout: 30000, polling: 100 }).then(() => true, () => false), await words());
  await press(12);
  check("a click ends the tour", await until(() => page.evaluate(() => !document.querySelector(".callout") && JSON.parse(localStorage.getItem("zerobook.v2")).tutorialDone)));
  // What is asked after the first shot, and the way into the Academy, by the cross and A alone.
  const here = () => page.evaluate(() => ({ hash: location.hash, on: document.activeElement?.textContent?.trim().slice(0, 40) ?? "", open: document.querySelector("[role=dialog]:not([hidden])")?.textContent.slice(0, 80) ?? "" }));
  if (process.env.SAY) console.log(await here());
  /** Walks the open page until the wanted button is under the cross. */
  const to = async (want) => {
    for (let i = 0; i < 40; i++) {
      const at = await here();
      if (want.test(at.on)) return true;
      await press(i % 10 === 9 ? 15 : 13, 60);
    }
    return false;
  };
  const asks = () => page.evaluate(() => document.querySelector(".ask-bar p")?.textContent ?? "");
  check("the first question comes", await until(async () => /Daha önce/.test(await asks())), await asks());
  await press(9);
  check("a panel opens", await until(async () => Boolean((await here()).open)), await here());
  check("the question waits behind it", await page.evaluate(() => getComputedStyle(document.querySelector(".ask-bar")).visibility === "hidden"));
  await press(1);
  await until(async () => !(await here()).open);
  check("the question takes the cross", await until(async () => /Hayır/.test((await here()).on)), await here());
  await press(15);
  check("to the next answer", /Biraz/.test((await here()).on), await here());
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await press(0);
  check("A answers it", await until(() => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).growth.skill === "mid")));
  if (await asks()) await press(1);
  check("B skips", await until(async () => !(await asks())), await asks());
  await press(9);
  await until(async () => Boolean((await here()).open));
  check("the cross finds the way out of the pause", await to(/Ana sayfa/), await here());
  await press(0);
  check("the menu", await until(async () => !(await here()).hash.includes("sandbox")), await here());
  check("the cross finds the Academy", await to(/Eğitim|Akademi/), await here());
  await press(0);
  check("the Academy opens", await until(async () => (await here()).hash.includes("academy")), await here());
  check("the cross finds a lesson", await to(/^\d/), await here());
  await press(0);
  check("the lesson opens", await until(async () => (await here()).hash.includes("lesson")), await here());
  await done();
});
