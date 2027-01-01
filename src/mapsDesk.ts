/** Choosing where to shoot: a picture taken in the game, how far it goes and what the air is like. */
import { el, text } from "./dom";
import { num } from "./game/hitReport";
import { tempText, windText } from "./game/readouts";
import { formatRangeM } from "./ballistics/units";
import type { SavedState } from "./data/schema";
import { openMaps, type MapId } from "./data/maps";
import { isPack } from "./data/packs";

export interface MapsHost {
  lang: () => "tr" | "en";
  units: () => SavedState["units"];
  now: () => MapId;
  pick: (id: MapId) => void;
}

/** Also the picture behind the loading bar. */
export const mapPicture = (id: string) => `./range/maps/${isPack(id) ? "club" : id}.webp`;

export function mapsPage(host: MapsHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const page = el("main", "page");
  const grid = el("div", "map-grid");
  for (const m of openMaps()) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "map-card";
    card.dataset.map = m.id;
    const here = m.id === host.now();
    card.setAttribute("aria-pressed", String(here));
    const picture = Object.assign(new Image(480, 300), { src: mapPicture(m.id), alt: "", hidden: isPack(m.id), loading: "lazy" as const, decoding: "async" as const });
    const facts = el("dl", "facts");
    const reach = [m.distancesM[0], m.distancesM[m.distancesM.length - 1]].map((d) => formatRangeM(d, host.units()));
    const still = m.id === "tunnel";
    for (const [k, v] of [
      [say("Mesafe", "Distance"), `${reach[0]} – ${reach[1]}`],
      [say("Rakım", "Altitude"), `${num(m.altitudeM, 0, lang)} m`],
      [say("Öğle havası", "At noon"), tempText(m.temperatureC[1])],
      [say("Rüzgâr", "Wind"), still ? say("yok", "none") : windText(m.defaultWindMps, lang)],
    ]) facts.append(text("dt", "", k), text("dd", "", v));
    card.append(picture, text("strong", "", m.name[lang] + (here ? say(" · şu an burada", " · you are here") : "")), text("span", "", m.blurb[lang]), facts);
    card.addEventListener("click", () => host.pick(m.id));
    grid.append(card);
  }
  page.append(text("h1", "", say("Poligonlar", "Ranges")), grid);
  return page;
}
