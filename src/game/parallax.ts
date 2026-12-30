/**
 * Wrong parallax plus an eye off the axis moves the point of impact.
 * eyeOffsetM is how far the eye sits off the optical axis.
 */
export function parallaxShiftM(
  targetM: number,
  parallaxM: number,
  eyeOffsetM: number,
): { xM: number; yM: number } {
  if (targetM <= 0) return { xM: 0, yM: 0 };
  const miss = (targetM - parallaxM) / targetM;
  const shift = eyeOffsetM * miss;
  return { xM: shift, yM: shift * 0.15 };
}
