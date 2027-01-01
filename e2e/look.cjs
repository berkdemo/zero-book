// A miss as a player sees it: the bullet's way, the mark where it ended, the large picture by key
// while the game holds the mouse, and the card that stays when Esc gives the mouse back.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, until, done } = await open("sandbox", { width: 1100, height: 700, save: { mapId: "club", distanceM: 50, quality: "low", language: "tr" } });
  // The glass is painted over the world and goes on without it. Drawing both for minutes starves a shared runner until it gives up.
  await still();
  // And ten pictures a second of the glass are enough to see it work. Sixty kept every core busy, and the runner was shut down twice.
  await page.evaluate(() => {
    const next = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (work) => setTimeout(() => next(work), 90);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  });
  // What the game has heard, not what the browser already knows: the news of a lock comes with the next picture.
  const locked = () => page.evaluate(() => document.body.classList.contains("aiming"));
  const shown = (what) => page.evaluate((w) => { const e = document.querySelector(w); return Boolean(e) && !e.hidden; }, what);
  /** Pixels of the red line of the bullet on the glass. */
  const red = () => page.evaluate(() => {
    // The world's camera turns with its picture.
    window.__zb.draw();
    const c = document.querySelector("#reticle");
    if (!c) return -1;
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 90 && d[i + 2] < 80 && d[i + 3] > 200) n += 1;
    return n;
  });
  await page.mouse.click(550, 350);
  check("the game takes the mouse", await until(locked));
  // Down and right, as a hand that slipped.
  // Some browsers without a screen report each place of a held mouse as a leap there and back, so the hand is played here, with one such leap in it.
  await page.evaluate(() => {
    for (const [x, y] of [[50, 90], [-700, -620], [50, 90], [50, 90]]) {
      const e = new MouseEvent("mousemove", { bubbles: true });
      Object.defineProperties(e, { movementX: { value: x }, movementY: { value: y } });
      document.querySelector("#app").dispatchEvent(e);
    }
    return new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)));
  });
  const aim = await page.evaluate(() => [window.__zb.aimYaw, window.__zb.aimPitch]);
  check("the aim follows the hand", aim[0] > 0 && aim[1] < 0, aim);
  await page.evaluate(() => window.__zbFly(0));
  await page.keyboard.down("Space");
  await page.waitForTimeout(700);
  await page.keyboard.up("Space");
  check("the bullet is in the air", await until(() => page.evaluate(() => document.body.classList.contains("flying"))));
  await page.evaluate(() => window.__zbFly(0.3));
  check("its way is drawn", await until(async () => (await red()) > 300), await red());
  await page.evaluate(() => window.__zbFly(null));
  check("the card comes", await until(() => shown(".hit-card")));
  check("a low bullet meets the ground", await page.locator(".hit-card .hit-short").count() === 1, await page.locator(".hit-card").innerText());
  check("a cross off the target gets no clicks", !/\d+ tık/.test(await page.locator(".hit-card").innerText()), await page.locator(".hit-card").innerText());
  check("and the game still has the mouse", await locked());
  await page.keyboard.press("i");
  check("a key enlarges the picture and frees the mouse", await until(async () => (await shown(".shot-look")) && !(await locked())));
  check("every shot has its ring and clock", /^1 · (ıska|\d+ halka) · saat \d+$/.test(await page.locator(".shot-look-list .btn").first().innerText()));
  check("without the pause", !(await shown(".sheet")));
  await page.keyboard.press("Escape");
  check("Esc closes only the picture", await until(async () => !(await shown(".shot-look")) && !(await shown(".sheet"))));
  // The game asks for it by itself. A click on top would ask twice, and the second answer comes late.
  if (!(await until(locked))) await page.mouse.click(550, 350);
  check("the mouse goes back to the rifle", await until(locked));
  await page.keyboard.press("l");
  await until(() => shown(".hit-card"));
  await page.evaluate(() => document.exitPointerLock());
  check("Esc after a shot keeps the card", await until(async () => !(await locked()) && (await shown(".hit-card")) && !(await shown(".sheet"))));
  await page.waitForTimeout(7000);
  check("the card waits for the free mouse", await shown(".hit-card"), [await locked(), await page.evaluate(() => document.querySelector(".hit-pin")?.getAttribute("aria-pressed"))]);
  await page.locator(".hit-big").click();
  check("a click enlarges it too", await until(() => shown(".shot-look")));
  await page.locator(".shot-look-row .btn").last().click();
  await page.keyboard.press("Escape");
  check("the next Esc pauses", await until(() => shown(".sheet")));
  await page.keyboard.press("Escape");
  await until(async () => !(await shown(".sheet")));
  // In a low window the picture once had less room than its margins, and the game froze.
  await page.setViewportSize({ width: 700, height: 330 });
  await page.evaluate(() => document.querySelector(".hit-big").click());
  await page.evaluate(() => document.querySelector(".shot-look-row .btn").click());
  check("a low window does not freeze the picture", await page.evaluate(() => document.querySelector(".shot-look canvas").clientHeight) >= 100);
  await done();
  // Two minutes are usual. One that stands still ends soon enough for the second try.
}, 6);
