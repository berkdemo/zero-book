// Started with --smoke=<file.json>: opens the range, fires once, writes what it saw and leaves.
const { app } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function run(win, file, titleMs) {
  const ask = (code) => win.webContents.executeJavaScript(code);
  const report = { titleMs, arch: process.arch, electron: process.versions.electron, ok: false };
  try {
    const opened = Date.now();
    await ask("location.hash = '#/sandbox'; 0");
    while (!(await ask("Boolean(window.__zb?.progress().ready)"))) {
      if (Date.now() - opened > 90000) throw new Error("the range did not load in 90 s");
      await wait(200);
    }
    report.rangeMs = Date.now() - opened;
    // Pictures shown in each of eight seconds. The first ones carry the graphics test.
    report.fps = [];
    for (let i = 0; i < 8; i++) {
      const from = await ask("window.__zb.pictures");
      await wait(1000);
      report.fps.push((await ask("window.__zb.pictures")) - from);
    }
    report.info = await ask("window.__zb.report()");
    report.quality = await ask("JSON.parse(window.__zbSave()).quality");
    win.webContents.sendInputEvent({ type: "keyDown", keyCode: "Space" });
    await wait(900);
    win.webContents.sendInputEvent({ type: "keyUp", keyCode: "Space" });
    await wait(3000);
    report.rounds = await ask("document.querySelector('.ammo-card span')?.textContent");
    report.remote = await ask("performance.getEntriesByType('resource').map((r) => r.name).filter((n) => !/^(zerobook|blob|data):/.test(n))");
    fs.writeFileSync(file.replace(/\.json$/, ".png"), (await win.webContents.capturePage()).toPNG());
    await wait(400);
    report.saved = fs.existsSync(path.join(app.getPath("userData"), "save.json"));
    report.ok = report.saved && report.remote.length === 0 && /^4 /.test(report.rounds ?? "");
  } catch (err) {
    report.error = err.message;
  }
  fs.writeFileSync(file, JSON.stringify(report, null, 2));
  app.exit(report.ok ? 0 : 1);
}

module.exports = { run };
