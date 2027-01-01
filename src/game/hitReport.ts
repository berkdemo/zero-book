/** Plain words for one shot: where it went, why, and what to turn. */

import { SHOT_FEEL } from "../data/shotFeel";
import { formatLengthM, offsetToMoa, type UnitSystem } from "../ballistics/units";
import { extremeSpreadM, groupCentre } from "./dispersion";
import { clicksToCentre, type Flight } from "./flight";

type Lang = "tr" | "en";

/** Turkish uses a decimal comma. */
export function num(value: number, digits: number, lang: Lang): string {
  const text = Math.abs(Number(value.toFixed(digits))).toFixed(digits);
  return lang === "tr" ? text.replace(".", ",") : text;
}

export function length(metres: number, units: UnitSystem, lang: Lang, digits = 1): string {
  const text = formatLengthM(Math.abs(metres), units, digits);
  return lang === "tr" ? text.replace(".", ",") : text;
}

const SIDES = {
  tr: ["yukarı", "sağ-üst", "sağ", "sağ-alt", "alt", "sol-alt", "sol", "sol-üst"],
  en: ["high", "high right", "right", "low right", "low", "low left", "left", "high left"],
};

export function sideWord(xM: number, yM: number, lang: Lang): string {
  return SIDES[lang][Math.round((Math.atan2(xM, yM) * 4) / Math.PI + 8) % 8];
}

export function placeLine(hit: { xM: number; yM: number }, units: UnitSystem, lang: Lang): string {
  const off = Math.hypot(hit.xM, hit.yM);
  if (off < 0.004) return lang === "tr" ? "tam merkez" : "dead centre";
  const far = length(off, units, lang);
  return lang === "tr" ? `merkezden ${far} ${sideWord(hit.xM, hit.yM, lang)}` : `${far} ${sideWord(hit.xM, hit.yM, lang)} of centre`;
}

/** A miss as two plain distances: "112,0 cm yukarı, 155,0 cm sağ". */
export function missLine(hit: { xM: number; yM: number }, units: UnitSystem, lang: Lang): string {
  const tr = lang === "tr";
  const parts: string[] = [];
  if (Math.abs(hit.yM) >= 0.005) parts.push(`${length(hit.yM, units, lang, 0)} ${hit.yM > 0 ? (tr ? "yukarı" : "high") : tr ? "aşağı" : "low"}`);
  if (Math.abs(hit.xM) >= 0.005) parts.push(`${length(hit.xM, units, lang, 0)} ${hit.xM > 0 ? (tr ? "sağ" : "right") : tr ? "sol" : "left"}`);
  return parts.join(", ");
}

/** Size, centre and count of a group. Null until there are three holes. */
export function groupLine(shots: { xM: number; yM: number }[], rangeM: number, units: UnitSystem, lang: Lang): string | null {
  if (shots.length < 3) return null;
  const tr = lang === "tr";
  const size = extremeSpreadM(shots);
  const centre = groupCentre(shots);
  const mean = shots.reduce((sum, s) => sum + Math.hypot(s.xM - centre.xM, s.yM - centre.yM), 0) / shots.length;
  const where = Math.hypot(centre.xM, centre.yM) < 0.004 ? (tr ? "tam merkez" : "dead centre") : missLineFine(centre, units, lang);
  return tr
    ? `${shots.length} atış: en geniş ${length(size, units, lang)} (${num(offsetToMoa(size, rangeM), 1, lang)} MOA), ortalama yarıçap ${length(mean, units, lang)}. Grup ortası ${where}.`
    : `${shots.length} shots: widest ${length(size, units, lang)} (${num(offsetToMoa(size, rangeM), 1, lang)} MOA), mean radius ${length(mean, units, lang)}. Centre ${where}.`;
}

function missLineFine(at: { xM: number; yM: number }, units: UnitSystem, lang: Lang): string {
  return `${length(Math.hypot(at.xM, at.yM), units, lang)} ${sideWord(at.xM, at.yM, lang)}`;
}

