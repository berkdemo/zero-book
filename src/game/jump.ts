/** A browser that holds the mouse now and then reports one false leap: back to the corner, or to where the cursor was before. */

/** No hand starts with a leap this long, in pixels. */
const LEAP_PX = 200;
const MEMORY_MS = 250;

/**
 * Says for each move whether a hand can have made it. A real flick grows from move to move and keeps its direction,
 * so at most its first report is lost. False leaps come alone or go there and back.
 */
export function leapFilter(): (dx: number, dy: number, atMs: number) => boolean {
  let last = { dx: 0, dy: 0, atMs: -Infinity };
  return (dx, dy, atMs) => {
    const far = Math.hypot(dx, dy);
    const along = dx * last.dx + dy * last.dy > 0.7 * far * Math.hypot(last.dx, last.dy);
    const grown = along && atMs - last.atMs < MEMORY_MS ? Math.hypot(last.dx, last.dy) * 6 : 0;
    last = { dx, dy, atMs };
    return far <= Math.max(LEAP_PX, grown);
  };
}
