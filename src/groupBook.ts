/** Finished groups in the logbook, each with room for the shooter's own words. */

import { tempText, windText } from "./game/readouts";
import { btn, choiceRow, el, text } from "./dom";
import type { GroupLog } from "./game/growth";
import { num } from "./game/hitReport";

type Lang = "tr" | "en";

interface Host {
  lang: Lang;
  log: () => GroupLog[];
  range: (m: number) => string;
  save: (log: GroupLog[]) => void;
}

const SHOWN = 20;
export const PINS = 20;

export interface BookView {
  kit: string;
  map: string;
  rangeM: number;
  /** Days back. 0: all. */
  days: number;
  pinned: boolean;
  sort: "new" | "best" | "range";
}
export const freshView = (): BookView => ({ kit: "", map: "", rangeM: 0, days: 0, pinned: false, sort: "new" });

/** The groups a view asks for, in its order. */
export function inView(log: GroupLog[], v: BookView, today: Date): GroupLog[] {
  const since = v.days ? new Date(today.getTime() - v.days * 864e5).toISOString().slice(0, 10) : "";
  const rows = log.filter((g) => (!v.kit || g.kit === v.kit) && (!v.map || g.map === v.map) && (!v.rangeM || g.rangeM === v.rangeM) && g.date >= since && (!v.pinned || g.pinned)).reverse();
  if (v.sort === "best") rows.sort((a, b) => a.spreadMoa - b.spreadMoa);
  if (v.sort === "range") rows.sort((a, b) => b.rangeM - a.rangeM);
  return rows;
}

/** The holes as they sat around the aim. The ring is 1 MOA across, or 5 where the group is wide. */
export function picture(g: GroupLog, label: string): SVGElement | null {
  if (!g.holes?.length) return null;
  const moaCm = Math.tan(Math.PI / 10800) * g.rangeM * 100;
  const reach = Math.max(moaCm, ...g.holes.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))) * 1.25;
  const NS = "http://www.w3.org/2000/svg";
  const make = (tag: string, a: Record<string, string | number>) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(a)) n.setAttribute(k, String(v));
    return n;
  };
  const svg = make("svg", { viewBox: "-50 -50 100 100", class: "group-picture", role: "img", "aria-label": label }) as SVGElement;
  const s = 50 / reach;
  svg.append(make("line", { x1: -50, x2: 50, y1: 0, y2: 0 }), make("line", { y1: -50, y2: 50, x1: 0, x2: 0 }), make("circle", { r: (moaCm / 2) * (reach > moaCm * 4 ? 5 : 1) * s, class: "ring" }));
  for (const [x, y] of g.holes) svg.append(make("circle", { cx: x * s, cy: -y * s, r: 3, class: "hole" }));
  return svg;
}

