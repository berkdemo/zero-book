/** Two loads side by side, and the ballistic coefficient the player's own hits ask for. */

import { fitBc } from "./ballistics/fit";
import { dialRadians, sampleAtRange, trajectoryFromZero, type LoadSpec, type ZeroedShot } from "./ballistics/solver";
import { formatRangeM, type UnitSystem } from "./ballistics/units";
import { btn, choiceRow, el, text } from "./dom";
import { length, num } from "./game/hitReport";

type Lang = "tr" | "en";
export interface NamedLoad {
  id: string;
  name: string;
  load: LoadSpec;
}

export interface LoadRow {
  rangeM: number;
  dropM: [number, number];
  driftM: [number, number];
}

/** Drop against the line of sight and drift in a steady crosswind, each load on its own zero at the same distance. */
export function compareLoads(shot: ZeroedShot, a: LoadSpec, b: LoadSpec, crossMps: number, farM: number, stepM = 25): LoadRow[] {
  const path = (load: LoadSpec, z: number) => trajectoryFromZero({ ...shot, load, windAt: undefined, windMps: { x: 0, y: 0, z }, dialElevationRad: 0, dialWindageRad: 0 }, farM + 2).samples;
  const [ca, cb, wa, wb] = [path(a, 0), path(b, 0), path(a, crossMps), path(b, crossMps)];
  return Array.from({ length: Math.floor(farM / stepM) + 1 }, (_, i) => {
    const rangeM = i * stepM;
    const at = (s: typeof ca) => sampleAtRange(s, rangeM);
    return { rangeM, dropM: [at(ca).y, at(cb).y], driftM: [at(wa).z - at(ca).z, at(wb).z - at(cb).z] };
  });
}

const NS = "http://www.w3.org/2000/svg";
const svg = (tag: string, attrs: Record<string, string | number>, words?: string) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (words !== undefined) n.textContent = words;
  return n;
};

function chart(title: string, rows: LoadRow[], pick: "dropM" | "driftM", names: [string, string], units: UnitSystem, lang: Lang): HTMLElement {
  const box = el("figure", "load-chart");
  const [w, h, left, right, top, bottom] = [360, 150, 44, 8, 8, 20];
  const all = rows.flatMap((r) => r[pick]);
  const [lo, hi] = [Math.min(0, ...all), Math.max(0, ...all)];
  const far = rows[rows.length - 1].rangeM;
  const x = (m: number) => left + ((w - left - right) * m) / far;
  const y = (v: number) => top + ((h - top - bottom) * (hi - v)) / Math.max(1e-6, hi - lo);
  const plot = svg("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": `${title}. ${names.map((n, i) => `${n}: ${length(rows[rows.length - 1][pick][i], units, lang)}`).join(", ")} (${formatRangeM(far, units)})` });
  for (const v of [hi, (hi + lo) / 2, lo]) {
    plot.append(svg("line", { x1: left, x2: w - right, y1: y(v), y2: y(v), class: "grid-line" }), svg("text", { x: left - 5, y: y(v) + 4, "text-anchor": "end" }, `${v < -0.0005 ? "−" : ""}${length(v, units, lang, 0).replace(/ \D+$/, "")}`));
  }
  for (const m of [0, far / 2, far]) plot.append(svg("text", { x: x(m), y: h - 5, "text-anchor": m === 0 ? "start" : m === far ? "end" : "middle" }, formatRangeM(m, units)));
  names.forEach((_, i) => plot.append(svg("polyline", { class: `load-line load-${i}`, points: rows.map((r) => `${x(r.rangeM)},${y(r[pick][i])}`).join(" ") })));
  const rule = svg("line", { y1: top, y2: h - bottom, class: "grid-line", visibility: "hidden" });
  const dots = names.map((_, i) => svg("circle", { r: 4.5, class: `load-dot load-${i}`, visibility: "hidden" }));
  plot.append(rule, ...dots);
  const tip = text("figcaption", "note", title);
  plot.addEventListener("pointermove", (e) => {
    const r = (plot as SVGSVGElement).getBoundingClientRect();
    const at = ((((e as PointerEvent).clientX - r.left) / r.width) * w - left) / (w - left - right);
    const row = rows[Math.max(0, Math.min(rows.length - 1, Math.round(at * (rows.length - 1))))];
    for (const [k, v] of [["x1", x(row.rangeM)], ["x2", x(row.rangeM)], ["visibility", "visible"]] as const) rule.setAttribute(k, String(v));
    dots.forEach((d, i) => {
      d.setAttribute("cx", String(x(row.rangeM)));
      d.setAttribute("cy", String(y(row[pick][i])));
      d.setAttribute("visibility", "visible");
    });
    tip.textContent = `${formatRangeM(row.rangeM, units)}: ${row[pick].map((v) => `${v < -0.0005 ? "−" : ""}${length(v, units, lang)}`).join(" / ")}`;
  });
  plot.addEventListener("pointerleave", () => {
    for (const n of [rule, ...dots]) n.setAttribute("visibility", "hidden");
    tip.textContent = title;
  });
  box.append(plot, tip);
  return box;
}

