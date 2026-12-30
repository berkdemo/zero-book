import { SCOPE_RADIUS } from "./fov";

/** Scope-glass effects drawn over the live view. */

export type GlassTier = "cheap" | "mid" | "good";

export function glassTier(scopeId: string): GlassTier {
  if (scopeId === "club-quarter") return "cheap";
  if (scopeId === "zeiss-conquest" || scopeId === "nightforce-atacr" || scopeId === "leupold-mark5" || scopeId === "trijicon-credo") {
    return "good";
  }
  return "mid";
}

export function paintScopeGlass(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    eyeOffsetM: number;
    eyeRelief: number;
    glass: GlassTier;
    mirage: number;
    now: number;
  },
): void {
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * SCOPE_RADIUS;
  const reliefMiss = Math.abs(opts.eyeRelief - 0.5);
  const shadow = Math.min(0.72, Math.abs(opts.eyeOffsetM) * 55 + reliefMiss * 0.9);
  if (shadow > 0.04) {
    const side = opts.eyeOffsetM >= 0 ? 1 : -1;
    const g = ctx.createRadialGradient(cx - side * radius * 0.35, cy, radius * 0.2, cx, cy, radius);
    g.addColorStop(0, "rgba(12, 10, 8, 0)");
    g.addColorStop(1, `rgba(12, 10, 8, ${shadow})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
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

  if (opts.mirage > 0.04) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = Math.min(0.18, opts.mirage);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const y = cy - radius * 0.3 + i * 10 + Math.sin(opts.now / 180 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.4, y);
      ctx.quadraticCurveTo(cx, y + Math.sin(opts.now / 140 + i) * 4, cx + radius * 0.4, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function focusBlurPx(distanceM: number, parallaxM: number, diopter: number): number {
  const para = Math.min(4, Math.abs(distanceM - parallaxM) / 80);
  const diop = Math.min(3, Math.abs(diopter) * 1.4);
  return para + diop;
}
