// The desktop shell, started from the source folder: first start, language, keys, sleep, a lost graphics card, a dead page
// and a damaged save. Needs desktop/web (npm run build:mac -- --dir) and a display:
//   xvfb-run -a node e2e/desktop.cjs
const { _electron } = require("playwright");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.join(__dirname, "../desktop");
const binary = fs.readFileSync(path.join(root, "node_modules/electron/path.txt"), "utf8");
const home = fs.mkdtempSync(path.join(os.tmpdir(), "zb-desk-"));
const place = process.platform === "darwin" ? path.join(home, "Library/Application Support/ZeroBook") : path.join(home, "ZeroBook");
const at = (name) => path.join(place, name);
const logs = process.platform === "darwin" ? path.join(home, "Library/Logs/ZeroBook") : at("logs");
const readLog = () => fs.readFileSync(path.join(logs, "zerobook.log"), "utf8");
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

let failed = 0;
const check = (name, ok, seen = "") => {
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` · ${JSON.stringify(seen)}`}`);
};
async function until(f, ms = 20000) {
  for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await f()) return true;
  return false;
}
async function start() {
  const app = await _electron.launch({
    executablePath: path.join(root, "node_modules/electron/dist", binary),
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", root],
    env: { ...process.env, HOME: home, XDG_CONFIG_HOME: home },
  });
  const page = await app.firstWindow();
  page.on("pageerror", (e) => check(`page error: ${e.message}`, false));
  await page.waitForFunction(() => window.__zbSave);
  return { app, page };
}
const save = (page) => page.evaluate(() => JSON.parse(window.__zbSave()));
const menu = (app) => app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.map((i) => i.label));
const ready = (page) => page.waitForFunction(() => window.__zb?.progress().ready, null, { timeout: 90000 });

async function first() {
  const { app, page } = await start();
  check("the first start opens the bench", await until(async () => (await page.evaluate(() => location.hash)) === "#/sandbox"));
  check("the menu speaks Turkish", (await menu(app)).includes("Düzen"), await menu(app));
  check("text can be copied and pasted", await app.evaluate(({ Menu }) => ["copy", "paste", "selectall"].every((r) => Menu.getApplicationMenu().items.some((i) => i.submenu.items.some((j) => j.role === r)))));
  await ready(page);
  const remote = await page.evaluate(() => performance.getEntriesByType("resource").map((r) => r.name).filter((n) => !/^(zerobook|blob|data):/.test(n)));
  check("nothing comes from outside", remote.length === 0, remote);

  await page.waitForTimeout(1500);
  const shot = (name) => process.env.OUT && page.screenshot({ path: path.join(process.env.OUT, `${name}.png`) });
  await shot("before");
  // Mean brightness of what is on the screen, and how much it varies.
  const light = async () => {
    const png = (await page.screenshot()).toString("base64");
    return page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob(), { resizeWidth: 64, resizeHeight: 40 });
      const ctx = new OffscreenCanvas(64, 40).getContext("2d");
      ctx.drawImage(bitmap, 0, 0);
      const px = ctx.getImageData(0, 0, 64, 40).data;
      return Math.round(px.reduce((n, v, i) => n + (i % 4 < 3 ? v : 0), 0) / (64 * 40 * 3));
    }, png);
  };
  const before = await light();
  await page.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    window.__lose = gl.getExtension("WEBGL_lose_context");
    window.__lose.loseContext();
  });
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__lose.restoreContext());
  await page.waitForTimeout(4000);
  const after = await light();
  await shot("after");
  check("the picture comes back after the graphics card was lost", before > 20 && Math.abs(after - before) < 25, { before, after });

  await app.evaluate(({ powerMonitor }) => powerMonitor.emit("suspend"));
  check("sleep opens the break page", await until(() => page.evaluate(() => Boolean(document.querySelector(".sheet")))));
  check("sleep writes the save", fs.existsSync(at("save.json")) && readLog().includes("sleep"));
  await app.evaluate(({ powerMonitor }) => powerMonitor.emit("suspend"));
  await page.waitForTimeout(300);
  check("a second sleep leaves it open", await page.evaluate(() => Boolean(document.querySelector(".sheet"))));

  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send("event", "command", "settings"));
  await until(async () => (await page.evaluate(() => location.hash)) === "#/settings");
  await page.locator("select", { has: page.locator('option[value="en"]') }).first().selectOption("en");
  check("the menu follows the language", await until(async () => (await menu(app)).includes("Edit")), await menu(app));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send("event", "command", "range"));
  check("menu commands reach the game", await until(async () => (await page.evaluate(() => location.hash)) === "#/sandbox"));
  await app.close();
  const kept = JSON.parse(fs.readFileSync(at("save.json"), "utf8"));
  check("the language is on disk after quitting", kept.language === "en", kept.language);
}

async function second() {
  // The save is cut in half, as after a power cut. The copy before it has to come up.
  const text = fs.readFileSync(at("save.json"), "utf8");
  fs.writeFileSync(at("save.json.bak"), JSON.stringify({ ...JSON.parse(text), roundsFired: 321 }));
  fs.writeFileSync(at("save.json"), text.slice(0, text.length / 2));
  const { app, page } = await start();
  check("a damaged save falls back to the one before", (await save(page)).roundsFired === 321);
  check("the menu starts in the saved language", (await menu(app)).includes("Edit"));
  // The page dies. The question is answered with "open again" without a person.
  await app.evaluate(({ dialog }) => {
    dialog.showMessageBox = async (o) => ((globalThis.asked = o), { response: 0 });
  });
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.forcefullyCrashRenderer());
  const asked = await until(() => app.evaluate(() => Boolean(globalThis.asked)));
  check("a dead page is told in the player's language", asked && (await app.evaluate(() => globalThis.asked.message)) === "The game stopped.");
  check("it is in the log", readLog().includes("page process gone"));
  check("a crash file is left", await until(() => fs.existsSync(path.join(logs, "crashes")) && fs.readdirSync(path.join(logs, "crashes"), { recursive: true }).some((f) => String(f).endsWith(".dmp")), 5000));
  const back = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.executeJavaScript("window.__zbSave ? JSON.parse(window.__zbSave()).roundsFired : 0").catch(() => 0));
  check("the game opens again with the save", await until(async () => (await back()) === 321));
  await app.close();
}

(async () => {
  const only = process.argv[2];
  for (const part of [first, second]) if (!only || only === part.name) await part();
  fs.rmSync(home, { recursive: true, force: true });
  console.log(failed ? `${failed} failed` : "all ok");
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
