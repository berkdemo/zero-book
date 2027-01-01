/** What the desktop app offers the game. In a browser `desktop` is null and the game runs as the web demo. */

export interface WindowPrefs {
  mode: "fullscreen" | "borderless" | "window";
  vsync: boolean;
}

interface Desktop {
  version: string;
  platform: string;
  /** Refresh rate of the display the window opened on. */
  displayHz: number;
  /** The saved game as it was when the app started. */
  save: string | null;
  prefs: WindowPrefs;
  onBattery: boolean;
  store: (text: string) => void;
  setPrefs: (prefs: WindowPrefs) => void;
  setLanguage: (language: "tr" | "en") => void;
  relaunch: () => void;
  openLogs: () => void;
  installUpdate: () => void;
  log: (line: string) => void;
  titleShown: () => void;
  onEvent: (listen: (name: "battery" | "prefs" | "command" | "update", value: unknown) => void) => void;
}

export const desktop: Desktop | null = (globalThis as { zbDesktop?: Desktop }).zbDesktop ?? null;
