/** Every key action in one table, so the help sheet, the settings page and the handlers always agree. */

export type Action =
  | "fire" | "breath" | "reload" | "scope" | "view"
  | "aimLeft" | "aimRight" | "aimUp" | "aimDown" | "cantLeft" | "cantRight" | "fine"
  | "elevUp" | "elevDown" | "windRight" | "windLeft" | "toZero" | "dialElev" | "dialWind"
  | "map" | "range" | "spotting" | "dope" | "computer" | "setup" | "newGroup" | "lastShot" | "enlarge" | "watch" | "coach" | "photo" | "hide" | "help";

export type KeyMap = Partial<Record<Action, string>>;

interface Control {
  id: Action;
  key: string;
  tr: string;
  en: string;
}

export const CONTROLS: Control[] = [
  { id: "fire", key: "Space", tr: "Ateş (basılı tut, bırak)", en: "Fire (hold, release)" },
  { id: "breath", key: "ShiftLeft", tr: "Nefes tut", en: "Hold breath" },
  { id: "reload", key: "KeyR", tr: "Şarjör değiştir", en: "Reload" },
  { id: "scope", key: "KeyC", tr: "Dürbüne gir, çık", en: "Scope in, out" },
  { id: "view", key: "KeyV", tr: "Görünüm değiştir", en: "Change view" },
  { id: "aimUp", key: "KeyW", tr: "Nişan yukarı", en: "Aim up" },
  { id: "aimDown", key: "KeyS", tr: "Nişan aşağı", en: "Aim down" },
  { id: "aimLeft", key: "KeyA", tr: "Nişan sola", en: "Aim left" },
  { id: "aimRight", key: "KeyD", tr: "Nişan sağa", en: "Aim right" },
  { id: "cantLeft", key: "KeyQ", tr: "Tüfeği sola yatır", en: "Cant left" },
  { id: "cantRight", key: "KeyE", tr: "Tüfeği sağa yatır", en: "Cant right" },
  { id: "fine", key: "KeyX", tr: "Hassas nişan (basılı tut)", en: "Fine aim (hold)" },
  { id: "elevUp", key: "ArrowUp", tr: "Yükseklik +1 tık", en: "Elevation +1 click" },
  { id: "elevDown", key: "ArrowDown", tr: "Yükseklik −1 tık", en: "Elevation −1 click" },
  { id: "windRight", key: "ArrowRight", tr: "Yan +1 tık (sağa)", en: "Windage +1 click (right)" },
  { id: "windLeft", key: "ArrowLeft", tr: "Yan −1 tık (sola)", en: "Windage −1 click (left)" },
  { id: "toZero", key: "KeyZ", tr: "Kuleyi sıfıra döndür", en: "Turrets back to zero" },
  { id: "dialElev", key: "KeyT", tr: "Yüksekliği sayıyla yaz", en: "Type the elevation" },
  { id: "dialWind", key: "KeyY", tr: "Yanı sayıyla yaz", en: "Type the windage" },
  { id: "range", key: "KeyF", tr: "Mesafe ölç", en: "Range the target" },
  { id: "spotting", key: "Digit1", tr: "Gözlem dürbünü", en: "Spotting scope" },
  { id: "map", key: "KeyG", tr: "Vadi haritası", en: "Valley map" },
  { id: "dope", key: "KeyK", tr: "Mesafe kartı", en: "Range card" },
  { id: "computer", key: "KeyB", tr: "Balistik hesap", en: "Ballistic computer" },
  { id: "setup", key: "KeyO", tr: "Dürbün ve hat ayarı", en: "Scope and lane setup" },
  { id: "newGroup", key: "KeyN", tr: "Yeni grup", en: "New group" },
  { id: "lastShot", key: "KeyL", tr: "Son atış", en: "Last shot" },
  { id: "enlarge", key: "KeyI", tr: "Vuruş resmini büyüt", en: "Enlarge the hit" },
  { id: "watch", key: "KeyM", tr: "Mermiyi izle", en: "Watch the bullet" },
  { id: "coach", key: "KeyJ", tr: "Koçu aç, kapat", en: "Coach on, off" },
  { id: "photo", key: "KeyP", tr: "Panelsiz fotoğraf", en: "Photo without panels" },
  { id: "hide", key: "KeyH", tr: "Panelleri gizle", en: "Hide the panels" },
  { id: "help", key: "KeyU", tr: "Bu tuş listesi", en: "This key list" },
];

/** Both shift keys work as one. */
const same = (code: string) => (code === "ShiftRight" ? "ShiftLeft" : code);

export function keyFor(id: Action, own: KeyMap): string {
  return own[id] ?? CONTROLS.find((c) => c.id === id)!.key;
}

export function actionFor(code: string, own: KeyMap): Action | null {
  return CONTROLS.find((c) => keyFor(c.id, own) === same(code))?.id ?? null;
}

/** Gives a key to an action. If another action had it, the two swap, so nothing is ever left without a key. */
export function rebind(own: KeyMap, id: Action, code: string): KeyMap {
  const key = same(code);
  const next = { ...own };
  const holder = actionFor(key, own);
  if (holder && holder !== id) next[holder] = keyFor(id, own);
  next[id] = key;
  for (const c of CONTROLS) if (next[c.id] === c.key) delete next[c.id];
  return next;
}

/** Escape always closes and Tab always walks the buttons. */
export function canBind(code: string): boolean {
  return Boolean(code) && !["Escape", "Tab", "MetaLeft", "MetaRight"].includes(code) && !/^F\d+$/.test(code);
}

export function keyName(code: string, lang: "tr" | "en"): string {
  const tr = lang === "tr";
  const named: Record<string, string> = {
    Space: tr ? "Boşluk" : "Space",
    ShiftLeft: "Shift",
    ControlLeft: "Ctrl",
    AltLeft: "Alt",
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
  };
  return named[code] ?? code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, tr ? "Sayı " : "Num ");
}
