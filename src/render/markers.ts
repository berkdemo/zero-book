/** Range markers over the targets of the valley. Drawn on the page, so nothing ever glows on the target itself. */

export type MarkerStyle = "diamond" | "outline" | "off";

export interface Marker {
  x: number;
  y: number;
  text: string;
  /** The target the rifle is on. */
  now: boolean;
  /** Too far for this cartridge. */
  closed: boolean;
}

export function paintMarkers(ctx: CanvasRenderingContext2D, markers: Marker[], style: MarkerStyle, light: number, fade: number): void {
  if (style === "off" || fade <= 0.02) return;
  const taken: { x: number; y: number }[] = [];
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "600 12px system-ui, sans-serif";
  // The target in use comes first, so its number is never the one that has to move.
  for (const m of [...markers].sort((a, b) => Number(b.now) - Number(a.now))) {
    let y = m.y;
    while (taken.some((t) => Math.abs(t.x - m.x) < 46 && Math.abs(t.y - y) < 27)) y -= 27;
    taken.push({ x: m.x, y });
    ctx.globalAlpha = fade * (0.35 + 0.6 * light) * (m.now ? 1 : 0.78) * (m.closed ? 0.6 : 1);
    const s = m.now ? 5 : 4;
    ctx.beginPath();
    if (y < m.y - 4) {
      ctx.moveTo(m.x, y + 2);
      ctx.lineTo(m.x, m.y - 2);
    }
    ctx.moveTo(m.x, y - s * 2);
    ctx.lineTo(m.x + s, y - s);
    ctx.lineTo(m.x, y);
    ctx.lineTo(m.x - s, y - s);
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(10, 12, 10, 0.55)";
    ctx.stroke();
    const ink = m.closed ? "#c9c4b6" : "#f6eed8";
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = ink;
    ctx.stroke();
    if (style === "diamond" && !m.closed) {
      ctx.fillStyle = m.now ? "#e8883a" : ink;
      ctx.fill();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(10, 12, 10, 0.6)";
    ctx.strokeText(m.text, m.x, y - s * 2 - 5);
    ctx.fillStyle = ink;
    ctx.fillText(m.text, m.x, y - s * 2 - 5);
  }
  ctx.restore();
}
