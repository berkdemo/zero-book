// Browser checks. Start the dev server first (npm run dev), then: node e2e/<name>.cjs
// Needs Playwright with Chromium on the machine; it is not a project dependency.
const playwright = require("playwright");

const SAVE = {
  version: 2, profile: {}, language: "tr", units: "metric", mapId: "texas", zeroDistanceM: 100,
  position: "bench", bipod: true, rearBag: true, sensitivity: 1, lessonsDone: [], dope: [], groupSize: 5, quality: "low",
  laneTargets: {}, tutorialDone: true, skill: "mid",
};

/** The shared runner has no graphics card and few cores. Waits are stretched there; what is checked stays the same. */
const SLOW = process.env.CI ? 4 : 1;

/** Opens the app and hands back the page and a check function. Any page error fails the run. */
async function open(path, { save = {}, width = 1280, height = 800, touch = false, fresh = false, at = null, url = `http://127.0.0.1:${process.env.PORT || 4173}/` } = {}) {
  // BROWSER=firefox or webkit tries another engine; those take no Chromium switches.
  const engine = process.env.BROWSER || "chromium";
  const browser = await playwright[engine].launch(engine === "firefox" ? { headless: !process.env.DISPLAY, firefoxUserPrefs: { "webgl.force-enabled": true, "webgl.disabled": false } } : engine === "webkit" ? {} : { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, acceptDownloads: true });
  const page = await context.newPage();
  last = page;
  page.setDefaultTimeout(30000 * SLOW);
  if (SLOW > 1) for (const [name, at] of [["waitForFunction", 2], ["waitForEvent", 1], ["click", 1]]) {
    const plain = page[name].bind(page);
    page[name] = (...args) => {
      if (args[at]?.timeout) args[at] = { ...args[at], timeout: args[at].timeout * SLOW };
      return plain(...args);
    };
  }
  // A browser may drop its answer to a key that gives the mouse back, and then the press itself would wait for ever. The checks after it tell whether the key worked.
  for (const name of ["press", "down", "up"]) {
    const plain = page.keyboard[name].bind(page.keyboard);
    page.keyboard[name] = (...args) => answered(plain(...args), 10000 * SLOW).then((ok) => ok || console.log(`no answer to the key ${args[0]} (${name})`));
  }
  const again = page.reload.bind(page);
  page.reload = (o) => again({ waitUntil: "domcontentloaded", ...o });
  let failed = 0;
  const check = (name, ok, seen = "") => {
    if (!ok) failed += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` · ${JSON.stringify(seen)}`}`);
  };
  page.on("pageerror", (e) => check(`page error: ${e.message}`, false, e.stack?.split("\n")[1]));
  page.on("response", (r) => r.status() >= 400 && check(`request ${r.status()}`, false, r.url()));
  if (!fresh) await page.addInitScript((s) => localStorage.getItem("zerobook.v2") || localStorage.setItem("zerobook.v2", JSON.stringify(s)), { ...SAVE, ...save });
  // `at` gives the page a clock of its own and dice that can be set: nothing then depends on the machine or the hour.
  if (at) {
    await page.clock.install({ time: at });
    await page.addInitScript(() => {
      let a = 1;
      Math.random = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      window.__reseed = (n) => (a = n);
    });
  }
  await page.goto(`${url}#/${path}`);
  /** Software rendering is slow. Stop drawing once the range is ready; `draw()` paints one frame. */
  const still = async () => {
    await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500 });
    await page.evaluate(() => {
      const w = window.__zb;
      if (w.draw) return;
      w.draw = w.render.bind(w);
      w.render = () => {};
    });
  };
  /** A press while the range still loads or a bullet still flies is no shot. */
  const free = () => page.waitForFunction(() => (window.__zb?.progress().ready ?? true) && !document.body.classList.contains("flying"), null, { timeout: 60000, polling: 100 });
  const shoot = async (settle = 900) => {
    await free();
    await page.keyboard.down("Space");
    await page.waitForTimeout(650);
    await page.keyboard.up("Space");
    await page.waitForTimeout(settle);
    // The result belongs to the landing, and a slowed bullet takes a second to get there.
    await page.waitForFunction(() => !document.body.classList.contains("flying"), null, { timeout: 30000 });
    if (settle >= 400) await page.waitForTimeout(350);
  };
  /** Asks again until the answer is yes, for up to five seconds. A busy runner is late, not wrong. */
  const until = async (ask) => {
    for (let i = 0; i < 25 * SLOW; i++) {
      if (await ask()) return true;
      await page.waitForTimeout(200);
    }
    return false;
  };
  const done = async () => {
    if (failed) await picture();
    await browser.close();
    process.exit(failed ? 1 : 0);
  };
  return { page, check, still, free, shoot, until, done, close: () => browser.close() };
}

let last = null;
/** What the page looked like when a check failed. Kept by the shared runner for two weeks. */
const picture = async () => {
  if (!process.env.FAIL_DIR || !last || last.isClosed()) return;
  const name = require("node:path").basename(process.argv[1], ".cjs");
  await last.screenshot({ path: `${process.env.FAIL_DIR}/${name}-${Date.now()}.png`, timeout: 20000 }).catch(() => {});
};

/** True when the promise settles in time. */
const answered = (work, ms) => {
  let timer;
  return Promise.race([work.then(() => true), new Promise((r) => (timer = setTimeout(() => r(false), ms)))]).finally(() => clearTimeout(timer));
};

/** A script that stands still says so and ends, so that the second try still has time. */
const watchdog = (minutes) => setTimeout(async () => {
  const alive = last && (await answered(last.evaluate(() => 1).catch(() => 0), 15000));
  console.log(`FAIL still running after ${minutes} minutes; the page ${alive ? "answers" : "does not answer"}`);
  if (alive) await picture();
  process.exit(1);
}, minutes * 60000).unref();

const run = (main, minutes = 11) => (watchdog(minutes), main()).catch(async (e) => {
  console.log(`FAIL ${e.message.split("\n")[0]}`);
  await picture();
  process.exit(1);
});

/** The last shot tells how far off the paper the rifle points. Swings it by that much, the way a mouse does. */
const swing = async (page, distanceM = 100) => {
  const off = JSON.parse(await page.evaluate(() => window.__zbShot())).aimM;
  await page.evaluate(async ([x, y, m]) => {
    const app = document.querySelector("#app");
    const w = window.__zb;
    const goal = [w.aimYaw - x / m, w.aimPitch - y / m];
    Object.defineProperty(document, "pointerLockElement", { configurable: true, get: () => app });
    for (let i = 0; i < 60; i++) {
      const [dx, dy] = [goal[0] - w.aimYaw, goal[1] - w.aimPitch];
      if (Math.hypot(dx, dy) < 0.0004) break;
      const e = new MouseEvent("mousemove", { bubbles: true });
      const step = (v) => Math.sign(v) * Math.min(12, Math.abs(v) * 6000);
      Object.defineProperties(e, { movementX: { value: step(dx) }, movementY: { value: -step(dy) } });
      app.dispatchEvent(e);
      await new Promise((r) => setTimeout(r, 60));
    }
    delete document.pointerLockElement;
  }, [off.xM, off.yM, distanceM]);
};

module.exports = { open, run, swing };
