// The trial version (VITE_DEMO=1): what is in it, what is not, and the menu without a graphics card. Builds it and serves it itself.
const { execFileSync, spawn } = require("node:child_process");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const playwright = require("playwright");
const { open, run } = require("./lib.cjs");
const PORT = Number(process.env.DEMO_PORT || 4186);
const url = `http://127.0.0.1:${PORT}/`;

run(async () => {
  // The build a player would get, in a folder of its own. Vite allows one dev server per project, and that one runs the full game.
  const site = mkdtempSync(join(tmpdir(), "zb-demo-"));
  execFileSync(process.execPath, ["node_modules/vite/bin/vite.js", "build", "--outDir", site, "--emptyOutDir", "--logLevel", "error"], { env: { ...process.env, VITE_DEMO: "1" }, stdio: "inherit" });
  const server = spawn(process.execPath, ["scripts/serve-dist.mjs", site], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
  process.on("exit", () => (server.kill(), rmSync(site, { recursive: true, force: true })));
  for (let i = 0; i < 100 && !(await fetch(url).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 200));

  const { page, check, still, shoot, until, done } = await open("academy", { save: { mapId: "club" }, url });
  const said = () => page.evaluate(() => document.body.innerText);
  const to = async (path) => {
    await page.evaluate((p) => (location.hash = `#/${p}`), path);
    await page.waitForTimeout(500);
  };
  const lesson = async (id) => (await to(`lesson/${id}`), !(await said()).includes("Bu deneme sürümü"));
  check("an early lesson opens", await lesson("measure"));
  check("a late lesson is named as part of the full game", !(await lesson("npa")));
  await to("pistol");
  check("the pistol is in the full game", (await said()).includes("Bu deneme sürümü"));
  await to("stages");
  const stages = await page.locator("main").innerText();
  check("two match stages", stages.includes("PRS barikat") && !stages.includes("PRS büyük küçük"), stages.slice(0, 300));
  await to("maps");
  const maps = await page.locator("main").innerText();
  check("two ranges", !/Teksas|Karpat|Vadi/.test(maps) && maps.length > 40, maps.slice(0, 300));
  check("the closed rooms are not in the menu", !(await page.locator(".topbar nav").first().innerText()).includes("Birlikte"));
  await to("sandbox");
  await still();
  await shoot();
  check("a shot counts", await until(async () => /4 \/ 5/.test(await said())), (await said()).slice(0, 300));
  await page.context().close();

  // No graphics card: the menu stands in front of a still picture.
  const browser = await playwright.chromium.launch({ args: ["--disable-gpu", "--disable-3d-apis"] });
  const plain = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await plain.addInitScript(() => localStorage.setItem("zerobook.v2", JSON.stringify({ version: 2, profile: {}, language: "tr", mapId: "club", lastPlace: "/sandbox", roundsFired: 20, lessonsDone: [], dope: [] })));
  await plain.goto(url);
  await plain.waitForSelector(".title-menu");
  await plain.waitForTimeout(1500);
  const back = await plain.evaluate(() => getComputedStyle(document.querySelector(".title-page")).backgroundImage);
  check("without WebGL the menu has a picture", back.includes("maps/club"), back);
  if (process.env.OUT) await plain.screenshot({ path: `${process.env.OUT}/plain.png` });
  await browser.close();
  await done();
});
