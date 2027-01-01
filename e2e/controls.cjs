// Every control is big enough to hit: 36 px with a mouse, 44 under a finger. Every drawn control shows the keyboard's place. Tips come after 400 ms and beside the control.
const { open, run } = require("./lib.cjs");
const PAGES = ["", "academy", "stages", "together", "progress", "maps", "rifle", "safe", "dope", "pistol", "paper", "settings", "sandbox"];
run(async () => {
  const touch = process.argv[2] === "touch";
  const { page, check, still, done } = await open("settings", touch ? { touch: true, width: 1024, height: 768 } : { width: 1280, height: 720 });
  const least = touch ? 44 : 36;
  for (const name of PAGES) {
    await page.evaluate((h) => (location.hash = `#/${h}`), name);
    await page.waitForTimeout(300);
    if (name === "sandbox") await still();
    const small = await page.evaluate((least) => [...document.querySelectorAll("#app button, #app select, #app summary, #app input:not([type=range], [type=checkbox], [type=radio])")]
      .filter((b) => b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !b.closest("p, td, li") && !b.matches(".term"))
      .map((b) => [b, b.getBoundingClientRect()]).filter(([, r]) => r.width && (r.height < least - 0.5 || r.width < least - 0.5))
      .map(([b, r]) => `${b.tagName.toLowerCase()}.${b.className} ${b.textContent.trim().slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`), least);
    check(`${name || "home"}: nothing under ${least} px`, !small.length, small.slice(0, 8));
  }
  if (!touch) {
    const box = await page.locator(".wind-fold").count() ? page.locator(".wind-fold") : page.locator(".round-btn").first();
    await box.hover();
    await page.waitForTimeout(150);
    check("no tip at once", await page.locator(".tip").count() === 0);
    await page.waitForTimeout(500);
    check("a tip after 400 ms, beside the control", await page.evaluate(() => {
      const t = document.querySelector(".tip")?.getBoundingClientRect();
      const b = document.querySelector("[data-tip]:hover")?.getBoundingClientRect();
      return Boolean(t && b && (t.bottom <= b.top || t.top >= b.bottom));
    }));
    await page.keyboard.press("Escape");
  }
  await done();
});
