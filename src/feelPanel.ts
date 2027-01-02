/** F4: every number of the shot's feel on a slider, while the game runs. For the owner, not for players. */

import { applyFeel, FEEL_RANGE, SHOT_FEEL, type ShotFeel } from "./data/shotFeel";

const KEY = "zerobook.feel";
const FIRST = { ...SHOT_FEEL };

try {
  applyFeel(JSON.parse(localStorage.getItem(KEY) ?? "null"));
} catch {
  // A broken save only means the plain numbers.
}

const NAMES: Record<keyof ShotFeel, [tr: string, en: string]> = {
  minVisualFlight: ["Yavaş uçuşun en kısa süresi, s", "Shortest slowed flight, s"],
  presenterDelay: ["Merminin görünmeden önceki bekleme, s", "Wait before the bullet shows, s"],
  recoilPeakMoa: ["Tepmenin tepesi, MOA", "Top of the recoil, MOA"],
  recoilStiffness: ["Tepme yayı", "Recoil spring"],
  eyeShadowMax: ["Göz gölgesi, çapın payı", "Eye shadow, share of the glass"],
  eyeShadowS: ["Göz gölgesi süresi, s", "Eye shadow, s"],
  trainingUpToM: ["Buraya kadar yavaş oynar, m", "Slowed up to here, m"],
  haloRatio: ["İzin parlaması, çapın payı", "Glow, share of the glass"],
  coreRatio: ["İzin çekirdeği, parlamanın payı", "Core, share of the glow"],
  tail: ["Kuyruk, uçuşun payı", "Tail, share of the flight"],
  pathLingerS: ["Yolun kalma süresi, s", "Path stays, s"],
  hitWordsS: ["Vuruş yazısı kalır, s", "Words beside the hit stay, s"],
  paperRippleS: ["Kâğıdın titremesi, s", "Shiver of the sheet, s"],
  highlightS: ["Son deliğin halkası, s", "Ring on the last hole, s"],
  cardDelayS: ["Kartın gecikmesi, s", "Card comes after, s"],
  cardAutoCloseS: ["Kartın kalma süresi, s", "Card stays, s"],
  shotsBeforeCorrection: ["Düzeltmeden önce atış", "Shots before a correction"],
  zeroToleranceMoa: ["Sıfır sayılan sapma, MOA", "Counts as zeroed, MOA"],
  tightGroupMoa: ["Dar sayılan grup, MOA", "Counts as tight, MOA"],
  replayS: ["Yavaş izleme süresi, s", "Slow replay, s"],
  stopLight: ["Kâğıtta duruş, kare", "Stop on paper, frames"],
  stopNormal: ["Çelikte duruş, kare", "Stop on steel, frames"],
  stopHeavy: ["Tam ortada ve avda duruş, kare", "Stop on a centre or an animal, frames"],
  tremblePx: ["Duruşta titreme, piksel", "Tremble at the stop, pixels"],
  knockTrauma: ["Küçük darbenin sarsıntısı", "Shake of a knock"],
  blastTrauma: ["Namlu patlamasının sarsıntısı", "Shake of a blast"],
  traumaPerS: ["Sarsıntı saniyede azalır", "Shake dies down, per second"],
  shakeDeg: ["En büyük sarsıntı, derece", "Largest shake, degrees"],
  lensStillDeg: ["Duran kameranın açısı, derece", "Lens standing still, degrees"],
  lensFastDeg: ["Tam hızda kameranın açısı, derece", "Lens at full speed, degrees"],
  lensS: ["Açının değişme süresi, s", "Lens takes, s"],
};

let panel: HTMLElement | null = null;

export function toggleFeelPanel(lang: "tr" | "en"): void {
  if (panel) {
    panel.remove();
    panel = null;
    return;
  }
  const at = lang === "tr" ? 0 : 1;
  panel = document.createElement("aside");
  panel.className = "feel-panel";
  const title = document.createElement("h2");
  title.textContent = ["Atış hissi (F4)", "Shot feel (F4)"][at];
  panel.append(title);
  for (const key of Object.keys(NAMES) as (keyof ShotFeel)[]) {
    const [min, max, step] = FEEL_RANGE[key];
    const row = document.createElement("label");
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: String(min), max: String(max), step: String(step), value: String(SHOT_FEEL[key]) });
    input.dataset.feel = key;
    const out = document.createElement("output");
    const show = () => (out.textContent = String(SHOT_FEEL[key]));
    input.addEventListener("input", () => {
      SHOT_FEEL[key] = Number(input.value);
      localStorage.setItem(KEY, JSON.stringify(SHOT_FEEL));
      show();
    });
    show();
    row.append(NAMES[key][at], input, out);
    panel.append(row);
  }
  const back = document.createElement("button");
  back.type = "button";
  back.className = "btn quiet";
  back.textContent = ["Baştaki sayılar", "First numbers"][at];
  back.addEventListener("click", () => {
    Object.assign(SHOT_FEEL, FIRST);
    localStorage.removeItem(KEY);
    toggleFeelPanel(lang);
    toggleFeelPanel(lang);
  });
  panel.append(back);
  document.body.append(panel);
}