/** The two biggest parts of the miss, biggest first. Parts under a fifth of the miss are not worth words. */
export function reasons(f: Flight, zeroM: number | null, units: UnitSystem, lang: Lang): string[] {
  const tr = lang === "tr";
  const end = f.points[f.points.length - 1];
  const off = Math.hypot(end.z, end.y);
  const cm = (m: number) => length(m, units, lang);
  const rest = { x: f.hit.xM - f.aim.xM - f.driftM, y: f.hit.yM - f.aim.yM - f.dropM };
  const zeroed = zeroM != null;
  const parts: { size: number; text: string }[] = [
    {
      size: Math.hypot(f.aim.xM, f.aim.yM),
      text: tr
        ? `Tetik kırılırken artı merkezden ${cm(Math.hypot(f.aim.xM, f.aim.yM))} ${sideWord(f.aim.xM, f.aim.yM, lang)} taraftaydı.`
        : `The reticle was ${cm(Math.hypot(f.aim.xM, f.aim.yM))} ${sideWord(f.aim.xM, f.aim.yM, lang)} of centre at the break.`,
    },
    {
      size: Math.abs(f.dropM),
      text: tr
        ? `Mermi nişan hattının ${cm(f.dropM)} ${f.dropM < 0 ? "altına indi" : "üstünden geçti"}: ${zeroed ? "kule bu mesafeye ayarlı değil" : "tüfek henüz sıfırlanmadı"}.`
        : `The bullet was ${cm(f.dropM)} ${f.dropM < 0 ? "under" : "over"} the line of sight: ${zeroed ? "the turret is not set for this distance" : "the rifle is not zeroed yet"}.`,
    },
    {
      size: Math.abs(f.driftM),
      text: tr ? `Rüzgâr mermiyi ${cm(f.driftM)} ${f.driftM > 0 ? "sağa" : "sola"} itti.` : `The wind pushed it ${cm(f.driftM)} ${f.driftM > 0 ? "right" : "left"}.`,
    },
    {
      size: Math.hypot(rest.x, rest.y),
      text: tr
        ? `${zeroed ? "Tetik ile tüfeğin kendi dağılımı" : "Sıfır ayarı, tetik ve dağılım"} ${cm(Math.hypot(rest.x, rest.y))} kaydırdı.`
        : `${zeroed ? "Trigger and the rifle's own spread" : "Zero, trigger and spread"} moved it ${cm(Math.hypot(rest.x, rest.y))}.`,
    },
  ];
  const floor = Math.max(0.004, off * 0.2);
  return parts
    .filter((p) => p.size >= floor)
    .sort((a, b) => b.size - a.size)
    .slice(0, 2)
    .map((p) => p.text);
}

export function clickWords(up: number, right: number, lang: Lang): string {
  const tr = lang === "tr";
  const parts: string[] = [];
  if (up) parts.push(tr ? `${Math.abs(up)} tık ${up > 0 ? "YUKARI" : "AŞAĞI"}` : `${Math.abs(up)} click${Math.abs(up) > 1 ? "s" : ""} ${up > 0 ? "UP" : "DOWN"}`);
  if (right) parts.push(tr ? `${Math.abs(right)} tık ${right > 0 ? "SAĞ" : "SOL"}` : `${Math.abs(right)} click${Math.abs(right) > 1 ? "s" : ""} ${right > 0 ? "RIGHT" : "LEFT"}`);
  return parts.length ? parts.join(", ") : tr ? "kuleye dokunma" : "leave the turrets";
}

export interface Advice {
  line: string;
  note: string;
}

/** The cross was not even on the target and the shot missed. No turret mends that, so clicks are not named. */
export function aimAdvice(aimM: { xM: number; yM: number }, units: UnitSystem, lang: Lang): Advice {
  const where = missLine(aimM, units, lang);
  return lang === "tr"
    ? { line: "Önce artıyı hedefe getir", note: `Ateş ettiğinde artının yeri, merkeze göre: ${where}. Kuleyi çevirmek bunu düzeltmez.` }
    : { line: "Bring the cross onto the target first", note: `When you fired, the cross was ${where} of the centre. Turning the turrets will not mend that.` };
}

/** What the group asks for, in one sentence. Null until there are enough holes to say. */
export function groupVerdict(shots: { xM: number; yM: number }[], rangeM: number, lang: Lang): string | null {
  if (shots.length < SHOT_FEEL.shotsBeforeCorrection) return null;
  const tr = lang === "tr";
  const centre = groupCentre(shots);
  if (offsetToMoa(extremeSpreadM(shots), rangeM) > SHOT_FEEL.tightGroupMoa) return tr ? "Grup geniş. Ayara dokunmadan önce atışı sabitle." : "Group is wide. Work on a steady shot before adjusting.";
  if (offsetToMoa(Math.hypot(centre.xM, centre.yM), rangeM) > SHOT_FEEL.zeroToleranceMoa) return tr ? "İyi grup. Şimdi merkeze taşı." : "Good group. Now move it to the centre.";
  return shots.length >= 5 ? (tr ? "Sıfırlandı." : "Zeroed.") : tr ? "Grup yerinde. Beş atışla doğrula." : "The group is where it belongs. Confirm it with five shots.";
}


/** `error` is the mean miss with the hold error already taken out, over `count` shots. */
export function advice(
  error: { xM: number; yM: number; heldOff: boolean },
  count: number,
  scope: { unit: "MOA" | "MRAD"; clickValue: number },
  rangeM: number,
  lang: Lang,
): Advice {
  const tr = lang === "tr";
  const { up, right } = clicksToCentre(error, scope.unit, scope.clickValue, rangeM);
  const words = clickWords(up, right, lang);
  const per = `(${num(scope.clickValue, 2, lang).replace(/0$/, "")} ${scope.unit}/${tr ? "tık" : "click"})`;
  const held = error.heldOff ? (tr ? " Nişan payı çıkarıldı." : " The hold error is left out.") : "";
  // One hole says too little about the zero.
  const needed = SHOT_FEEL.shotsBeforeCorrection;
  if (count >= needed) {
    return {
      line: `${tr ? "Düzeltme" : "Correction"}: ${words} ${per}`,
      note: (tr ? `${count} atışın ortasına göre.` : `From the centre of ${count} shots.`) + held,
    };
  }
  const left = needed - count;
  return {
    line: `${tr ? "Bu deliğe göre" : "For this hole"}: ${words} ${per}`,
    note: (tr ? `Henüz çevirme. ${left} atış daha at, gruba göre çevir.` : `Do not turn yet. Fire ${left} more and correct the group.`) + held,
  };
}
