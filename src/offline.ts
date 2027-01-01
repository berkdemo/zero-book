/** No line, and a new release: the two things a page kept on the computer has to tell. */
import { btn, el, text } from "./dom";

type Say = (tr: string, en: string) => string;

/** A small mark while there is no internet. The Mac app needs none: it is at home on the computer. The range works on; what needs others does not. */
export function watchLine(say: Say, show: boolean, changed: () => void): void {
  const mark = el("p", "offline-mark");
  mark.setAttribute("role", "status");
  const paint = () => {
    if (navigator.onLine || !show) return mark.remove();
    mark.textContent = say("Çevrimdışı. Tek kişilik her şey çalışır.", "Offline. Everything for one player works.");
    document.body.append(mark);
  };
  for (const name of ["online", "offline"]) window.addEventListener(name, () => {
    paint();
    changed();
  });
  paint();
}

/** What a page shows on top when it needs others and there is no line. */
export function lineNotice(say: Say): HTMLElement | null {
  return navigator.onLine ? null : text("p", "note", say("İnternet yok. Birlikte oynamak, hesap ve ortak tablolar bağlantı gelince açılır. Aynı ağdaki iki bilgisayar yine bağlanabilir.", "There is no internet. Playing together, the account and shared tables come back with the line. Two computers on one network can still connect."));
}

let state: "none" | "ready" | "waiting" = "none";
export const workerState = (): string => state;

/** Keeps the game on the computer. A new release waits until the player says yes, so code and media never come from two releases. */
export async function keepOnComputer(say: Say): Promise<void> {
  const reg = await navigator.serviceWorker.register("./sw.js");
  const had = Boolean(navigator.serviceWorker.controller);
  void navigator.serviceWorker.ready.then((r) => {
    if (state === "none") state = "ready";
    // The first visit loads its media before the worker stands.
    const list = performance.getEntriesByType("resource").map((e) => e.name);
    if (!had) r.active?.postMessage({ keep: list });
  });
  let asked = false;
  const offer = () => {
    if (!reg.waiting || !navigator.serviceWorker.controller || state === "waiting") return;
    state = "waiting";
    const box = el("div", "update-note");
    box.setAttribute("role", "status");
    box.append(
      text("span", "", say("Oyunun yeni sürümü hazır.", "A new version of the game is ready.")),
      btn(say("Yenile", "Reload"), () => {
        asked = true;
        reg.waiting?.postMessage("take-over");
        // The old worker can sit on an unfinished download for minutes. Then it is let go, and the page comes fresh from the line.
        window.setTimeout(() => void reg.unregister().then(() => location.reload()), 4000);
      }),
      btn(say("Sonra", "Later"), () => box.remove(), "quiet"),
    );
    document.body.append(box);
  };
  navigator.serviceWorker.addEventListener("controllerchange", () => asked && location.reload());
  reg.addEventListener("updatefound", () => reg.installing?.addEventListener("statechange", offer));
  offer();
}
