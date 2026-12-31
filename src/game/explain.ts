import { clickSizeM, formatLengthM, formatRangeM, offsetToMoa, type UnitSystem } from "../ballistics/units";
import { onFace, type TargetPaper } from "../data/targets";
import { groupCentre, turretError } from "./dispersion";
import { scoreRing } from "./scoring";

export interface ExplainShot {
  xM: number;
  yM: number;
  /** Where the reticle was at the break, from the target centre. */
  aimM?: { xM: number; yM: number };
}

export interface ExplainInput {
  lang: "tr" | "en";
  units: UnitSystem;
  rangeM: number;
  angularUnit: "MOA" | "MRAD";
  clickValue: number;
  target: TargetPaper;
  holeRadiusM: number;
  shots: ExplainShot[];
  groupSize: number;
  zeroDistanceM: number | null;
  /** Calm impact height from the current zero at this lane, metres. Null if unknown. */
  predictedYM: number | null;
  shooterMoa: number;
  breathMoving: boolean;
  triggerQuality: number;
  /** Where the reticle was at the break, metres from the target centre. */
  aimM?: { xM: number; yM: number };
}

export interface Explanation {
  short: string;
  detail: string;
  /** True when the group is long enough to dial. */
  dialNow: boolean;
}

function clicksFor(offsetM: number, input: ExplainInput): number {
  const size = clickSizeM(input.angularUnit, input.clickValue, input.rangeM);
  return size > 0 ? Math.round(offsetM / size) : 0;
}

function dialPhrase(elevClicks: number, windClicks: number, tr: boolean): string {
  const parts: string[] = [];
  if (elevClicks !== 0) parts.push(`${elevClicks > 0 ? "UP" : "DOWN"} ${Math.abs(elevClicks)}`);
  if (windClicks !== 0) parts.push(`${windClicks > 0 ? "RIGHT" : "LEFT"} ${Math.abs(windClicks)}`);
  if (!parts.length) return tr ? "kuleye dokunma, merkezde" : "hold, the centre is on the mark";
  return tr ? `${parts.join(", ")} çevir` : `dial ${parts.join(", ")}`;
}

function side(valueM: number, units: UnitSystem, pos: string, neg: string, tr: boolean): string {
  if (Math.abs(valueM) < 0.002) return tr ? "merkezde" : "on centre";
  const mag = formatLengthM(Math.abs(valueM), units);
  if (tr) return `${mag} ${valueM > 0 ? pos : neg}`;
  return `${mag} ${valueM > 0 ? pos : neg}`;
}

const SECTOR_TR = ["üstü", "sağ üstü", "sağı", "sağ altı", "altı", "sol altı", "solu", "sol üstü"];
const SECTOR_EN = ["high", "high right", "right", "low right", "low", "low left", "left", "high left"];
const RING_OF_TR: Record<number, string> = {
  10: "'un", 9: "'un", 8: "'in", 7: "'nin", 6: "'nın", 5: "'in", 4: "'ün", 3: "'ün", 2: "'nin", 1: "'in",
};

function ringPhrase(shot: ExplainShot, input: ExplainInput): string {
  const tr = input.lang === "tr";
  if (!input.target.rings.length) {
    const off =
      Math.abs(shot.xM) > input.target.widthM / 2 || Math.abs(shot.yM) > input.target.heightM / 2;
    if (off) return tr ? "Kâğıdın dışında" : "Off the paper";
    return tr ? "Kâğıtta" : "On paper";
  }
  if (!onFace(input.target, shot.xM, shot.yM)) return tr ? "Kâğıdın dışında" : "Off the paper";
  const call = scoreRing(shot.xM, shot.yM, input.target.rings, input.holeRadiusM);
  if (call.value <= 0) return tr ? "Halkaların dışında" : "Outside the rings";
  if (call.radiusM < 0.004) return tr ? `${call.value}, tam merkez` : `${call.value}, dead centre`;
  // Eight plain directions, clockwise from the top. "8'in sol altı" is how it is said on the range.
  const sector = Math.round(((Math.atan2(shot.xM, shot.yM) * 4) / Math.PI + 8) % 8) % 8;
  return tr ? `${call.value}${RING_OF_TR[call.value] ?? ""} ${SECTOR_TR[sector]}` : `${call.value}, ${SECTOR_EN[sector]}`;
}

