// Pause, key binding, switches and the speed panel.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, done } = await open("sandbox");
  await still();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")));
  await page.keyboard.press("Escape");
  check("Esc pauses", await page.locator(".sheet-pause").count() === 1);
  await page.keyboard.press("F3");
  await page.waitForFunction(() => /draw calls/.test(document.querySelector(".debug-panel").textContent));
  check("F3 shows the graphics card", /WebGL2 · \w+/.test(await page.locator(".debug-panel").innerText()));
  await page.keyboard.press("F3");
  await page.locator(".sheet-pause button", { hasText: "Ayarlar" }).click();
  const row = page.locator(".key-row", { hasText: "Şarjör" }).locator("button");
  await row.click();
  await page.keyboard.press("KeyT");
  check("a key can be changed", (await saved()).keys.reload === "KeyT" && (await row.innerText()) === "T", (await saved()).keys);
  await page.locator("label", { hasText: "En çok kare" }).locator("select").selectOption("60");
  check("frame limit is kept", (await saved()).fpsCap === 60);
  await page.reload();
  check("settings survive a restart", (await page.locator("label", { hasText: "En çok kare" }).locator("select").inputValue()) === "60");
  check("no app section in the browser", await page.getByText("Kayıt klasörünü aç").count() === 0);
  await done();
});
