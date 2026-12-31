/** Turret by numbers: type clicks, MOA or MRAD, see what it rounds to and where the next bullet should land. */

import { clickSizeM, moaToRadians, mradToRadians, type UnitSystem } from "./ballistics/units";
import { btn, choiceRow, el, text } from "./dom";
import { length, num } from "./game/hitReport";

export type DialUnit = "click" | "MOA" | "MRAD";

export interface DialNow {
  up: number;
  right: number;
  unit: "MOA" | "MRAD";
  clickValue: number;
  rangeM: number;
  /** Centre of the holes on this dial, from the target centre. Null before the first shot. */
  group: { xM: number; yM: number } | null;
}

/** Whole clicks for an asked angle, and the angle those clicks miss it by, in the unit asked. */
export function clicksFor(value: number, asked: DialUnit, unit: "MOA" | "MRAD", clickValue: number): { clicks: number; left: number } {
  if (asked === "click") return { clicks: Math.round(value), left: value - Math.round(value) };
  const rad = (v: number, u: "MOA" | "MRAD") => (u === "MOA" ? moaToRadians(v) : mradToRadians(v));
  const one = rad(clickValue, unit);
  const clicks = Math.round(rad(value, asked) / one);
  return { clicks, left: value - (clicks * one) / rad(1, asked) };
}

export function dialDesk(host: { lang: "tr" | "en"; units: UnitSystem; now: () => DialNow; apply: (up: number, right: number) => void; focus?: "up" | "right" }): HTMLElement[] {
  const { lang } = host;
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const start = host.now();
  let asked: DialUnit = "click";
  const field = (label: string, name: "up" | "right", value: number) => {
    const row = el("label", "setting-row");
    const input = document.createElement("input");
    Object.assign(input, { type: "text", inputMode: "decimal", name, value: String(value), autocomplete: "off" });
    row.append(document.createTextNode(label), input);
    input.addEventListener("input", paint);
    input.addEventListener("keydown", (e) => e.key === "Enter" && apply());
    return { row, input };
  };
  const up = field(say("Yükseklik (+ yukarı)", "Elevation (+ up)"), "up", start.up);
  const right = field(say("Yan (+ sağ)", "Windage (+ right)"), "right", start.right);
  const read = (input: HTMLInputElement) => (input.value.trim() === "" ? NaN : Number(input.value.replace(",", ".").replace("−", "-")));
  const out = el("div", "dial-preview");
  const go = btn("", () => apply());

  function want() {
    const now = host.now();
    const [u, r] = [read(up.input), read(right.input)];
    if (!Number.isFinite(u) || !Number.isFinite(r)) return null;
    return { now, up: clicksFor(u, asked, now.unit, now.clickValue), right: clicksFor(r, asked, now.unit, now.clickValue) };
  }
  function paint() {
    const w = want();
    go.disabled = !w;
    if (!w) return void out.replaceChildren(text("p", "note", say("İki kutuya da sayı yaz.", "Put a number in both boxes.")));
    const { now } = w;
    const sign = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");
    const lines = [
      text("p", "solve-main", `${sign(now.up)} → ${sign(w.up.clicks)} · ${sign(now.right)} → ${sign(w.right.clicks)}`),
      text("p", "note", say("Yükseklik ve yan, sıfırdan sayılan tık.", "Elevation and windage, in clicks from zero.")),
    ];
    const left = Math.max(Math.abs(w.up.left), Math.abs(w.right.left));
    if (asked !== "click" && left > 0.0005) lines.push(text("p", "note", say(`Tam tıka yuvarlandı. Fark en çok ${num(left, 2, lang)} ${asked}, bu mesafede ${length((left * clickSizeM(asked, 1, now.rangeM)), host.units, lang)}.`, `Rounded to whole clicks. The difference is ${num(left, 2, lang)} ${asked} at most, ${length(left * clickSizeM(asked, 1, now.rangeM), host.units, lang)} at this distance.`)));
    const size = clickSizeM(now.unit, now.clickValue, now.rangeM);
    const [dx, dy] = [(w.right.clicks - now.right) * size, (w.up.clicks - now.up) * size];
    const place = (x: number, y: number) => `${length(Math.abs(y), host.units, lang)} ${y >= 0 ? say("yukarı", "high") : say("aşağı", "low")}, ${length(Math.abs(x), host.units, lang)} ${x >= 0 ? say("sağ", "right") : say("sol", "left")}`;
    if (dx || dy)
      lines.push(
        now.group
          ? text("p", "", `${say("Beklenen grup ortası", "Expected group centre")}: ${place(now.group.xM + dx, now.group.yM + dy)}`)
          : text("p", "", `${say("Vuruş şu kadar kayar", "The hit moves")}: ${place(dx, dy)}`),
      );
    out.replaceChildren(...lines);
  }
  function apply() {
    const w = want();
    if (w) host.apply(w.up.clicks - w.now.up, w.right.clicks - w.now.right);
  }
  go.textContent = say("Kuleye uygula", "Dial it");
  const unitRow = choiceRow(say("Birim", "Unit"), [["click", say("tık", "clicks")], ["MOA", "MOA"], ["MRAD", "MRAD"]], asked, (v) => {
    const w = want();
    asked = v as DialUnit;
    // The same setting, said in the new unit.
    if (w) {
      const one = asked === "click" ? 1 : clickSizeM(w.now.unit, w.now.clickValue, 100) / clickSizeM(asked, 1, 100);
      const show = (c: number) => String(Math.round(c * one * 100) / 100).replace(".", lang === "tr" ? "," : ".");
      up.input.value = show(w.up.clicks);
      right.input.value = show(w.right.clicks);
    }
    paint();
  });
  paint();
  if (host.focus) queueMicrotask(() => requestAnimationFrame(() => (host.focus === "right" ? right : up).input.select()));
  return [unitRow, up.row, right.row, out, go];
}
