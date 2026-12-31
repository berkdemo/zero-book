/**
 * The title screen: the player's own rifle on the bench over the live range, and the menu beside it.
 * The picture behind it comes from the same range as the game, so starting to shoot loads nothing twice.
 */
import type { SavedState } from "./data/schema";
import { account } from "./net/api";
import { btn, el, text } from "./dom";
import { CAREER, careerAt, dailyChallenge, dayNumber } from "./game/growth";
import { longAway } from "./game/mastery";
import { RANGE_MAPS } from "./data/maps";
import { GEAR } from "./data/gear";
import { LESSONS } from "./data/lessons";
import { setLocale } from "./i18n/locale";

export interface TitleHost {
  state: SavedState;
  lang: () => "tr" | "en";
  go: (path: string) => void;
  render: () => void;
  persist: () => void;
  setLanguage: (lang: "tr" | "en") => void;
  online: boolean;
  version: string;
  distance: (m: number) => string;
  stageName: (id: string) => string | undefined;
  setVolume: (v: number) => void;
}

/** One line per change, newest first. The number is what a player has already seen. */
const NEWS: { tr: string; en: string }[] = [
  { tr: "Rüzgâr okulu, günün parkuru ve gelişim sayfası", en: "Wind school, a daily course and your progress page" },
  { tr: "Vadide av, gece atışı ve tabanca", en: "Hunting in the valley, night shooting and pistols" },
  { tr: "İki kişi bir hatta: biri atar, biri gözcü olur", en: "Two on one lane: one shoots, one spots" },
];
export const NEWS_ID = 3;

const LESSON_COUNT = LESSONS.length;

