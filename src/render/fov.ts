/** Shared scope framing so the glass, the reticle, and the hit test agree. */

export const SCOPE_RADIUS = 0.36;

export function scopeFovDeg(distanceM: number, paperH: number, mag: number): number {
  const fill = Math.min(0.46, Math.max(0.34, 0.06 * Math.max(mag, 1)));
  const span = paperH / fill;
  const fov = (Math.atan(span / (2 * Math.max(distanceM, 1))) * 360) / Math.PI;
  // A 0.9° floor kept close paper readable and then shrank a 28 cm target below a pixel at 2000 m.
  return Math.min(18, Math.max(0.004, fov));
}

export function scopePixelsPerMetre(glassPx: number, distanceM: number, paperH: number, mag: number): number {
  const radius = glassPx * SCOPE_RADIUS;
  const fov = (scopeFovDeg(distanceM, paperH, mag) * Math.PI) / 180;
  const visibleM = 2 * Math.max(distanceM, 1) * Math.tan(fov / 2);
  return (radius * 2) / Math.max(visibleM, 0.05);
}
