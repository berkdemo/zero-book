import {
  clickSizeM,
  formatLengthInches,
  metersToInches,
  offsetToMoa,
  offsetToMrad,
  type UnitSystem,
} from "./units";

export interface GroupOffset {
  /** + right, metres */
  xM: number;
  /** + high, metres */
  yM: number;
  rangeM: number;
}

export interface ScopeClicks {
  unit: "MOA" | "MRAD";
  clickValue: number;
}

export interface Correction {
  /** Clicks to dial. + UP, + RIGHT. */
  elevationClicks: number;
  windageClicks: number;
  elevationDir: "UP" | "DOWN" | "—";
  windageDir: "RIGHT" | "LEFT" | "—";
  line: string;
}

/** "5 tık AŞAĞI, 4 tık SAĞA çevir". Null when there is nothing to turn. */
export function dialWords(up: number, right: number, lang: "tr" | "en"): string | null {
  const parts: string[] = [];
  if (lang === "tr") {
    if (up) parts.push(`${Math.abs(up)} tık ${up > 0 ? "YUKARI" : "AŞAĞI"}`);
    if (right) parts.push(`${Math.abs(right)} tık ${right > 0 ? "SAĞA" : "SOLA"}`);
    return parts.length ? `${parts.join(", ")} çevir` : null;
  }
  if (up) parts.push(`${up > 0 ? "UP" : "DOWN"} ${Math.abs(up)}`);
  if (right) parts.push(`${right > 0 ? "RIGHT" : "LEFT"} ${Math.abs(right)}`);
  return parts.length ? `dial ${parts.join(", ")}` : null;
}

function roundClicks(n: number): number {
  return Math.round(n);
}

/**
 * Turret marks move the impact. Group low → dial UP. Group right → dial LEFT.
 */
export function correctionForGroup(
  offset: GroupOffset,
  scope: ScopeClicks,
  units: UnitSystem,
  rangeLabel: string,
  lang: "tr" | "en" = "en",
): Correction {
  const size = clickSizeM(scope.unit, scope.clickValue, offset.rangeM);
  const elevNeeded = size > 0 ? -offset.yM / size : 0;
  const windNeeded = size > 0 ? -offset.xM / size : 0;
  const elevationClicks = roundClicks(elevNeeded);
  const windageClicks = roundClicks(windNeeded);

  const elevationDir = elevationClicks > 0 ? "UP" : elevationClicks < 0 ? "DOWN" : "—";
  const windageDir = windageClicks > 0 ? "RIGHT" : windageClicks < 0 ? "LEFT" : "—";

  const yIn = metersToInches(offset.yM);
  const xIn = metersToInches(offset.xM);
  const vert =
    Math.abs(yIn) < 0.05
      ? lang === "tr"
        ? "yükseklikte yerinde"
        : "on elevation"
      : yIn < 0
        ? `${formatLengthInches(Math.abs(yIn), units)} ${lang === "tr" ? "alçak" : "low"}`
        : `${formatLengthInches(yIn, units)} ${lang === "tr" ? "yüksek" : "high"}`;
  const horiz =
    Math.abs(xIn) < 0.05
      ? lang === "tr"
        ? "yanda yerinde"
        : "on windage"
      : xIn > 0
        ? `${formatLengthInches(xIn, units)} ${lang === "tr" ? "sağ" : "right"}`
        : `${formatLengthInches(Math.abs(xIn), units)} ${lang === "tr" ? "sol" : "left"}`;

  const dial = dialWords(elevationClicks, windageClicks, lang) ?? (lang === "tr" ? "dokunma, grup nişanda" : "hold — the group is on the mark");

  const ang =
    scope.unit === "MOA"
      ? lang === "tr"
        ? `${offsetToMoa(offset.yM, offset.rangeM).toFixed(2)} MOA dikey, ${offsetToMoa(offset.xM, offset.rangeM).toFixed(2)} MOA yatay`
        : `${offsetToMoa(offset.yM, offset.rangeM).toFixed(2)} MOA vert, ${offsetToMoa(offset.xM, offset.rangeM).toFixed(2)} MOA horiz`
      : lang === "tr"
        ? `${offsetToMrad(offset.yM, offset.rangeM).toFixed(2)} MRAD dikey, ${offsetToMrad(offset.xM, offset.rangeM).toFixed(2)} MRAD yatay`
        : `${offsetToMrad(offset.yM, offset.rangeM).toFixed(2)} MRAD vert, ${offsetToMrad(offset.xM, offset.rangeM).toFixed(2)} MRAD horiz`;

  const line =
    lang === "tr"
      ? `Grup ${rangeLabel} mesafede ${vert} ve ${horiz}: ${dial}. (${ang})`
      : `Group is ${vert} and ${horiz} at ${rangeLabel}: ${dial}. (${ang})`;
  return { elevationClicks, windageClicks, elevationDir, windageDir, line };
}

export function clicksForOffsetM(offsetM: number, scope: ScopeClicks, rangeM: number): number {
  const size = clickSizeM(scope.unit, scope.clickValue, rangeM);
  return size > 0 ? offsetM / size : 0;
}

/** How far one click moves the impact, for the click-math lesson. */
export function clickTravelAtRange(
  scope: ScopeClicks,
  rangeM: number,
  units: UnitSystem,
): string {
  const inches = metersToInches(clickSizeM(scope.unit, scope.clickValue, rangeM));
  return formatLengthInches(inches, units, 2);
}
