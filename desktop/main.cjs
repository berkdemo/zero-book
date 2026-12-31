// Zero Book as a desktop app. The game is the same build as the web demo; this file gives it a window,
// a place on disk, a menu, a log and updates.
const { app, BrowserWindow, Menu, crashReporter, dialog, ipcMain, net, powerMonitor, protocol, screen, session, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const store = require("./store.cjs");

const mac = process.platform === "darwin";
const born = process.getCreationTime() ?? Date.now();
const smokeFile = process.argv.find((a) => a.startsWith("--smoke="))?.slice(8);

const home = path.join(app.getPath("appData"), "ZeroBook");
app.setPath("userData", smokeFile ? path.join(path.dirname(path.resolve(smokeFile)), "profile") : home);
app.setAppLogsPath(mac ? path.join(app.getPath("home"), "Library/Logs/ZeroBook") : path.join(home, "logs"));
const logFile = path.join(app.getPath("logs"), "zerobook.log");
const file = (name) => path.join(app.getPath("userData"), name);

fs.mkdirSync(app.getPath("logs"), { recursive: true });
if (fs.existsSync(logFile) && fs.statSync(logFile).size > 2e6) fs.renameSync(logFile, `${logFile}.old`);
function log(line) {
  fs.appendFileSync(logFile, `${new Date().toISOString()} ${line}\n`);
}

// Native crashes leave a minidump next to the log. Nothing is sent anywhere.
app.setPath("crashDumps", path.join(app.getPath("logs"), "crashes"));
crashReporter.start({ uploadToServer: false });
process.on("uncaughtException", (err) => {
  log(`main process: ${err.stack}`);
  if (app.isReady() && !smokeFile) dialog.showErrorBox("Zero Book", `Beklenmeyen bir hata oldu. Ayrıntı şu dosyada:\n${logFile}`);
});

/** mode: "fullscreen" (native), "borderless" or "window". vsync only changes at the next start. */
const PREFS = { mode: "fullscreen", vsync: true, bounds: null };
const prefs = { ...PREFS, ...JSON.parse(store.read(file("window.json")) ?? "{}") };
const prefsWriter = store.lazyWriter(file("window.json"));
const saveWriter = store.lazyWriter(file("save.json"));
const keepPrefs = () => prefsWriter.save(JSON.stringify(prefs));

app.commandLine.appendSwitch("force_high_performance_gpu");
if (!prefs.vsync) {
  app.commandLine.appendSwitch("disable-gpu-vsync");
  app.commandLine.appendSwitch("disable-frame-rate-limit");
}
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

protocol.registerSchemesAsPrivileged([
  { scheme: "zerobook", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } },
]);

/** Everything the game asks for comes out of the app itself. */
const WEB = path.join(__dirname, "web");
function serve(request) {
  const wanted = path.normalize(path.join(WEB, decodeURIComponent(new URL(request.url).pathname)));
  const found = wanted === path.join(WEB, "/") ? path.join(WEB, "index.html") : wanted;
  if (!found.startsWith(WEB + path.sep)) return new Response("", { status: 403 });
  return net.fetch(pathToFileURL(found).toString()).catch(() => new Response("", { status: 404 }));
}

let win = null;
const tell = (name, value) => win?.webContents.send("event", name, value);

function applyMode() {
  const full = prefs.mode === "fullscreen";
  if (mac) {
    if (win.isSimpleFullScreen() && prefs.mode !== "borderless") win.setSimpleFullScreen(false);
    if (win.isFullScreen() !== full) win.setFullScreen(full);
    if (prefs.mode === "borderless" && !win.isSimpleFullScreen()) win.setSimpleFullScreen(true);
  } else win.setFullScreen(prefs.mode !== "window");
}

