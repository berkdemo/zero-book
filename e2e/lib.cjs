// Browser checks. Start the dev server first (npm run dev), then: node e2e/<name>.cjs
// Needs Playwright with Chromium on the machine; it is not a project dependency.
const { chromium } = require("playwright");

const SAVE = {
  version: 2, profile: {}, language: "tr", units: "metric", mapId: "texas", zeroDistanceM: 100,
  position: "bench", bipod: true, rearBag: true, sensitivity: 1, lessonsDone: [], dope: [], groupSize: 5, quality: "low",
  laneTargets: {}, tutorialDone: true, skill: "mid",
};

/** The shared runner has no graphics card and few cores. Waits are stretched there; what is checked stays the same. */
const SLOW = process.env.CI ? 4 : 1;

/** Opens the app and hands back the page and a check function. Any page error fails the run. */
async function open(path, { save = {}, width = 1280, height = 800, touch = false, fresh = false, url = `http://127.0.0.1:${process.env.PORT || 4173}/` } = {}) {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, acceptDownloads: true });
  const page = await context.newPage();
  page.setDefaultTimeout(30000 * SLOW);
  if (SLOW > 1) for (const [name, at] of [["waitForFunction", 2], ["waitForEvent", 1], ["click", 1]]) {
    const plain = page[name].bind(page);
    page[name] = (...args) => {
      if (args[at]?.timeout) args[at] = { ...args[at], timeout: args[at].timeout * SLOW };
      return plain(...args);
    };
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
  const shoot = async (settle = 900) => {
    await page.keyboard.down("Space");
    await page.waitForTimeout(650);
    await page.keyboard.up("Space");
    await page.waitForTimeout(settle);
  };
  const done = async () => {
    await browser.close();
    process.exit(failed ? 1 : 0);
  };
  return { page, check, still, shoot, done, close: () => browser.close() };
}

const run = (main) => main().catch((e) => {
  console.log(`FAIL ${e.message.split("\n")[0]}`);
  process.exit(1);
});

module.exports = { open, run };