export function comparison(host: { lang: Lang; units: UnitSystem; shot: () => ZeroedShot; loads: NamedLoad[]; current: string }): HTMLElement {
  const { lang, units, loads } = host;
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const box = el("details", "load-compare");
  box.append(text("summary", "", say("İki mermiyi karşılaştır", "Compare two loads")));
  if (loads.length < 2) {
    box.append(text("p", "note", say("Listede bu tüfeğin kalibresinde tek mermi var.", "The list has only one load in this rifle's calibre.")));
    return box;
  }
  let a = loads.find((l) => l.id === host.current) ?? loads[0];
  let b = loads.find((l) => l !== a)!;
  let far = 400;
  const out = el("div", "load-out");
  const draw = () => {
    if (!(box as HTMLDetailsElement).open) return;
    const rows = compareLoads(host.shot(), a.load, b.load, 4, far);
    const names: [string, string] = [a.name, b.name];
    const legend = el("p", "load-legend");
    names.forEach((n, i) => {
      const item = el("span", "");
      item.append(el("i", `load-key load-${i}`), document.createTextNode(`${i + 1}. ${n}`));
      legend.append(item);
    });
    const table = document.createElement("table");
    table.className = "sheet-table";
    const every = far <= 400 ? 100 : 200;
    const cell = (v: number) => `${v < -0.0005 ? "−" : ""}${length(v, units, lang)}`;
    table.innerHTML = `<thead><tr><th>m</th><th>${say("Düşüş", "Drop")} 1</th><th>${say("Düşüş", "Drop")} 2</th><th>${say("Kayma", "Drift")} 1</th><th>${say("Kayma", "Drift")} 2</th></tr></thead><tbody>${rows
      .filter((r) => r.rangeM && r.rangeM % every === 0)
      .map((r) => `<tr><th>${r.rangeM}</th>${[...r.dropM, ...r.driftM].map((v) => `<td>${cell(v)}</td>`).join("")}</tr>`)
      .join("")}</tbody>`;
    out.replaceChildren(legend, chart(say(`Nişan hattından düşüş (${units === "metric" ? "cm" : "inç"})`, `Drop from the line of sight (${units === "metric" ? "cm" : "in"})`), rows, "dropM", names, units, lang), chart(say(`4 m/s yan rüzgârda kayma (${units === "metric" ? "cm" : "inç"})`, `Drift in a 4 m/s crosswind (${units === "metric" ? "cm" : "in"})`), rows, "driftM", names, units, lang), table);
  };
  const list = loads.map((l) => [l.id, l.name] as [string, string]);
  box.append(
    choiceRow("1", list, a.id, (v) => ((a = loads.find((l) => l.id === v)!), draw())),
    choiceRow("2", list, b.id, (v) => ((b = loads.find((l) => l.id === v)!), draw())),
    choiceRow(say("En uzak", "Farthest"), [300, 400, 600, 800, 1000].map((m) => [String(m), `${m} m`]), String(far), (v) => ((far = Number(v)), draw())),
    out,
    text("p", "note", say("İki mermi de aynı mesafede kendi sıfırıyla. Kutu hızları ve şu anki hava kullanılır.", "Each load has its own zero at the same distance. Box velocities and the present air are used.")),
  );
  box.addEventListener("toggle", draw);
  return box;
}

