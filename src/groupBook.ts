/** Finished groups in the logbook, each with room for the shooter's own words. */

import { btn, el, text } from "./dom";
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

export function groupBook(host: Host): HTMLElement {
  const say = (tr: string, en: string) => (host.lang === "tr" ? tr : en);
  const box = el("section", "group-book");
  let limit = SHOWN;
  const draw = () => {
    const log = host.log();
    box.replaceChildren(text("h2", "", say("Grupların", "Your groups")));
    if (!log.length) box.append(text("p", "", say("Poligonda grubunu bitirince burada durur.", "Finish a group on the range and it is kept here.")));
    for (let i = log.length - 1; i >= Math.max(0, log.length - limit); i--) {
      const g = log[i];
      const entry = el("section", "dope-entry group-entry");
      const size = [`${num(g.spreadMoa, 2, host.lang)} MOA`, g.radiusMoa === undefined ? "" : say(`ortalama yarıçap ${num(g.radiusMoa, 2, "tr")}`, `mean radius ${num(g.radiusMoa, 2, "en")}`)];
      const place = [g.date, g.map, host.range(g.rangeM), say(`${g.shots} atış`, `${g.shots} shots`)];
      const air = [say(`yan rüzgâr ${num(g.crossMps, 1, "tr")} m/s`, `crosswind ${num(g.crossMps, 1, "en")} m/s`), g.tempC === undefined ? "" : `${Math.round(g.tempC)} °C`, g.kit];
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
      entry.append(note, remove);
      box.append(entry);
    }
    if (log.length > limit) box.append(btn(say("Daha eskiler", "Older groups"), () => ((limit += SHOWN), draw()), "quiet no-print"));
  };
  draw();
  return box;
}
