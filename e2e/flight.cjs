// One shot from the trigger to the card: nothing is told before the bullet lands, a slowed bullet holds the trigger,
// a menu holds the bullet, and leaving the lane forgets it. Then the glass in narrow windows.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, until, done } = await open("sandbox", { save: { mapId: "club", language: "en" }, width: 1280, height: 800 });
  await still();
  const hold = (share) => page.evaluate((s) => window.__zbFly(s), share);
  const flying = () => page.evaluate(() => document.body.classList.contains("flying"));
  const spent = () => page.locator(".shell:not(.spent)").count();
  const told = () => page.evaluate(() => Boolean(document.querySelector("#hit-line")?.textContent) || !document.querySelector(".hit-card").hidden);
  const press = async () => {
    await page.keyboard.down("Space");
    await page.waitForTimeout(650);
    await page.keyboard.up("Space");
  };

  await hold(0.5);
  await press();
  check("the bullet is in the air", await until(flying));
  await page.waitForTimeout(400);
  check("nothing is told while it flies", !(await told()));
  const says = () => page.locator(".fire-btn").textContent();
  check("the button says so", await until(async () => /Flight/.test(await says())), await says());
  const left = await spent();
  await press();
  check("the trigger waits for a slowed bullet", (await spent()) === left);
  await page.keyboard.press("Escape");
  await hold(null);
  await page.waitForTimeout(1500);
  check("the pause menu holds the bullet", await flying());
  await page.keyboard.press("Escape");
  const from = Date.now();
  check("it lands", await until(async () => !(await flying())));
  if (!process.env.CI) check("the rest of the way takes about half a second", Date.now() - from < 1500, Date.now() - from);
  check("then the card opens", await until(() => page.locator(".hit-card").isVisible()));
  const flight = await page.locator(".hit-card dd").first().textContent();
  check("the card writes the true time", /^0\.1\d\d s$/.test(flight), flight);
  const fix = await page.locator(".hit-fix").textContent();
  // The rifle starts beside the target. From there the card speaks of the cross, on the target it speaks of one hole.
  check("one hole asks for no turning", /Do not turn yet|Turning the turrets will not mend/.test(fix), fix);
  // The card closes after a few seconds, which is less than a slow machine needs for a click.
  await page.evaluate(() => document.querySelector(".hit-pin").click());
  check("the card can be pinned", (await page.locator(".hit-pin").getAttribute("aria-pressed")) === "true");

  await hold(0.5);
  await press();
  await until(flying);
  await page.evaluate(() => (location.hash = "#/lesson/groups"));
  await hold(null);
  await still();
  await page.waitForTimeout(1500);
  check("a bullet does not follow into the next lesson", await until(async () => !(await flying())) && !(await told()), await page.evaluate(() => [location.hash, document.body.className, document.querySelector("#hit-line")?.textContent, document.querySelector(".hit-card").hidden]));

  await page.keyboard.press("F4");
  check("F4 opens the numbers", (await page.locator(".feel-panel input").count()) > 10);
  await page.keyboard.press("F4");

  await page.evaluate(() => (location.hash = "#/sandbox"));
  await still();
  for (const [w, h] of [[457, 820], [760, 820], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(300);
    const over = await page.evaluate(() => {
      const [w, h] = [innerWidth, innerHeight];
      const side = w > h ? h : Math.min(w, Math.max(w * 0.55, (h - 480) / 0.81));
      const r = side * 0.36;
      return [...document.querySelectorAll(".turret, .wind-card, .ammo-card, .fire-btn, .stage-bar, .side-slider")].filter((e) => {
        const b = e.getBoundingClientRect();
        if (!b.width) return false;
        const x = Math.max(b.left, Math.min(w / 2, b.right)) - w / 2;
        const y = Math.max(b.top, Math.min(h / 2, b.bottom)) - h / 2;
        return Math.hypot(x, y) < r - 2;
      }).map((e) => e.className);
    });
    check(`${w}x${h}: no panel lies over the picture`, !over.length, over);
    check(`${w}x${h}: nothing runs off the side`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await done();
});
