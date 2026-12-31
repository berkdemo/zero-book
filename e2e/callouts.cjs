// The first visit: each pointer sits by its control, clear of the target, and goes once the player has done it.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { tutorialDone: false, mapId: "club" } });
  await still();
  const seen = async (n) => {
    await page.waitForFunction((k) => document.querySelector(".callout small")?.textContent.startsWith(String(k)), n, { timeout: 8000 });
    await page.waitForTimeout(150);
    if (process.env.OUT) {
      await page.evaluate(() => window.__zb.draw());
      await page.screenshot({ path: `${process.env.OUT}/call-${n}.png` });
    }
    return page.evaluate(() => {
      const b = document.querySelector(".callout").getBoundingClientRect();
      const c = document.querySelector("#world").getBoundingClientRect();
      const [x, y] = [c.left + c.width / 2, c.top + c.height / 2];
      const gap = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
      return { gap, inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight };
    });
  };
  const good = (r) => r.inside && r.gap > 110;
  let r = await seen(1);
  check("the first pointer keeps off the target", good(r), r);
  const box = await page.locator("#world").boundingBox();
  await page.mouse.move(box.x + 500, box.y + 400);
  await page.mouse.down();
  await page.mouse.move(box.x + 700, box.y + 430, { steps: 6 });
  await page.mouse.up();
  r = await seen(2);
  check("moving the rifle brings the zoom pointer", good(r), r);
  await page.mouse.wheel(0, 600);
  r = await seen(3);
  check("zooming brings the trigger pointer", good(r), r);
  await shoot(600);
  r = await seen(4);
  check("a shot brings the turret pointer", good(r), r);
  await page.keyboard.press("Enter");
  check("skipping ends it for good", (await page.locator(".callout").count()) === 0 && (await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).tutorialDone)));
  for (const id of ["mount", "bore", "groups", "clicks", "wind", "mirage"]) {
    await page.evaluate((v) => (location.hash = `#/lesson/${v}`), id);
    await page.waitForFunction((v) => location.hash.endsWith(v) && (document.querySelector("canvas.sketch")?.width ?? 0) > 0, id);
    if (process.env.OUT) {
      await page.waitForTimeout(500);
      require("fs").writeFileSync(`${process.env.OUT}/sketch-${id}.png`, Buffer.from((await page.evaluate(() => document.querySelector("canvas.sketch").toDataURL())).split(",")[1], "base64"));
    }
  }
  check("the lessons have their notepad pictures", true);
  await done();
});