function whyLow(input: ExplainInput, yM: number): string {
  const tr = input.lang === "tr";
  const range = formatRangeM(input.rangeM, input.units);
  if (input.zeroDistanceM == null) {
    const dir = yM >= 0 ? (tr ? "yüksek" : "high") : tr ? "alçak" : "low";
    return tr
      ? `Tüfeğin kayıtlı sıfırı yok. ${range} hattında ${dir} vuruş, namlu hattı ile dürbün hattının henüz bu mesafede kesişmediğini gösterir. Önce grubu bitir, sonra yüksekliği düzelt.`
      : `The rifle has no saved zero. A ${dir} hit at ${range} means the bore line and the sight line have not been brought together at this distance. Finish the group, then correct elevation.`;
  }
  if (Math.abs(input.zeroDistanceM - input.rangeM) > 1 && (input.predictedYM ?? 0) < -0.015 && yM < 0) {
    const zero = formatRangeM(input.zeroDistanceM, input.units);
    const drop = formatLengthM(Math.abs(input.predictedYM ?? 0), input.units);
    return tr
      ? `Tüfek ${zero} için sıfırlı, bu hat ${range}. Mermi bu mesafede nişan hattının altına düşer; sakin havada beklenen düşüş yaklaşık ${drop}. Yükseklik bu mesafe için çevrilmemiş. Kısa düşüşün sebebi bu yörüngedir, tek bir kötü tetik değil.`
      : `The rifle is zeroed at ${zero} and this lane is ${range}. At this distance the bullet is below the line of sight; the calm-air drop is about ${drop}. Elevation was not dialed for this distance. That trajectory is why it fell short, not one bad trigger press.`;
  }
  if (yM < -0.01) {
    return tr
      ? "Alçak vuruş: nişan merkezi kâğıdın üstünde kalmış, ya da yükseklik kulesi bu mesafe için eksik. Grup merkezi alçaktaysa UP çevir. Tek atışsa henüz çevirme."
      : "A low hit means the aim sat above the mark, or the elevation turret is short for this distance. If the group centre is low, dial UP. On a single shot, do not dial yet.";
  }
  if (yM > 0.01) {
    return tr
      ? "Yüksek vuruş: sıfır bu mesafeden kısaysa mermi hâlâ nişan hattının üstündedir, ya da yükseklik fazla çevrilmiştir. Grup merkezi yüksekse DOWN çevir."
      : "A high hit means the zero is shorter than this lane, so the bullet is still above the line of sight, or elevation was dialed too far. If the group centre is high, dial DOWN.";
  }
  return tr
    ? "Yükseklik bu atışta merkeze yakın. Asıl okuma grup bitince yapılır."
    : "Elevation on this shot is close to centre. The real read comes when the group is finished.";
}

function whySide(input: ExplainInput, xM: number): string {
  const tr = input.lang === "tr";
  if (Math.abs(xM) < 0.008) {
    return tr ? "Yan sapma küçük." : "The sideways miss is small.";
  }
  const dir = xM < 0 ? (tr ? "sol" : "left") : tr ? "sağ" : "right";
  return tr
    ? `Vuruş ${dir} tarafta. Grup merkezi ${dir} ise yan kuleyi merkeze doğru çevir: sağdaysa LEFT, soldaysa RIGHT. Rüzgâr da aynı yöne itebilir; önce bayrağa bak.`
    : `The hit is on the ${dir}. If the group centre is ${dir}, dial the windage turret back toward centre: RIGHT if the group is left, LEFT if it is right. Wind can push the same way; read the flag first.`;
}

/** Says how much of the miss was the hold. Turrets cannot fix that part. */
function holdNote(input: ExplainInput): string {
  if (!input.aimM) return "";
  const { xM, yM } = input.aimM;
  const moa = offsetToMoa(Math.hypot(xM, yM), input.rangeM);
  if (moa < 0.7) return "";
  const tr = input.lang === "tr";
  const parts = [
    Math.abs(yM) >= 0.002 ? side(yM, input.units, tr ? "yukarıda" : "high", tr ? "aşağıda" : "low", tr) : "",
    Math.abs(xM) >= 0.002 ? side(xM, input.units, tr ? "sağda" : "right", tr ? "solda" : "left", tr) : "",
  ].filter(Boolean);
  return tr
    ? `Tetik kırılırken artı merkezin ${parts.join(", ")} idi. Bu payı kule değil, nişan düzeltir.`
    : `The reticle was ${parts.join(", ")} of centre at the break. Fix that part with the hold, not the turrets.`;
}

