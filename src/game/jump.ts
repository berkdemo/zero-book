/** A browser that holds the mouse now and then reports one false leap: back to the corner, or to where the cursor was before. */

/** No hand starts with a leap this long, in pixels. */
const LEAP_PX = 200;
const MEMORY_MS = 250;

/** Says for each move whether a hand can have made it. A real flick grows from move to move, so at most its first report is lost. */
export function leapFilter(): (dx: number, dy: number, atMs: number) => boolean {
  let before = 0;
  let beforeMs = -Infinity;
  return (dx, dy, atMs) => {
    const far = Math.hypot(dx, dy);
    const grown = atMs - beforeMs < MEMORY_MS ? before * 6 : 0;
    before = far;
    beforeMs = atMs;
    return far <= Math.max(LEAP_PX, grown);
  };
}