export function groupBook(host: Host): HTMLElement {
  const say = (tr: string, en: string) => (host.lang === "tr" ? tr : en);
  const box = el("section", "group-book");
  let limit = SHOWN;
  let view = freshView();
  const filters = (log: GroupLog[], found: number) => {
    const bar = el("div", "book-filters no-print");
    const all = say("Hepsi", "All");
    const set = (change: Partial<BookView>) => {
      view = { ...view, ...change };
      limit = SHOWN;
      draw();
    };
    const seen = (pick: (g: GroupLog) => string | undefined): [string, string][] => [["", all], ...[...new Set(log.map(pick).filter((v) => v !== undefined))].map((v): [string, string] => [v, v])];
    const ranges = [...new Set(log.map((g) => g.rangeM))].sort((a, b) => a - b);
    bar.append(
      choiceRow(say("Takım", "Kit"), seen((g) => g.kit), view.kit, (kit) => set({ kit })),
      choiceRow(say("Poligon", "Range"), seen((g) => g.map), view.map, (map) => set({ map })),
      choiceRow(say("Mesafe", "Distance"), [["0", all], ...ranges.map((m): [string, string] => [String(m), host.range(m)])], String(view.rangeM), (m) => set({ rangeM: Number(m) })),
      choiceRow(say("Zaman", "Time"), [["0", all], ["7", say("son 7 gün", "last 7 days")], ["30", say("son 30 gün", "last 30 days")], ["365", say("son bir yıl", "last year")]], String(view.days), (d) => set({ days: Number(d) })),
      choiceRow(say("Göster", "Show"), [["", all], ["1", say("sabitlediklerim", "pinned")]], view.pinned ? "1" : "", (v) => set({ pinned: v === "1" })),
      choiceRow(say("Sırala", "Sort"), [["new", say("en yeni", "newest")], ["best", say("en dar grup", "smallest group")], ["range", say("en uzak", "farthest")]], view.sort, (sort) => set({ sort: sort as BookView["sort"] })),
      text("p", "muted", say(`${found} grup`, `${found} groups`)),
    );
    return bar;
  };
  const draw = () => {
    const log = host.log();
    box.replaceChildren(text("h2", "", say("Grupların", "Your groups")));
    if (!log.length) box.append(text("p", "", say("Poligonda grubunu bitirince burada durur.", "Finish a group on the range and it is kept here.")));
    const rows = inView(log, view, new Date());
    if (log.length > 1) box.append(filters(log, rows.length));
    if (log.length && !rows.length) box.append(text("p", "", say("Bu süzgece uyan grup yok.", "No group fits these filters.")));
    for (const g of rows.slice(0, limit)) {
      const i = log.indexOf(g);
      const entry = el("section", "dope-entry group-entry");
      const size = [`${num(g.spreadMoa, 2, host.lang)} MOA`, g.radiusMoa === undefined ? "" : say(`ortalama yarıçap ${num(g.radiusMoa, 2, "tr")}`, `mean radius ${num(g.radiusMoa, 2, "en")}`)];
      const place = [g.date, g.map, host.range(g.rangeM), say(`${g.shots} atış`, `${g.shots} shots`)];
      const air = [say(`yan rüzgâr ${windText(g.crossMps, "tr")}`, `crosswind ${windText(g.crossMps, "en")}`), g.tempC === undefined ? "" : tempText(g.tempC), g.kit, g.lot ? say(`parti ${g.lot}`, `lot ${g.lot}`) : ""];
      entry.append(
        text("p", "hand", place.filter(Boolean).join(" · ")),
        text("strong", "", size.filter(Boolean).join(" · ")),
        text("p", "", air.filter(Boolean).join(" · ")),
      );
      const note = document.createElement("textarea");
      note.value = g.note ?? "";
      note.rows = 1;
      note.maxLength = 500;
      note.placeholder = say("Notun", "Your note");
      note.setAttribute("aria-label", say(`${g.date} grubu için not`, `Note for the group of ${g.date}`));
      note.addEventListener("change", () => {
        g.note = note.value.trim() || undefined;
        host.save(host.log());
      });
      // One press removes, the next one brings it back. No question in between.
      const remove = btn(say("Sil", "Delete"), () => {
        const gone = entry.classList.toggle("gone");
        remove.textContent = gone ? say("Geri al", "Undo") : say("Sil", "Delete");
        note.disabled = gone;
        const left = host.log().filter((x) => x !== g);
        if (!gone) left.splice(Math.min(i, left.length), 0, g);
        host.save(left);
      }, "quiet");
      remove.classList.add("no-print");
      const pin = btn(g.pinned ? say("Sabit", "Pinned") : say("Sabitle", "Pin"), () => {
        if (!g.pinned && host.log().filter((x) => x.pinned).length >= PINS) {
          pin.textContent = say(`En çok ${PINS} grup sabitlenir`, `${PINS} at most`);
          return;
        }
        g.pinned = !g.pinned || undefined;
        pin.textContent = g.pinned ? say("Sabit", "Pinned") : say("Sabitle", "Pin");
        pin.setAttribute("aria-pressed", String(Boolean(g.pinned)));
        host.save(host.log());
      }, "quiet");
      pin.classList.add("no-print");
      pin.setAttribute("aria-pressed", String(Boolean(g.pinned)));
      const shape = picture(g, say(`${g.shots} deliğin yeri`, `Where the ${g.shots} holes are`));
      if (shape) entry.prepend(shape);
      entry.append(note, pin, remove);
      box.append(entry);
    }
    if (rows.length > limit) box.append(btn(say("Daha eskiler", "Older groups"), () => ((limit += SHOWN), draw()), "quiet no-print"));
  };
  draw();
  return box;
}
