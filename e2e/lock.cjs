// With the mouse caught, Esc has to free it and open the pause panel in one press.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, done } = await open("sandbox");
  await still();
  // The browser frees the mouse by itself on Esc and does not pass the key on.
  await page.evaluate(() => document.querySelector("#app").requestPointerLock());
  await page.waitForFunction(() => document.body.classList.contains("aiming"));
  await page.evaluate(() => document.exitPointerLock());
  await page.waitForTimeout(300);
  check("Esc while aiming opens the pause panel", await page.evaluate(() => !document.body.classList.contains("aiming") && /Devam|Duraklat/.test(document.body.innerText)));
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  check("a second Esc goes on", await page.evaluate(() => !document.querySelector(".sheet-close")));
  await done();
});