/** Two or more distances with the clicks that hit there. */
export function bcTruing(host: { lang: Lang; units: UnitSystem; shot: () => ZeroedShot; scope: { unit: "MOA" | "MRAD"; clickValue: number }; apply: (bc: number) => void }): HTMLElement {
  const { lang } = host;
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const box = el("details", "bc-truing");
  box.append(text("summary", "", say("İki mesafede vurduysan BC’yi bul", "Hits at two distances: find the BC")));
  const rows = el("div", "bc-rows");
  const add = () => {
    const row = el("div", "bc-row");
    for (const [name, label] of [["m", say("mesafe, m", "distance, m")], ["c", say("ortaya vuran tık", "clicks that hit")]] as const) {
      const input = document.createElement("input");
      Object.assign(input, { type: "text", inputMode: "decimal", name, placeholder: label });
      input.setAttribute("aria-label", label);
      row.append(input);
    }
    rows.append(row);
  };
  add();
  add();
  const read = (n: Element | null) => Number((n as HTMLInputElement).value.replace(",", ".") || NaN);
  const out = text("p", "note", say("BC, merminin havayı ne kadar iyi yardığıdır. En az iki uzak mesafe gerekir.", "The BC says how well the bullet slips through air. It takes at least two far distances."));
  let found: number | null = null;
  const use = btn(say("Bu BC’yi kullan", "Use this BC"), () => found && host.apply(found), "quiet");
  use.hidden = true;
  const go = btn(say("Hesapla", "Work it out"), () => {
    use.hidden = true;
    const shot = host.shot();
    const seen = [...rows.children].map((r) => ({ rangeM: read(r.children[0]), clicks: read(r.children[1]) })).filter((r) => Number.isFinite(r.rangeM) && Number.isFinite(r.clicks));
    const far = seen.filter((s) => s.rangeM >= shot.zeroRangeM * 1.5 && s.rangeM <= 2000);
    // With these clicks the bullet hits centre, so without them it lands that much lower.
    const fit = fitBc(shot, far.map((s) => ({ rangeM: s.rangeM, yM: -Math.tan(dialRadians(host.scope.unit, host.scope.clickValue, s.clicks)) * s.rangeM })));
    if (!fit) return void (out.textContent = say(`Sıfırın en az bir buçuk katı uzakta iki ayrı mesafe yaz (${Math.round(shot.zeroRangeM * 1.5)} m ve ötesi).`, `Enter two different distances at least one and a half times the zero (${Math.round(shot.zeroRangeM * 1.5)} m or more).`));
    const edge = Math.abs(fit.bc / shot.load.bc - 1) > 0.28;
    out.textContent = edge
      ? say("Bu tıklar makul bir BC vermiyor. Mesafeleri ve önce namlu hızını kontrol et.", "These clicks give no believable BC. Check the distances, and the muzzle velocity first.")
      : say(`BC ${num(fit.bc, 3, lang)} (şimdi ${num(shot.load.bc, 3, lang)}). En kötü mesafede kalan fark ${length(fit.worstM, host.units, lang)}.`, `BC ${num(fit.bc, 3, lang)} (now ${num(shot.load.bc, 3, lang)}). Left over at the worst distance: ${length(fit.worstM, host.units, lang)}.`);
    found = edge ? null : Math.round(fit.bc * 1000) / 1000;
    use.hidden = edge;
  }, "quiet");
  box.append(rows, btn(say("Mesafe ekle", "Add a distance"), add, "quiet"), go, out, use);
  return box;
}
