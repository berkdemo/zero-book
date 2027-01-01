// Nothing may lie over the glass, over another panel or outside the window. Prints one line per size.
const { open, run } = require("./lib.cjs");
const SIZES = process.argv[2] ? [process.argv[2].split("x").map(Number)] : [[1280, 800], [1920, 1080], [960, 600], [390, 844], [844, 390], [1024, 768], [1180, 820], [820, 1180]];
run(async () => {
  const { page, check, still, shoot, until, done } = await open("sandbox", { width: SIZES[0][0], height: SIZES[0][1], save: { lastRange: null, access: { scale: Number(process.env.SCALE || 1) } } });
  await still();
  const read = () => page.evaluate(() => {
    const [w, h] = [innerWidth, innerHeight];
    // The same rule as glassSide(): a tablet on its side gets a smaller glass.
    const r = (w > h && w / h <= 1.5 ? Math.min(h, Math.max(h * 0.6, w * 1.24 - 665)) : Math.min(w, h)) * 0.36;
    const parts = [".wind-card", ".turret", ".ammo-card", ".fire-row", ".compass", ".zoom", ".parallax", ".stage-bar", ".menu-btn", ".hit-card", ".coach", ".spotter"];
    const boxes = parts.flatMap((sel) => {
      const node = document.querySelector(sel);
      if (!node || !node.checkVisibility({ visibilityProperty: true })) return [];
      const b = node.getBoundingClientRect();
      return b.width ? [{ sel, l: b.left, t: b.top, r: b.right, b: b.bottom }] : [];
    });
    const bad = [];
    for (const a of boxes) {
      const dx = Math.max(a.l - w / 2, 0, w / 2 - a.r);
      const dy = Math.max(a.t - h / 2, 0, h / 2 - a.b);
      if (Math.hypot(dx, dy) < r) bad.push(`${a.sel} covers the glass`);
      if (a.l < -1 || a.t < -1 || a.r > w + 1 || a.b > h + 1) bad.push(`${a.sel} leaves the window ${[a.l, a.t, a.r, a.b].map(Math.round)}`);
      for (const c of boxes) {
        if (a.sel >= c.sel) continue;
        if (a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1) bad.push(`${a.sel} and ${c.sel} overlap`);
      }
    }
    const small = [...document.querySelectorAll(".range-shell button")].filter((b) => b.checkVisibility() && b.getBoundingClientRect().height < 32).length;
    return { bad, card: boxes.some((b) => b.sel === ".hit-card"), small, n: boxes.length };
  });
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    const calm = await read();
    check(`${width}x${height} clear at rest (${calm.n} parts)`, !calm.bad.length, calm.bad);
    if (process.env.SHOT) {
      await page.evaluate(() => window.__zb.draw());
      await page.screenshot({ path: `${process.env.SHOT}/${width}x${height}.png` });
    }
    // The magazine holds five, and there are more sizes than that.
    if (!(await page.locator(".shell:not(.spent)").count())) {
      await page.keyboard.press("r");
      await until(async () => (await page.locator(".shell:not(.spent)").count()) > 0);
    }
    await shoot();
    // The card closes by itself after a few seconds. A slow machine has to hold on to it.
    await until(() => page.evaluate(() => { const pin = document.querySelector(".hit-pin"); if (!pin?.offsetParent) return false; if (pin.getAttribute("aria-pressed") !== "true") pin.click(); return true; }));
    const after = await read();
    check(`${width}x${height} clear with the hit card`, !after.bad.length && after.card, after);
    await page.locator(".hit-close").click().catch(() => {});
  }
  await done();
});
