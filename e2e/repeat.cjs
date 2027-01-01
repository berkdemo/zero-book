// The same seed and the same clock give the same shot, to the last digit: in two browsers that know nothing of each other.
const { open, run } = require("./lib.cjs");
const SEED = 20270101;
const AT = new Date("2027-01-01T12:00:00Z");
run(async () => {
  const fire = async () => {
    const { page, check, close, done } = await open("academy", { save: { mapId: "club", distanceM: 100 }, width: 480, height: 320, at: AT });
    await page.waitForTimeout(500);
    await page.evaluate(() => (location.hash = "#/sandbox"));
    await page.waitForFunction(() => window.__zb?.progress?.().ready && !document.body.classList.contains("loading"), null, { timeout: 60_000, polling: 250 });
    // Loading takes as long as it takes. From here on only the script moves the clock.
    await page.clock.pauseAt(new Date(AT.getTime() + 3600_000));
    await page.evaluate((seed) => {
      // Nothing has to be drawn for a shot, and the range is there already.
      const quiet = (w) => Object.assign(w, { render: () => {}, progress: () => ({ share: 1, ready: true, step: "graphics", failed: [] }) });
      let world = quiet(window.__zb);
      Object.defineProperty(window, "__zb", { configurable: true, get: () => world, set: (w) => { world = quiet(w); } });
      window.__reseed(seed);
    }, SEED);
    // Leaving and coming back gives a fresh shooter and a fresh aim: nothing is left of the time the page took to load.
    await page.evaluate(() => (location.hash = "#/academy"));
    await page.clock.runFor(100);
    await page.evaluate(() => (location.hash = "#/sandbox"));
    await page.clock.runFor(600);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true })));
    await page.clock.runFor(900);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keyup", { key: " ", code: "Space", bubbles: true })));
    await page.clock.runFor(1200);
    const shot = await page.evaluate(() => { try { const s = JSON.parse(window.__zbShot()); return { seed: s.seed, aim: s.aimM, hit: s.hit }; } catch { return null; } });
    return { shot, check, close, done };
  };
  const one = await fire();
  await one.close();
  const two = await fire();
  two.check("a shot was fired", Boolean(one.shot && two.shot), [one.shot, two.shot]);
  two.check("both browsers put it in the same hole", JSON.stringify(one.shot) === JSON.stringify(two.shot), [one.shot, two.shot]);
  await two.done();
});
