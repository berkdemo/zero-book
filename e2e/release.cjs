// The finished build as a host would serve it: clean profile, content policy, no line, a second release, and inside another page. Run `npm run build` first.
const { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require("node:fs");
const { createServer } = require("node:http");
const { spawn } = require("node:child_process");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");
const playwright = require("playwright");

const PORT = Number(process.env.DIST_PORT || 4184);
// A name of its own: the page keeps no worker on 127.0.0.1 or localhost.
const HOME = `http://zerobook.localhost:${PORT}/`;
const INSIDE = `http://zerobook.localhost:${PORT + 2}/`;
const SLOW = process.env.CI ? 4 : 1;
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

(async () => {
  let failed = 0;
  const check = (name, ok, seen = "") => {
    if (!ok) failed += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` · ${JSON.stringify(seen)}`}`);
  };
  // A copy that can be changed into a second release. The media is only linked.
  const site = mkdtempSync(join(tmpdir(), "zb-"));
  cpSync("dist", site, { recursive: true, filter: (f) => !f.includes("__cursor") });
  symlinkSync(resolve("dist/__cursor"), join(site, "__cursor"));
  for (const how of ["SIGTERM", "SIGINT"]) process.on(how, () => end(1));
  const servers = [spawn(process.execPath, ["scripts/serve-dist.mjs", site], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" })];
  const other = createServer((_, res) => res.setHeader("Content-Type", "text/html").end(`<title>host</title><iframe id="game" src="${INSIDE}#/sandbox" width="1100" height="700" allow="autoplay; fullscreen *; gamepad" allowfullscreen></iframe>`)).listen(PORT + 1, "127.0.0.1");
  const browser = await playwright.chromium.launch({ args: ARGS });
  const end = async (code) => {
    await browser.close().catch(() => {});
    for (const s of servers) s.kill();
    other.close();
    rmSync(site, { recursive: true, force: true });
    process.exit(code);
  };
  try {
    for (let i = 0; i < 50 && !(await fetch(`http://127.0.0.1:${PORT}/`).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 100));
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    page.setDefaultTimeout(60000 * SLOW);
    const wrong = [];
    page.on("pageerror", (e) => wrong.push(e.message));
    page.on("console", (m) => /Content Security Policy|Refused to/.test(m.text()) && wrong.push(m.text().slice(0, 200)));
    page.on("response", (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));
    const foreign = [];
    page.on("request", (r) => !/^(blob|data):/.test(r.url()) && !r.url().startsWith(HOME) && foreign.push(r.url()));
    const ready = () => page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500 });

    const first = await page.goto(HOME);
    check("the page may not be framed by strangers", /frame-ancestors 'self'/.test(first.headers()["content-security-policy"] ?? ""), first.headers());
    await ready();
    check("a clean profile reaches the range", (await page.evaluate(() => location.hash)) === "#/sandbox");
    const script = await page.evaluate(() => performance.getEntriesByType("resource").find((e) => /assets\/index.*js/.test(e.name))?.name);
    const sent = await (await fetch(script.replace("zerobook.localhost", "127.0.0.1"), { headers: { "accept-encoding": "br" } })).headers;
    check("code is packed and kept for good", sent.get("content-encoding") === "br" && /immutable/.test(sent.get("cache-control")), [...sent]);
    check("nothing is refused by the policy, nothing is missing", !wrong.length, wrong.slice(0, 5));
    check("nothing is asked from elsewhere", !foreign.length, foreign.slice(0, 5));
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    // The media of the first visit goes into the box behind the scenes.
    await page.waitForFunction(async () => {
      const name = (await caches.keys()).find((n) => n.startsWith("zerobook-range-"));
      return name && (await (await caches.open(name)).keys()).length >= performance.getEntriesByType("resource").filter((e) => /__cursor|\/range\//.test(e.name)).length * 0.95;
    }, null, { polling: 500 });

    await context.setOffline(true);
    wrong.length = 0;
    await page.reload({ waitUntil: "domcontentloaded" });
    await ready();
    check("the range opens with no line", await page.evaluate(() => Boolean(document.querySelector(".range-shell"))));
    await page.evaluate(() => Object.defineProperty(navigator, "onLine", { get: () => false }));
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    check("and says so", await page.locator(".offline-mark").count() === 1);
    await page.evaluate(() => (location.hash = "#/together"));
    check("the page for two says what is missing", await page.locator("main .note", { hasText: "İnternet yok" }).count() === 1);
    await context.setOffline(false);

    // A second release: other code under another name, and a worker that knows it.
    const old = script.split("/").pop();
    const next = old.replace(/index-.*\.js/, "index-SECOND1.js");
    writeFileSync(join(site, "assets", next), `${readFileSync(join(site, "assets", old), "utf8")}\nwindow.__second = true;`);
    rmSync(join(site, "assets", old));
    const html = readFileSync(join(site, "index.html"), "utf8");
    writeFileSync(join(site, "index.html"), html.replace(old, next));
    writeFileSync(join(site, "sw.js"), readFileSync(join(site, "sw.js"), "utf8").replaceAll(old, next).replace(/VERSION = "\w+"/, 'VERSION = "second"'));
    await page.reload({ waitUntil: "domcontentloaded" });
    check("the old page stays whole while the new one waits", await page.evaluate(() => !window.__second && Boolean(document.querySelector("#app").children.length)));
    await page.locator(".update-note button").first().click();
    await page.waitForFunction(() => window.__second, null, { polling: 300 });
    check("after a yes the new release runs", true);
    check("and the old box is gone", await page.waitForFunction(async () => (await caches.keys()).filter((n) => n.startsWith("zerobook-shell-")).join() === "zerobook-shell-second", null, { polling: 300 }).then(() => true));
    await context.close();

    // A player of the first release, 30 December 2026, comes back with what that release had saved.
    const back = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await back.addInitScript((save) => localStorage.getItem("zerobook.v2") ?? localStorage.setItem("zerobook.v2", save), readFileSync(join(__dirname, "save-first.json"), "utf8"));
    const again = await back.newPage();
    again.setDefaultTimeout(60000 * SLOW);
    const broke = [];
    again.on("pageerror", (e) => broke.push(e.message));
    await again.goto(`${HOME}#/sandbox`);
    await again.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500 });
    const kept = () => again.evaluate(() => {
      const s = JSON.parse(localStorage.getItem("zerobook.v2"));
      return { map: s.mapId, zero: s.zeroDistanceM, rounds: s.roundsFired, lessons: s.lessonsDone.length, dope: s.dope.length, language: s.language, left: s.leftHanded, ammo: s.loadout.ammoId, newer: Array.isArray(s.kits) && s.bodyMeters === "auto" };
    });
    const want = { map: "texas", zero: 100, rounds: 137, lessons: 2, dope: 1, language: "en", left: true, ammo: "sts-223-55", newer: true };
    await again.evaluate(() => (location.hash = "#/dope"));
    await again.locator(".dope-book").waitFor();
    check("the book still holds the old entry", /Saint/.test(await again.locator(".dope-book").innerText()));
    await again.reload();
    await again.locator(".dope-book").waitFor();
    // Any change writes the whole save in its new shape.
    await again.evaluate(() => (location.hash = "#/settings"));
    await again.evaluate(() => { for (let i = 0; i < 2; i++) document.querySelector("main [role=switch], main input[type=checkbox]").click(); });
    const have = await kept();
    check("a save of the first release opens with everything in it", JSON.stringify(have) === JSON.stringify(want), have);
    check("without an error", !broke.length, broke);
    await back.close();

    // Inside another page, as a game site shows it. That host sends no frame-ancestors line, so this server leaves it out.
    writeFileSync(join(site, "_headers"), "");
    const plain = spawn(process.execPath, ["scripts/serve-dist.mjs", site], { env: { ...process.env, PORT: String(PORT + 2) }, stdio: "ignore" });
    servers.push(plain);
    for (let i = 0; i < 50 && !(await fetch(`http://127.0.0.1:${PORT + 2}/`).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 100));
    const inside = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const outer = await inside.newPage();
    outer.setDefaultTimeout(60000 * SLOW);
    await outer.goto(`http://127.0.0.1:${PORT + 1}/`);
    const game = outer.frames().find((f) => f.url().startsWith(INSIDE)) ?? (await outer.waitForEvent("framenavigated"));
    await game.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500 });
    check("the game runs inside another page", true);
    await game.locator("canvas").first().click({ position: { x: 500, y: 300 }, force: true }).catch(() => {});
    const can = await game.evaluate(async () => {
      const audio = new AudioContext();
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await Promise.race([audio.resume(), wait(2000)]);
      const lock = await document.querySelector("#app").requestPointerLock?.()?.then?.(() => true, (e) => e.name) ?? "no promise";
      await wait(300);
      const locked = Boolean(document.pointerLockElement);
      document.exitPointerLock();
      const full = await document.documentElement.requestFullscreen().then(() => true, (e) => e.name);
      return { audio: audio.state, lock, locked, full, kept: Boolean(localStorage.getItem("zerobook.v2")) };
    });
    check("sound, mouse, full screen and the save work there", can.audio === "running" && (can.locked || can.lock === true) && can.full === true && can.kept, can);
  } catch (err) {
    check(err.message.split("\n")[0], false);
  }
  await end(failed ? 1 : 0);
})();
