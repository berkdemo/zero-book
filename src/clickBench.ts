/** The lesson about the size of a click: a turret that turns and two sheets on which the hit walks with it. */
import { btn, el, text } from "./dom";
import { clickSizeM } from "./ballistics/units";
import { length } from "./game/hitReport";
import type { SavedState } from "./data/schema";

const SHEETS = [50, 100];
/** Half a sheet, in centimetres. */
const HALF = 6;

export interface ClickBench {
  box: HTMLElement;
  /** Clicks turned since the lesson began, up is plus. */
  show: (clicks: number) => void;
}

export function clickBench(host: { lang: "tr" | "en"; units: SavedState["units"]; unit: "MOA" | "MRAD"; clickValue: number; dial: (clicks: number) => void }): ClickBench {
  const say = (tr: string, en: string) => (host.lang === "tr" ? tr : en);
  const box = el("section", "click-bench");
  const turret = Object.assign(document.createElement("canvas"), { className: "cutaway", id: "turret-cut" });
  turret.setAttribute("role", "img");
  turret.setAttribute("aria-label", say("Dürbünün yükseklik kulesi", "The elevation turret of the scope"));
  const sheets = el("div", "click-sheets");
  const live = text("p", "click-line", "");
  live.setAttribute("aria-live", "polite");
  const marks = SHEETS.map((m) => {
    const sheet = el("figure", "");
    const grid = Array.from({ length: HALF * 2 + 1 }, (_, i) => `<path class="${i === HALF ? "axis" : ""}" d="M${i - HALF} ${-HALF}V${HALF}M${-HALF} ${i - HALF}H${HALF}"/>`).join("");
    sheet.innerHTML = `<svg viewBox="${-HALF - 0.1} ${-HALF - 0.1} ${HALF * 2 + 0.2} ${HALF * 2 + 0.2}" aria-hidden="true">${grid}<path class="way" d=""/><circle r=".3"/></svg><figcaption></figcaption>`;
    sheets.append(sheet);
    return { m, hit: sheet.querySelector("circle")!, way: sheet.querySelector(".way")!, words: sheet.querySelector("figcaption")! };
  });
  const row = el("div", "row");
  row.append(btn(say("1 tık yukarı", "1 click up"), () => host.dial(1)), btn(say("1 tık aşağı", "1 click down"), () => host.dial(-1), "quiet"));
  box.append(turret, row, live, sheets, text("p", "note", say("Her kare 1 cm. Nokta, aynı tıkla vuruşun her kâğıtta nereye kaydığını gösterir.", "Each square is 1 cm. The dot shows where the same clicks move the hit on each sheet.")));
  const show = (clicks: number) => {
    const moved = (m: number) => clicks * clickSizeM(host.unit, host.clickValue, m);
    for (const { m, hit, way, words } of marks) {
      const y = Math.max(-HALF, Math.min(HALF, moved(m) * 100));
      hit.setAttribute("cy", (-y).toFixed(3));
      way.setAttribute("d", `M0 0V${(-y).toFixed(3)}`);
      words.textContent = `${m} m · ${length(Math.abs(moved(m)), host.units, host.lang)}`;
    }
    const n = Math.abs(clicks);
    live.textContent = n
      ? say(`${n} tık ${clicks > 0 ? "yukarı" : "aşağı"}: 50 m'de ${length(Math.abs(moved(50)), host.units, "tr")}, 100 m'de ${length(Math.abs(moved(100)), host.units, "tr")}.`, `${n} ${n === 1 ? "click" : "clicks"} ${clicks > 0 ? "up" : "down"}: ${length(Math.abs(moved(50)), host.units, "en")} at 50 m, ${length(Math.abs(moved(100)), host.units, "en")} at 100 m.`)
      : say("Kuleyi bir tık çevir, iki kâğıda bak.", "Turn the turret one click and look at both sheets.");
  };
  return { box, show };
}
