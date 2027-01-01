/** One finished match again: your holes, ring and clock of each, and the flight of the one you pick. Loaded when it is opened. */
import type { UnitSystem } from "./ballistics/units";
import { btn, el, text } from "./dom";
import { buildFlight, flightAt, type Flight } from "./game/flight";
import { num, placeLine } from "./game/hitReport";
import { scoreRing } from "./game/scoring";
import { matchSolve, matchTarget, type MatchKit, type MatchSettings, type ShotIn } from "./net/match";
import { drawFlight } from "./render/flightDiagram";

export interface OldMatch {
  settings: MatchSettings;
  seed: number;
  shots: { xM: number; yM: number; value: number }[];
  /** What the server was sent for each shot. Matches older than that record have none. */
  inputs: { kit: MatchKit; sent: (ShotIn & { at: number })[] } | null;
}

/** The flight the server flew, ending in the hole it gave. */
export function oldFlight(m: OldMatch, i: number): Flight | null {
  const sent = m.inputs?.sent[i];
  if (!sent || !m.shots[i]) return null;
  const { shot, profile } = matchSolve(m.settings, m.inputs!.kit, m.seed, sent.at, sent);
  return buildFlight(shot, m.settings.distanceM, profile.bulletWeightGr, { xM: sent.aimX, yM: sent.aimY }, m.shots[i]);
}

/** The bullet crosses the drawing in this long, whatever the distance. */
const SHOW_MS = 2500;

export function matchReplay(m: OldMatch, lang: "tr" | "en", units: UnitSystem): HTMLElement {
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const face = matchTarget(m.settings);
  const box = el("div", "match-replay");
  const sheet = el("div", "");
  const list = el("ol", "board");
  const told = text("p", "muted", "");
  const views = (["side", "top"] as const).map((view) => ({ view, canvas: document.createElement("canvas") }));
  let run = 0;
  const paint = (f: Flight, upTo: number) =>
    views.forEach(({ view, canvas }) => drawFlight(canvas, f, { view, lang, units, paper: { w: face.widthM, h: face.heightM }, upTo }));
  const pick = (i: number, play: boolean) => {
    const mine = ++run;
    sheet.replaceChildren(sheetOf(m, i));
    [...list.children].forEach((li, n) => li.classList.toggle("chosen", n === i));
    const f = oldFlight(m, i);
    views.forEach(({ canvas }) => (canvas.hidden = !f));
    told.textContent = !f
      ? say("Bu maçta atışların uçuşu saklanmamış. Yalnız delikler var.", "This match kept no flights, only the holes.")
      : say(
        `${i + 1}. atış: ${num(f.timeS, 2, lang)} saniyede ulaştı, hedefte ${Math.round(f.impactMps)} m/s. Çizim yavaşlatılmıştır.`,
        `Shot ${i + 1}: it took ${num(f.timeS, 2, lang)} seconds and arrived at ${Math.round(f.impactMps)} m/s. The drawing is slowed down.`,
      );
    if (!f) return;
    const from = performance.now();
    const step = (now: number) => {
      if (mine !== run) return;
      const share = play ? Math.min(1, Math.max(0, now - from) / SHOW_MS) : 1;
      paint(f, share < 1 ? flightAt(f, f.timeS * share).x : f.rangeM);
      // Left the page: stop.
      if (share < 1 && box.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  m.shots.forEach((s, i) => {
    const { clock } = scoreRing(s.xM, s.yM, face.rings, 0);
    const what = m.settings.mode === "steel" ? (s.value ? say("isabet", "hit") : say("ıska", "miss")) : s.value ? say(`${s.value} halka`, `ring ${s.value}`) : say("halka dışı", "no ring");
    const li = text("li", "", `${what} · ${say(`saat ${clock}`, `${clock} o'clock`)} · ${placeLine(s, units, lang)} `);
    li.append(btn(say("İzle", "Watch"), () => pick(i, true), "quiet"));
    list.append(li);
  });
  box.append(sheet, list, ...views.map((v) => v.canvas), told);
  if (m.shots.length) pick(m.shots.length - 1, false);
  return box;
}

function sheetOf(m: OldMatch, chosen: number): SVGElement {
  const face = matchTarget(m.settings);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const far = Math.max(face.widthM / 2, face.heightM / 2, ...m.shots.map((s) => Math.max(Math.abs(s.xM), Math.abs(s.yM)) * 1.1));
  svg.setAttribute("viewBox", `${-far} ${-far} ${2 * far} ${2 * far}`);
  svg.setAttribute("class", "match-sheet");
  const line = `fill="none" stroke="currentColor" stroke-width="${far / 200}"`;
  const edge = face.round ? `<circle r="${face.widthM / 2}" ${line}/>` : `<rect x="${-face.widthM / 2}" y="${-face.heightM / 2}" width="${face.widthM}" height="${face.heightM}" ${line}/>`;
  const r = far / 32;
  svg.innerHTML = edge + face.rings.map((g) => `<circle r="${g.diameterM / 2}" ${line}/>`).join("")
    + m.shots.map((s, i) => `<circle cx="${s.xM}" cy="${-s.yM}" r="${r}" fill="${i === chosen ? "#b3271e" : "#6d6557"}"/><text x="${s.xM + r * 1.3}" y="${-s.yM - r * 0.6}" font-size="${far / 9}" fill="currentColor">${i + 1}</text>`).join("");
  return svg;
}
