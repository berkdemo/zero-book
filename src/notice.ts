/** Short messages beside the game: one at a time, four seconds each, never in the way of the hand or the eye. */
import { btn, el, text } from "./dom";

export interface Notice {
  words: string;
  /** A place worth going to from here. */
  link?: { words: string; go: () => void };
  /** Kept for the list in the settings. */
  keep?: boolean;
}

export const SHOWN_MS = 4000;
const KEPT = 20;

export class NoticeQueue {
  private waiting: Notice[] = [];
  private showing: Notice | null = null;
  readonly past: { words: string; at: Date }[] = [];

  constructor(private show: (n: Notice | null) => void, private later: (work: () => void, ms: number) => unknown = (w, ms) => setTimeout(w, ms)) {}

  add(n: Notice): void {
    if (n.keep) {
      this.past.unshift({ words: n.words, at: new Date() });
      this.past.length = Math.min(this.past.length, KEPT);
    }
    // The same words twice in a row say nothing new.
    const last = this.waiting[this.waiting.length - 1] ?? this.showing;
    if (last?.words === n.words) return;
    this.waiting.push(n);
    if (!this.showing) this.next();
  }

  private next(): void {
    const n = this.waiting.shift() ?? null;
    this.showing = n;
    this.show(n);
    if (n) this.later(() => this.next(), SHOWN_MS);
  }
}

let box: HTMLElement | null = null;
export const notices = new NoticeQueue((n) => {
  if (!box) {
    box = el("div", "notice");
    box.setAttribute("role", "status");
    document.body.append(box);
  }
  box.replaceChildren();
  box.classList.toggle("on", Boolean(n));
  if (!n) return;
  box.append(text("span", "", n.words));
  if (n.link) box.append(btn(n.link.words, n.link.go, "quiet"));
});

export function pastNotices(lang: "tr" | "en"): HTMLElement | null {
  if (!notices.past.length) return null;
  const more = document.createElement("details");
  more.className = "past-notices";
  const list = el("ul", "");
  for (const p of notices.past) list.append(text("li", "", `${p.at.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })} · ${p.words}`));
  more.append(text("summary", "", lang === "tr" ? "Son bildirimler" : "Recent messages"), list);
  return more;
}
