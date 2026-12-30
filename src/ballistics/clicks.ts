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
    Math.abs(yIn) < 0.05 ? "on elevation" : yIn < 0 ? `${formatLengthInches(Math.abs(yIn), units)} low` : `${formatLengthInches(yIn, units)} high`;
  const horiz =
    Math.abs(xIn) < 0.05 ? "on windage" : xIn > 0 ? `${formatLengthInches(xIn, units)} right` : `${formatLengthInches(Math.abs(xIn), units)} left`;

  const parts: string[] = [];
  if (elevationClicks !== 0) parts.push(`${elevationDir} ${Math.abs(elevationClicks)}`);
  if (windageClicks !== 0) parts.push(`${windageDir} ${Math.abs(windageClicks)}`);
  const dial = parts.length ? `dial ${parts.join(", ")}` : "hold — the group is on the mark";

  const ang =
    scope.unit === "MOA"
      ? `${offsetToMoa(offset.yM, offset.rangeM).toFixed(2)} MOA vert, ${offsetToMoa(offset.xM, offset.rangeM).toFixed(2)} MOA horiz`
      : `${offsetToMrad(offset.yM, offset.rangeM).toFixed(2)} MRAD vert, ${offsetToMrad(offset.xM, offset.rangeM).toFixed(2)} MRAD horiz`;

  const line = `Group is ${vert} and ${horiz} at ${rangeLabel}: ${dial}. (${ang})`;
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
