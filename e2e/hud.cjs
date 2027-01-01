// The range buttons and keys do what their labels say.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, until, done } = await open("sandbox");
  await still();
  const text = (sel) => page.locator(sel).first().innerText();
  check("magazine starts full", (await text(".ammo-card")).includes("5 / 5"), await text(".ammo-card"));
  await shoot();
  check("a shot takes a round", await until(async () => (await text(".ammo-card")).includes("4 / 5")), await text(".ammo-card"));
  await page.keyboard.press("KeyR");
  await page.waitForFunction(() => document.querySelector(".ammo-card").innerText.includes("5 / 5"));
  check("R fills the magazine", true);
  for (const [key, name] of [["KeyK", "dope"], ["KeyB", "computer"], ["KeyO", "setup"], ["KeyU", "help"]]) {
    await page.keyboard.press(key);
    check(`${key} opens ${name}`, await page.locator(`.sheet-${name}`).count() === 1);
  }
  await page.keyboard.press("Escape");
  check("Esc closes the panel", await page.locator(".sheet").count() === 0);
  await page.keyboard.press("KeyF");
  check("F ranges the target", /ölçüm \d+ m ± \d/.test(await text(".dist-measured")), await text(".dist-measured"));
  const drums = () => page.locator(".drum .readout").allInnerTexts();
  await page.locator('[data-act="computer"]').click();
  await page.locator(".sheet input[type=number]:not([name=trueClicks])").fill("300");
  const plan = await text(".solve-main");
  await page.locator(".sheet-body > button").click();
  const dialled = (await drums())[0];
  check("computer dials the turret", /AŞAĞI|YUKARI/.test(plan) && /^\+\d+ tık/.test(dialled), { plan, dialled });
  await page.locator(".wind-open").click();
  await page.locator(".sheet-air .switch-row, .sheet-air [role=switch]").first().click();
  check("spin drift is saved", await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).spinDrift) === true);
  await done();
});
