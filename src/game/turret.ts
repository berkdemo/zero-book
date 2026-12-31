/** Whiskey3-style capped turret: the printed mark repeats every revolution. */

export const WHISKEY_MOA_PER_REV = 12;
export const WHISKEY_TRAVEL_MOA = 90;
/** Approximate erector-spring lag after a direction change. Not a SIG figure. */
export const BACKLASH_MOA = 0.35;

export function clicksPerRev(clickValue: number, moaPerRev = WHISKEY_MOA_PER_REV): number {
  return Math.max(1, Math.round(moaPerRev / Math.max(clickValue, 0.01)));
}

export function halfTravelClicks(clickValue: number, travelMoa = WHISKEY_TRAVEL_MOA): number {
  return Math.max(1, Math.round(travelMoa / 2 / Math.max(clickValue, 0.01)));
}

/** Number printed on the cap. Zero repeats once per revolution. */
export function repeatingMark(clicks: number, perRev: number): number {
  return ((clicks % perRev) + perRev) % perRev;
}

export function revolutionFromZero(clicks: number, perRev: number): number {
  return Math.trunc(clicks / perRev);
}

/** First printed 0 reached when turning from the stop back toward zero. */
export function firstZeroFromStop(stopClicks: number, towardZero: 1 | -1, perRev: number): number {
  let clicks = stopClicks + towardZero;
  while (repeatingMark(clicks, perRev) !== 0) clicks += towardZero;
  return clicks;
}

export function turnsAndClicksFromStop(zeroClicks: number, stopClicks: number, perRev: number): { turns: number; clicks: number } {
  const total = Math.abs(zeroClicks - stopClicks);
  return { turns: Math.floor(total / perRev), clicks: total % perRev };
}

export function trueMoa(clicks: number, clickValue: number): number {
  return clicks * clickValue;
}

/** True MOA: 1 MOA is about 2.91 cm at 100 m. */
export function moaToCm(moa: number, rangeM: number): number {
  return Math.tan((moa * Math.PI) / (180 * 60)) * rangeM * 100;
}

export function clickLogLine(elevClicks: number, windClicks: number, lang: "tr" | "en"): string {
  if (elevClicks === 0 && windClicks === 0) {
    return lang === "tr" ? "Sıfırdan: kule sıfırda." : "From zero: turrets are at zero.";
  }
  const elev =
    elevClicks === 0
      ? ""
      : lang === "tr"
        ? `${Math.abs(elevClicks)} tık ${elevClicks > 0 ? "yukarı" : "aşağı"}`
        : `${Math.abs(elevClicks)} ${elevClicks > 0 ? "up" : "down"}`;
  const wind =
    windClicks === 0
      ? ""
      : lang === "tr"
        ? `${Math.abs(windClicks)} tık ${windClicks > 0 ? "sağ" : "sol"}`
        : `${Math.abs(windClicks)} ${windClicks > 0 ? "right" : "left"}`;
  const body = [elev, wind].filter(Boolean).join(lang === "tr" ? ", " : ", ");
  return lang === "tr" ? `Sıfırdan: ${body}. Bunu deftere yaz.` : `From zero: ${body}. Write this in the book.`;
}
