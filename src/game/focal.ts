/** Reticle subtension. SFP marks stay the same size on the glass. FFP marks stay true on the target. */

export function moaToMeters(moa: number, distanceM: number): number {
  return Math.tan((moa * Math.PI) / (180 * 60)) * distanceM;
}

export function mradToMeters(mrad: number, distanceM: number): number {
  return (mrad / 1000) * distanceM;
}

/** Pixels that one angular unit covers on the target at the current magnification. */
export function trueUnitPx(unitMoaOrMradM: number, pxPerM: number): number {
  return unitMoaOrMradM * pxPerM;
}

/**
 * SFP subtensions are cut for one magnification, usually the top power.
 * At another power the same mark covers a different angle on the target.
 */
export function sfpHoldError(calibrated: number, mag: number, magTrue: number): number {
  if (mag <= 0 || magTrue <= 0) return calibrated;
  return calibrated * (magTrue / mag);
}

export function sfpScale(mag: number, magTrue: number): number {
  if (mag <= 0) return 1;
  return magTrue / mag;
}

/** Approximate BDC holds for the STS 55 gr load, 100 m zero. Not a SIG factory chart. */
export const BDC_HOLDS_MOA = [
  { rangeM: 200, moa: 2.75 },
  { rangeM: 300, moa: 12.6 },
] as const;