export function titleScreen(host: TitleHost): HTMLElement {
  const { state, go } = host;
  const tr = host.lang() === "tr";
  const w = (a: string, b: string) => (tr ? a : b);
  const page = el("main", "title-page");

  const mark = document.createElement("h1");
  mark.className = "wordmark";
  mark.innerHTML = `Zer<svg viewBox="0 0 40 48" aria-hidden="true"><ellipse cx="20" cy="24" rx="14.5" ry="20" fill="none" stroke="currentColor" stroke-width="7"/><path d="M20 11v9M20 28v9M8 24h8M24 24h8" stroke="#d9a441" stroke-width="2.4"/></svg> Book`;
  mark.setAttribute("aria-label", "Zero Book");

  const menu = document.createElement("nav");
  menu.className = "title-menu";
  menu.setAttribute("aria-label", w("Ana menü", "Main menu"));
  const item = (name: string, under: string, path: string, first = false) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = first ? "first" : "";
    b.dataset.path = path;
    b.append(text("strong", "", name), ...(under ? [text("span", "", under)] : []));
    b.addEventListener("click", () => {
      lastPicked = path;
      go(path);
    });
    menu.append(b);
  };
  const last = state.lastPlace;
  const place = RANGE_MAPS.find((m) => m.id === state.mapId)?.name[host.lang()] ?? "";
  if (last) item(w("Devam et", "Continue"), last === "/sandbox" ? `${place} · ${host.distance(state.lastRange?.distanceM ?? 100)}` : last.startsWith("/lesson") ? w("Yarım kalan ders", "Your open lesson") : w("Son etap", "Your last stage"), last, true);
  item(w("Hızlı atış", "Quick start"), w("50 metre, kendi tüfeğin", "50 metres, your own rifle"), "/quick", !last);
  item(w("Akademi", "Academy"), w(`${state.lessonsDone.length} / ${LESSON_COUNT} ders`, `${state.lessonsDone.length} / ${LESSON_COUNT} lessons`), "/academy");
  item(w("Görevler", "Stages"), "", "/stages");
  item(w("Tabanca", "Pistol"), "", "/pistol");
  item(w("Birlikte", "Together"), w("doğrudan bağlantı, sunucu gerekmez", "direct line, no server needed"), "/together");
  item(w("Teçhizat", "Gear"), "", "/rifle");
  item(w("Defter", "Logbook"), "", "/dope");
  item(w("Gelişim", "Progress"), "", "/progress");
  if (host.online) item(w("Hesap", "Account"), "", "/account");
  item(w("Ayarlar", "Settings"), "", "/settings");
  menu.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    stepTitleFocus(e.key === "ArrowDown" ? 1 : -1);
  });

  const older = state.recent.filter((r) => r.path !== last || (r.path === "/sandbox" && r.mapId !== state.mapId)).slice(0, 3);
  const recent = el("div", "title-recent");
  if (older.length) {
    recent.append(text("span", "", w("Son oynananlar", "Recently played")));
    for (const r of older) {
      const map = RANGE_MAPS.find((m) => m.id === r.mapId);
      const name = r.path === "/sandbox"
        ? `${map?.name[host.lang()] ?? ""} · ${host.distance(r.distanceM ?? 100)}`
        : r.path.startsWith("/lesson/") ? LESSONS.find((l) => `/lesson/${l.id}` === r.path)?.title[host.lang()] : host.stageName(r.path.slice(7));
      if (!name) continue;
      recent.append(btn(name, () => {
        if (map) state.mapId = map.id as SavedState["mapId"];
        go(r.path);
      }, "quiet"));
    }
  }

  const maps = el("div", "title-maps");
  maps.setAttribute("role", "group");
  maps.setAttribute("aria-label", w("Poligon", "Range"));
  for (const m of RANGE_MAPS.filter((x) => x.status !== "planned")) {
    const b = btn(m.name[host.lang()], () => {
      state.mapId = m.id as SavedState["mapId"];
      host.persist();
      go("/sandbox");
    }, "quiet");
    b.title = m.blurb[host.lang()];
    maps.append(b);
  }

  const side = el("section", "title-side");
  const line = (name: string, value: string) => {
    const row = el("div", "title-line");
    row.append(text("span", "", name), text("strong", "", value));
    return row;
  };
  const step = CAREER[careerAt(state)];
  side.append(
    text("h2", "", host.online && account() ? w("Senin tüfeğin", "Your rifle") : w("Misafir", "Guest")),
    line(w("Tüfek", "Rifle"), state.profile.name),
    line(w("Dürbün", "Scope"), GEAR.scopes.find((s) => s.id === state.loadout.scopeId)?.name ?? state.profile.scopeName),
    line(w("Mermi", "Load"), `${state.profile.caliber}, ${state.profile.bulletWeightGr} gr`),
    line(w("Sıfır", "Zero"), state.zeroDistanceM ? host.distance(state.zeroDistanceM) : w("henüz yok", "not yet")),
    line(w("Basamak", "Step"), step ? step.name[host.lang()] : w("hepsi bitti", "all done")),
  );
  if (longAway(state.growth.seen, dayNumber(new Date()))) side.append(
    text("p", "", w("İki haftadan uzun oldu. İstersen 50 metrede birkaç atışla ısın.", "It has been more than two weeks. Warm up with a few shots at 50 metres if you like.")),
    btn(w("Isın", "Warm up"), () => go("/quick"), "quiet"),
  );
  const daily = dailyChallenge(new Date());
  const best = state.growth.daily[daily.id];
  side.append(
    line(w("Günün parkuru", "Today's course"), best === undefined ? w("atılmadı", "not shot yet") : w(`en iyin ${best} puan`, `your best ${best}`)),
    btn(w("Günün parkurunu at", "Shoot today's course"), () => go(`/stage/${daily.id}`), "quiet"),
  );

  if (state.newsSeen < NEWS_ID && state.roundsFired > 0) {
    const news = el("section", "title-news");
    news.append(text("h2", "", w("Yenilikler", "What's new")));
    const list = document.createElement("ul");
    for (const n of NEWS.slice(0, 3)) list.append(text("li", "", n[host.lang()]));
    news.append(list, btn(w("Tamam", "Got it"), () => {
      state.newsSeen = NEWS_ID;
      host.persist();
      news.remove();
    }, "quiet"));
    side.append(news);
  }

  const foot = el("footer", "title-foot");
  const sound = btn("", () => {
    host.setVolume(state.volume > 0 ? 0 : 0.8);
    label();
  }, "quiet");
  const label = () => (sound.textContent = state.volume > 0 ? w("Ses açık", "Sound on") : w("Ses kapalı", "Sound off"));
  label();
  foot.append(
    btn(tr ? "English" : "Türkçe", () => {
      state.locale = null;
      setLocale(null);
      host.setLanguage(tr ? "en" : "tr");
    }, "quiet"),
    sound,
    text("span", "", `${w("Sürüm", "Version")} ${host.version}`),
  );
  const left = el("div", "title-left");
  left.append(mark, menu, ...(recent.childElementCount > 1 ? [recent] : []), maps, foot);
  page.append(left, side);
  // Coming back from a page lands on the item that opened it.
  requestAnimationFrame(() => {
    if (lastPicked) menu.querySelector<HTMLElement>(`[data-path="${CSS.escape(lastPicked)}"]`)?.focus({ preventScroll: true });
  });
  return page;
}

let lastPicked = "";

/** Arrow keys and the gamepad's cross walk the menu. */
export function stepTitleFocus(by: number): void {
  const items = [...document.querySelectorAll<HTMLElement>(".title-menu button")];
  if (!items.length) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  items[at < 0 ? 0 : (at + by + items.length) % items.length].focus();
}

/** Where the title camera stands, metres from the bench, and where it looks. One slow turn in 26 seconds, end equal to start. */
export function titleCamera(seconds: number, mouseX: number, mouseY: number, still: boolean): { at: [number, number, number]; to: [number, number, number]; yaw: number; pitch: number } {
  const a = still ? 0 : (seconds / 26) * Math.PI * 2;
  const deg = still ? 0 : Math.PI / 180;
  return {
    at: [-1.6 + Math.sin(a) * 0.12, 1.42 + Math.sin(a * 2) * 0.02, 0.72 + Math.cos(a) * 0.08],
    to: [0.2, 1.02, -0.18],
    yaw: -mouseX * deg,
    pitch: -mouseY * deg * 0.6,
  };
}
