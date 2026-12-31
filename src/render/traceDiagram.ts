/** The path of the reticle over the last second: grey, then blue for the last fifth, red where it broke, thin where it kicked. */

import { AFTER_S, type ShotTrace } from "../game/trace";

export function drawTrace(canvas: HTMLCanvasElement, trace: ShotTrace, lang: "tr" | "en"): void {
  const ctx = canvas.getContext("2d")!;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const [w, h] = [canvas.clientWidth || 230, canvas.clientHeight || 170];
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#f7f1e3";
  ctx.fillRect(0, 0, w, h);
  const before = trace.points.filter((p) => p.t <= 0);
  if (before.length < 2) return;
  const shot = before[before.length - 1];
  const far = Math.max(0.6, ...before.map((p) => Math.max(Math.abs(p.xMoa - shot.xMoa) / (w / h), Math.abs(p.yMoa - shot.yMoa))));
  const k = (h / 2 - 14) / far;
  const at = (p: { xMoa: number; yMoa: number }) => [w / 2 + (p.xMoa - shot.xMoa) * k, h / 2 - (p.yMoa - shot.yMoa) * k] as const;
  // Rings around the break, a whole step apart.
  const step = [0.25, 0.5, 1, 2, 5, 10, 25].find((s) => s * k > 22) ?? 50;
  ctx.strokeStyle = "rgba(43, 39, 33, 0.16)";
  ctx.lineWidth = 1;
  for (let r = step; r * k < w; r += step) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  const run = (points: typeof before, color: string, width: number) => {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...at(p));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.stroke();
  };
  run([shot, ...trace.points.filter((p) => p.t > 0 && p.t < AFTER_S)], "rgba(200, 64, 47, 0.35)", 1);
  run(before.filter((p) => p.t <= -0.2), "#8a8174", 1.5);
  run(before.filter((p) => p.t >= -0.22), "#1f5fa8", 2.5);
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = "#c8402f";
  ctx.fill();
  ctx.fillStyle = "#6d6557";
  ctx.font = '12px "Source Sans 3", sans-serif';
  ctx.fillText(lang === "tr" ? `halka ${String(step).replace(".", ",")} MOA · mavi: son 0,2 s` : `ring ${step} MOA · blue: last 0.2 s`, 8, h - 8);
}