export function explainSession(input: ExplainInput): Explanation {
  const tr = input.lang === "tr";
  const last = input.shots[input.shots.length - 1];
  if (!last) {
    return {
      short: tr ? "Grup at. Tek deliğe göre kule çevirme." : "Shoot a group. Do not dial on one hole.",
      detail: tr
        ? "Her atıştan sonra yerini, halkasını ve sapmasını söyleyeceğim. Düzeltme, seçtiğin grup bitince gelir."
        : "After each shot I will call the place, the ring and the miss. The correction comes when the group you chose is finished.",
      dialNow: false,
    };
  }

  const range = formatRangeM(input.rangeM, input.units);
  const xTxt = side(last.xM, input.units, tr ? "sağ" : "right", tr ? "sol" : "left", tr);
  const yTxt = side(last.yM, input.units, tr ? "yüksek" : "high", tr ? "alçak" : "low", tr);
  const moaX = offsetToMoa(last.xM, input.rangeM);
  const moaY = offsetToMoa(last.yM, input.rangeM);
  const needRight = clicksFor(-last.xM, input);
  const needUp = clicksFor(-last.yM, input);
  const ring = ringPhrase(last, input);
  const done = input.shots.length >= input.groupSize;
  const centre = groupCentre(input.shots);
  const error = turretError(input.shots, input.rangeM);
  const groupUp = clicksFor(-error.yM, input);
  const groupRight = clicksFor(-error.xM, input);
  const lessHold = error.heldOff ? (tr ? "Nişan kayması çıkınca kule payı: " : "Without the hold error, the turret share is: ") : "";

  const hold = holdNote(input);
  const result = done
    ? tr
      ? `Grup bitti. Merkez ${side(centre.yM, input.units, "yüksek", "alçak", true)}, ${side(centre.xM, input.units, "sağ", "sol", true)}. ${lessHold}${dialPhrase(groupUp, groupRight, true)}.`
      : `Group finished. Centre is ${side(centre.yM, input.units, "high", "low", false)} and ${side(centre.xM, input.units, "right", "left", false)}. ${lessHold}${dialPhrase(groupUp, groupRight, false)}.`
    : tr
      ? `${ring}. ${yTxt}, ${xTxt}. Bu tek atış: henüz kule çevirme.`
      : `${ring}. ${yTxt}, ${xTxt}. One shot: do not dial yet.`;
  const short = hold ? `${result} ${hold}` : result;

  const clickCm = formatLengthM(clickSizeM(input.angularUnit, input.clickValue, input.rangeM), input.units, 2);
  const detail = [
    tr
      ? `Son atış ${range} mesafede: ${ring}. Merkezden ${yTxt} ve ${xTxt}. Bu ${moaY.toFixed(2)} MOA dikey, ${moaX.toFixed(2)} MOA yatay.`
      : `Last shot at ${range}: ${ring}. It is ${yTxt} and ${xTxt} of centre. That is ${moaY.toFixed(2)} MOA vertical and ${moaX.toFixed(2)} MOA horizontal.`,
    tr
      ? `Bu deliği merkeze almak için ${dialPhrase(needUp, needRight, true)} gerekirdi. Bir klik burada ${clickCm}.`
      : `To move this one hole to the centre you would ${dialPhrase(needUp, needRight, false)}. One click here is ${clickCm}.`,
    done
      ? tr
        ? `Grup ${input.shots.length} atış. Düzeltme tek deliğe değil, grup merkezine göredir: ${dialPhrase(groupUp, groupRight, true)}. Merkez ${formatLengthM(centre.yM, input.units)} dikey, ${formatLengthM(centre.xM, input.units)} yatay.`
        : `The group is ${input.shots.length} shots. Correct the group centre, not the last hole: ${dialPhrase(groupUp, groupRight, false)}. The centre is ${formatLengthM(centre.yM, input.units)} vertical and ${formatLengthM(centre.xM, input.units)} horizontal.`
      : tr
        ? `Grup ${input.groupSize} atışlık. Şu an ${input.shots.length}. Kalan atışları aynı nişanla at. Tek delik, özellikle uçan bir atış, nişan hatası değil atıcı hatası olabilir.`
        : `This group is ${input.groupSize} shots. You have ${input.shots.length}. Fire the rest with the same hold. One hole, especially a flyer, can be shooter error rather than a sight error.`,
    whyLow(input, done ? centre.yM : last.yM),
    whySide(input, done ? centre.xM : last.xM),
    tr
      ? `Bu atışın atıcı payı ${input.shooterMoa.toFixed(2)} MOA. ${input.breathMoving ? "Nefes hareketliydi." : "Nefes durağındaydın."} Tetik ${Math.round(input.triggerQuality * 100)}%.`
      : `Shooter share on this shot: ${input.shooterMoa.toFixed(2)} MOA. ${input.breathMoving ? "The breath was moving." : "You were in the respiratory pause."} Trigger ${Math.round(input.triggerQuality * 100)}%.`,
  ].join(" ");

  return { short, detail, dialNow: done };
}
