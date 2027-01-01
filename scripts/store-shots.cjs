// Pictures for store pages and the landing page, taken in the running game. Start the dev server, then: node scripts/store-shots.cjs [name ...]
// Writes store/. Take the final set on a computer with a real graphics card: GPU=1 uses it, without it the pictures are drawn in software.
const { execFileSync } = require("node:child_process");
const { existsSync, mkdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");
const playwright = require("playwright");
const { swing } = require("../e2e/lib.cjs");

const OUT = "store";
const URL = `http://127.0.0.1:${process.env.PORT || 4173}/`;
const SAVE = { version: 2, profile: {}, language: "en", units: "metric", mapId: "club", zeroDistanceM: 100, position: "bench", bipod: true, rearBag: true, sensitivity: 1, dope: [], groupSize: 5, laneTargets: {}, tutorialDone: true, quality: "high", skill: "mid", lessonsDone: ["mount", "bore"], roundsFired: 120, captions: false, lastPlace: "/sandbox" };
/** The whole picture instead of the glass. */
const wide = (page) => page.keyboard.press("KeyC");
const trigger = async (page) => {
  await page.keyboard.down("Space");
  await page.waitForTimeout(700);
  await page.keyboard.up("Space");
};
const fire = async (page, distanceM = 100) => {
  // The first shot finds the paper, the second one is the picture.
  await trigger(page);
  await page.waitForTimeout(1500);
  await swing(page, distanceM);
  await page.keyboard.press("KeyN");
  await page.waitForTimeout(400);
  await trigger(page);
  await page.waitForFunction(() => document.querySelector(".hit-card")?.checkVisibility(), null, { timeout: 90000 });
};
const SHOTS = [
  ["title", "", { mapId: "club" }],
  ["scope", "sandbox", { mapId: "club" }],
  ["feedback", "sandbox", { mapId: "club" }, fire],
  // Free aim at three distances, to hold later pictures against: node scripts/store-shots.cjs aim-50 aim-100 aim-300
  ...[50, 100, 300].map((m) => [`aim-${m}`, "sandbox", { mapId: "club" }, async (page) => {
    await page.selectOption(".dist-pick select", String(m));
    await page.waitForTimeout(800);
    await fire(page, m);
  }]),
  ["gear", "rifle", {}],
  ["map-texas", "sandbox", { mapId: "texas", timeOfDay: "evening" }, wide],
  ["map-valley", "sandbox", { mapId: "valley", timeOfDay: "morning" }, wide],
  ["map-snow", "sandbox", { mapId: "snow" }, wide],
];
/** Sizes of the Steam templates, read on 1 January 2027: https://partner.steamgames.com/doc/store/assets/standard and /libraryassets */
const CAPSULES = [["header", 920, 430], ["small", 462, 174], ["main", 1232, 706], ["vertical", 748, 896], ["library", 600, 900], ["hero", 3840, 1240], ["logo", 1280, 720], ["icon", 512, 512], ["itch-cover", 630, 500]];

const wordmark = (size) => `<span style="font:600 ${size}px/1 BC;letter-spacing:-.01em;color:#f4f1ea;white-space:nowrap">Zer<svg viewBox="0 0 40 48" style="height:.82em;vertical-align:-.1em"><ellipse cx="20" cy="24" rx="14.5" ry="20" fill="none" stroke="currentColor" stroke-width="7"/><path d="M20 11v9M20 28v9M8 24h8M24 24h8" stroke="#d9a441" stroke-width="2.4"/></svg> Book</span>`;

(async () => {
  mkdirSync(OUT, { recursive: true });
  const names = process.argv.slice(2);
  const browser = await playwright.chromium.launch({ args: process.env.GPU ? ["--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  for (const [name, path, save, act] of SHOTS) {
    if (names.length && !names.includes(name)) continue;
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await context.addInitScript((s) => localStorage.setItem("zerobook.v2", JSON.stringify(s)), { ...SAVE, ...save });
    const page = await context.newPage();
    page.setDefaultTimeout(180000);
    await page.goto(`${URL}#/${path}`);
    if (name !== "gear") await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500 });
    // Software drawing takes seconds for one picture. The loop rests, and only the picture that is kept gets drawn.
    if (name !== "gear") await page.evaluate(() => {
      const w = window.__zb;
      w.draw = w.render.bind(w);
      w.render = () => {};
    });
    if (act) await act(page);
    await page.waitForTimeout(act ? 300 : 2500);
    if (name !== "gear") await page.evaluate(() => {
      for (let n = 0; n < 3; n++) window.__zb.draw(5);
    });
    // The same picture without the menu and the cards is the base of the capsules.
    await page.screenshot({ path: join(OUT, `${name}-1920x1080.png`) });
    if (name === "title") {
      await page.addStyleTag({ content: "#app > *{visibility:hidden}#app canvas{visibility:visible}" });
      await page.screenshot({ path: join(OUT, "base.png") });
    }
    console.log(name);
    await context.close();
  }
  if ((!names.length || names.includes("capsules")) && existsSync(join(OUT, "base.png"))) {
    const font = readFileSync("node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2").toString("base64");
    const base = `data:image/png;base64,${readFileSync(join(OUT, "base.png")).toString("base64")}`;
    const page = await browser.newPage();
    for (const [name, w, h] of CAPSULES) {
      await page.setViewportSize({ width: w, height: h });
      const mark = Math.min(w / 5, h / 2.6);
      const inside = name === "hero" ? "" : name === "icon" ? '<svg viewBox="0 0 40 48" style="height:74%;color:#f4f1ea"><ellipse cx="20" cy="24" rx="14.5" ry="20" fill="none" stroke="currentColor" stroke-width="5"/><path d="M20 9v11M20 28v11M7 24h9M24 24h9" stroke="#d9a441" stroke-width="2.4"/></svg>' : wordmark(mark);
      const bare = name === "logo" || name === "icon";
      const tall = h > w;
      await page.setContent(`<style>@font-face{font-family:BC;src:url(data:font/woff2;base64,${font})}html,body{margin:0;height:100%;background:${name === "logo" ? "transparent" : "#101214"}}div{height:100%;display:flex;justify-content:center;align-items:${tall ? "flex-start" : "center"};box-sizing:border-box;${tall ? `padding-top:${h * 0.08}px;` : ""}${bare ? "" : `background:${name === "hero" ? "" : "linear-gradient(rgba(10,12,14,.45),rgba(10,12,14,.45)),"}url(${base}) 62% 60%/cover;`}}</style><div>${inside}</div>`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      await page.screenshot({ path: join(OUT, `steam-${name}-${w}x${h}.png`), omitBackground: name === "logo" });
    }
    console.log("capsules");
  }
  await browser.close();
  // A small copy for the landing page.
  for (const name of ["scope"]) if (existsSync(join(OUT, `${name}-1920x1080.png`))) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(OUT, `${name}-1920x1080.png`), "-vf", "scale=1280:-1", "-quality", "68", `landing/${name}.webp`]);
})();
