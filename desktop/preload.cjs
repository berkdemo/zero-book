// The only door between the game and the machine. The game sees these functions and nothing else of Node.
const { contextBridge, ipcRenderer } = require("electron");

const start = ipcRenderer.sendSync("start");

contextBridge.exposeInMainWorld("zbDesktop", {
  version: start.version,
  platform: start.platform,
  displayHz: start.displayHz,
  save: start.save,
  prefs: start.prefs,
  onBattery: start.onBattery,
  store: (text) => ipcRenderer.send("save", text),
  setPrefs: (prefs) => ipcRenderer.send("prefs", prefs),
  setLanguage: (language) => ipcRenderer.send("language", language),
  relaunch: () => ipcRenderer.send("relaunch"),
  openLogs: () => ipcRenderer.send("logs"),
  installUpdate: () => ipcRenderer.send("install-update"),
  log: (line) => ipcRenderer.send("log", String(line).slice(0, 2000)),
  titleShown: () => ipcRenderer.send("title"),
  onEvent: (listen) => {
    ipcRenderer.on("event", (_e, name, value) => listen(name, value));
  },
});
