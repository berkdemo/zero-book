import { glassSide, SCOPE_RADIUS } from "./fov";

/** Scope-glass effects drawn over the live view. */

export type GlassTier = "cheap" | "mid" | "good";

export function glassTier(scopeId: string): GlassTier {
  if (scopeId === "club-quarter") return "cheap";
  if (scopeId === "zeiss-conquest" || scopeId === "nightforce-atacr" || scopeId === "leupold-mark5" || scopeId === "trijicon-credo") {
    return "good";
  }
  return "mid";
}

/** What of the picture reaches the eye: a disc of `clear` times the glass, moved by `shift` of its radius. The sizes are our estimate; the maker gives no eye box. */
export function eyeBox(offsetM: number, relief: number): { shift: number; clear: number } {
  const miss = Math.max(0, Math.abs(relief - 0.5) - 0.08);
  return { shift: (offsetM / 0.008) * 0.5, clear: 1.2 - miss * 1.5 };
}

export function paintScopeGlass(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    eyeOffsetM: number;
    eyeRelief: number;
    glass: GlassTier;
  },
): void {
  const cx = w / 2;
  const cy = h / 2;
  const radius = glassSide(w, h) * SCOPE_RADIUS;
  // The eye box. Off to the side a dark crescent comes in from that side; too near or too far the picture shrinks in a dark ring.
  const { shift, clear } = eyeBox(opts.eyeOffsetM, opts.eyeRelief);
  if (Math.abs(shift) + 1 > clear * 0.92) {
    const at = cx - shift * radius;
    const g = ctx.createRadialGradient(at, cy, clear * radius * 0.86, at, cy, clear * radius * 1.08);
    g.addColorStop(0, "rgba(6, 5, 4, 0)");
    g.addColorStop(0.5, "rgba(6, 5, 4, 0.62)");
    g.addColorStop(1, "rgba(6, 5, 4, 0.97)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const vig = opts.glass === "cheap" ? 0.42 : opts.glass === "mid" ? 0.26 : 0.14;
  const vg = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius);
  vg.addColorStop(0, "rgba(20, 16, 12, 0)");
  vg.addColorStop(1, `rgba(20, 16, 12, ${vig})`);
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
  ctx.fill();

  if (opts.glass !== "good") {
    const fringe = opts.glass === "cheap" ? 2.2 : 1.1;
    ctx.strokeStyle = "rgba(180, 40, 40, 0.28)";
    ctx.lineWidth = fringe;
    ctx.beginPath();
    ctx.arc(cx - fringe, cy, radius - 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(40, 70, 180, 0.22)";
    ctx.beginPath();
    ctx.arc(cx + fringe, cy, radius - 8, 0, Math.PI * 2);
    ctx.stroke();
  }
}
