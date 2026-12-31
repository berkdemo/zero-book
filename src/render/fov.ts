/** Shared scope framing so the glass, the reticle, and the hit test agree. */

export const SCOPE_RADIUS = 0.36;

/** SIG Whiskey3 2-7x32 field of view, feet at 100 yards, from 2× to 7×. */
function whiskeyFovDeg(mag: number): number {
  const t = (Math.min(7, Math.max(2, mag)) - 2) / 5;
  const feet = 47.2 + (13.6 - 47.2) * t;
  const metres = feet * 0.3048;
  return (Math.atan(metres / (2 * 91.44)) * 360) / Math.PI;
}

export function scopeFovDeg(distanceM: number, paperH: number, mag: number): number {
  const magFov = whiskeyFovDeg(mag);
  const magSpan = 2 * Math.max(distanceM, 1) * Math.tan((magFov * Math.PI) / 360);
  // Keep the face readable, and open the glass enough that grass, berm, and sky sit around it.
  const minSpan = paperH * 9;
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
