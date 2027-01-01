/** Shared scope framing so the glass, the reticle, and the hit test agree. */

export const SCOPE_RADIUS = 0.36;

/** Side of the square the glass is cut for. In an upright window it leaves the panels above and below their room. The `--tube` of the style sheet follows the same rule. */
export function glassSide(w: number, h: number): number {
  // A 4:3 tablet on its side: the columns beside the glass need about 170 px each.
  if (w > h && w / h <= 1.5) return Math.min(h, Math.max(h * 0.6, w * 1.24 - 665));
  return w > h ? h : Math.min(w, Math.max(w * 0.55, (h - 480) / 0.81));
}

/** The scope camera sits this far ahead of the firing line, so the glass does not look through the receiver. */
export const SCOPE_AHEAD_M = 0.85;

/** SIG Whiskey3 2-7x32 field of view, feet at 100 yards, from 2× to 7×. */
function trueFovDeg(mag: number): number {
  // Between 2x and 7x these are the published ends. Field times power is near constant, so interpolate in 1/mag.
  const t = (1 / Math.max(mag, 1) - 1 / 7) / (1 / 2 - 1 / 7);
  const feet = Math.max(1.2, 13.6 + (47.2 - 13.6) * t);
  const metres = feet * 0.3048;
  return (Math.atan(metres / (2 * 91.44)) * 360) / Math.PI;
}

let trueField = false;
/** In the open valley the glass shows exactly the field of its power, whatever stands in it. */
export function useTrueField(on: boolean): void {
  trueField = on;
}

/** Field of one power for scopes that go past 7x: field times power stays constant. */
function openFieldDeg(mag: number): number {
  return mag <= 7 ? trueFovDeg(mag) : (trueFovDeg(7) * 7) / mag;
}

/**
 * The 7x picture is fitted to the paper so it stays readable at every lane. Other powers open or close
 * from there by the true ratio, so 2x really shows about 3.5 times more ground than 7x.
 */
export function scopeFovDeg(distanceM: number, paperH: number, mag: number): number {
  if (trueField) return openFieldDeg(mag);
  const fitted = fittedFovDeg(distanceM, paperH);
  const ratio = Math.tan((trueFovDeg(mag) * Math.PI) / 360) / Math.tan((trueFovDeg(7) * Math.PI) / 360);
  const fov = (Math.atan(Math.tan((fitted * Math.PI) / 360) * ratio) * 360) / Math.PI;
  return Math.min(24, Math.max(0.02, fov));
}

function fittedFovDeg(distanceM: number, paperH: number): number {
  const magFov = trueFovDeg(7);
  const magSpan = 2 * Math.max(distanceM, 1) * Math.tan((magFov * Math.PI) / 360);
  // Keep the face readable, and open the glass enough that grass, berm, and sky sit around it.
  // A full A2 sheet needs no help, so the close lanes keep the true 7x field.
  const minSpan = Math.min(paperH * 9, 2.5);
  const maxSpan = paperH / 0.078;
  const span = Math.min(maxSpan, Math.max(magSpan, minSpan));
  if (Math.abs(span - magSpan) < 1e-4) return magFov;
  const fov = (Math.atan(span / (2 * Math.max(distanceM, 1))) * 360) / Math.PI;
  return Math.min(18, Math.max(0.02, fov));
}

export function scopePixelsPerMetre(glassPx: number, distanceM: number, paperH: number, mag: number): number {
  const radius = glassPx * SCOPE_RADIUS;
  const fov = (scopeFovDeg(distanceM, paperH, mag) * Math.PI) / 180;
  const visibleM = 2 * Math.max(distanceM, 1) * Math.tan(fov / 2);
  return (radius * 2) / Math.max(visibleM, 0.05);
}