function openWindow() {
  const area = screen.getPrimaryDisplay().workArea;
  const seen = prefs.bounds && screen.getAllDisplays().some(({ bounds: d }) => prefs.bounds.x < d.x + d.width - 80 && prefs.bounds.x + prefs.bounds.width > d.x + 80 && prefs.bounds.y >= d.y - 10 && prefs.bounds.y < d.y + d.height - 80);
  const size = seen ? prefs.bounds : { width: Math.min(1440, area.width), height: Math.min(900, area.height) };
  win = new BrowserWindow({
    ...size,
    minWidth: 960,
    minHeight: 600,
    show: false,
    title: "Zero Book",
    backgroundColor: "#101214",
    fullscreen: prefs.mode === "fullscreen" && !smokeFile,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      backgroundThrottling: !smokeFile,
      spellcheck: false,
    },
  });
  win.once("ready-to-show", () => {
    win.show();
    if (prefs.mode === "borderless" && !smokeFile) applyMode();
  });
  const place = () => {
    if (win.isFullScreen() || (mac && win.isSimpleFullScreen())) return;
    prefs.bounds = win.getNormalBounds();
    keepPrefs();
  };
  win.on("resized", place);
  win.on("moved", place);
  const mode = (next) => () => {
    prefs.mode = next;
    keepPrefs();
    tell("prefs", prefs);
  };
  win.on("enter-full-screen", mode("fullscreen"));
  win.on("leave-full-screen", () => prefs.mode === "fullscreen" && mode("window")());
  win.on("closed", () => (win = null));

  const page = win.webContents;
  // Links leave for the real browser. The window itself never goes anywhere else.
  page.setWindowOpenHandler(({ url }) => {
    if (/^https:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  page.on("will-navigate", (e) => e.preventDefault());
  page.on("console-message", (e) => {
    if (e.level === "error" || e.level === "warning") log(`page ${e.level}: ${e.message} (${e.sourceId}:${e.lineNumber})`);
  });
  page.on("render-process-gone", async (_e, why) => {
    log(`page process gone: ${why.reason} ${why.exitCode}`);
    if (smokeFile) app.exit(1);
    const { response } = await dialog.showMessageBox({
      type: "error",
      message: "Oyun durdu.",
      detail: `Son kayıt diskte duruyor. Ayrıntı şu dosyada: ${logFile}`,
      buttons: ["Yeniden aç", "Kaydı göster", "Çık"],
    });
    if (response === 1) shell.showItemInFolder(logFile);
    if (response === 2) app.quit();
    else win?.reload();
  });
  page.on("unresponsive", () => log("page does not answer"));
  win.loadURL("zerobook://app/");
}

function menu() {
  const send = (name) => () => tell("command", name);
  const template = [
    ...(mac
      ? [{
          label: "Zero Book",
          submenu: [
            { role: "about", label: "Zero Book Hakkında" },
            { type: "separator" },
            { label: "Ayarlar…", accelerator: "Cmd+,", click: send("settings") },
            { type: "separator" },
            { role: "hide", label: "Zero Book’u Gizle" },
            { role: "hideOthers", label: "Diğerlerini Gizle" },
            { type: "separator" },
            { role: "quit", label: "Zero Book’tan Çık" },
          ],
        }]
      : [{ label: "Zero Book", submenu: [{ label: "Ayarlar…", accelerator: "Ctrl+,", click: send("settings") }, { role: "quit", label: "Çık" }] }]),
    {
      label: "Oyun",
      submenu: [
        { label: "Duraklat", click: send("pause") },
        { label: "Poligon", accelerator: "CmdOrCtrl+1", click: send("range") },
        { label: "Dersler", accelerator: "CmdOrCtrl+2", click: send("lessons") },
      ],
    },
    {
      label: "Görüntü",
      submenu: [
        { role: "togglefullscreen", label: "Tam Ekran", accelerator: mac ? "Ctrl+Cmd+F" : "F11" },
        { label: "Hız ve Ekran Kartı Bilgisi", accelerator: "CmdOrCtrl+Shift+D", click: send("debug") },
        ...(app.isPackaged ? [] : [{ role: "toggleDevTools", label: "Geliştirici Araçları" }]),
      ],
    },
    { label: "Pencere", submenu: [{ role: "minimize", label: "Küçült" }, { role: "close", label: "Kapat" }] },
    { role: "help", label: "Yardım", submenu: [{ label: "Kayıt Klasörünü Aç", click: () => shell.openPath(app.getPath("logs")) }] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/** Only a signed release can replace itself, and only when the build named a place to look (see HANDOFF.md). */
function updates() {
  if (!app.isPackaged || smokeFile || !fs.existsSync(path.join(process.resourcesPath, "app-update.yml"))) return;
  const { autoUpdater } = require("electron-updater");
  autoUpdater.logger = { info: log, warn: log, error: log, debug: () => {} };
  autoUpdater.on("update-downloaded", ({ version }) => tell("update", version));
  autoUpdater.checkForUpdates().catch((err) => log(`update check: ${err.message}`));
  ipcMain.on("install-update", () => autoUpdater.quitAndInstall());
}

ipcMain.on("start", (e) => {
  const at = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  e.returnValue = {
    version: app.getVersion(),
    platform: process.platform,
    displayHz: Math.round(at.displayFrequency) || 60,
    save: store.read(file("save.json")),
    prefs: { mode: prefs.mode, vsync: prefs.vsync },
    onBattery: powerMonitor.isOnBatteryPower(),
  };
});
ipcMain.on("save", (_e, text) => saveWriter.save(text));
ipcMain.on("prefs", (_e, next) => {
  if (["fullscreen", "borderless", "window"].includes(next.mode)) prefs.mode = next.mode;
  prefs.vsync = next.vsync !== false;
  keepPrefs();
  applyMode();
});
ipcMain.on("relaunch", () => {
  app.relaunch();
  app.quit();
});
ipcMain.on("logs", () => shell.openPath(app.getPath("logs")));
ipcMain.on("log", (_e, line) => log(`page: ${line}`));
ipcMain.on("title", async () => {
  const ms = Math.round(Date.now() - born);
  log(`title shown after ${ms} ms`);
  if (smokeFile) await require("./smoke.cjs").run(win, path.resolve(smokeFile), ms);
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.whenReady().then(async () => {
    log(`start ${app.getVersion()} ${process.platform} ${process.arch} electron ${process.versions.electron}`);
    session.defaultSession.setSpellCheckerEnabled(false);
    if (!mac) session.defaultSession.setSpellCheckerLanguages([]);
    protocol.handle("zerobook", serve);
    menu();
    openWindow();
    powerMonitor.on("on-battery", () => tell("battery", true));
    powerMonitor.on("on-ac", () => tell("battery", false));
    app.on("activate", () => win ?? openWindow());
    updates();
  });
  app.on("before-quit", () => {
    saveWriter.flush();
    prefsWriter.flush();
  });
  app.on("window-all-closed", () => app.quit());
}
