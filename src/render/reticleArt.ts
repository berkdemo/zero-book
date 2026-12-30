/** Draw the Whiskey3 reticles at a true subtension. */

import { BDC_HOLDS_MOA, moaToMeters, sfpScale } from "../game/focal";

export type ReticleId = "Quadplex" | "BDC-1 Quadplex" | "Hellfire Quadplex";

export interface ReticleOptics {
  focalPlane: "SFP" | "FFP";
  mag: number;
  magMax: number;
  magTrue: number;
  pxPerM: number;
  distanceM: number;
  illuminated: boolean;
  illum: number;
}

export function reticleId(name: string | undefined): ReticleId {
  if (name === "BDC-1 Quadplex" || name === "Hellfire Quadplex") return name;
  return "Quadplex";
}

export function paintReticle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  kind: ReticleId,
  cantDeg = 0,
  optics?: ReticleOptics,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((cantDeg * Math.PI) / 180);
  const lit = kind === "Hellfire Quadplex" && optics?.illuminated;
  const ink = lit ? `rgba(220, 36, 28, ${0.45 + (optics?.illum ?? 0.7) * 0.55})` : kind === "Hellfire Quadplex" ? "#c4281c" : "#1c1914";
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "butt";

  const ffp = optics?.focalPlane === "FFP";
  const mag = Math.max(optics?.mag ?? 7, 0.5);
  const magMax = Math.max(optics?.magMax ?? 7, 1);
  const scale = ffp ? mag / magMax : 1;
  const post = radius * 0.78 * scale;
  const gap = radius * 0.16 * scale;
  ctx.lineWidth = Math.max(ffp ? 0.6 : 3.2, radius * 0.045 * scale);
  ctx.beginPath();
  ctx.moveTo(-post, 0);
  ctx.lineTo(-gap, 0);
  ctx.moveTo(gap, 0);
  ctx.lineTo(post, 0);
  ctx.moveTo(0, -post);
  ctx.lineTo(0, -gap);
  ctx.moveTo(0, gap);
  ctx.lineTo(0, post);
  ctx.stroke();

  ctx.lineWidth = Math.max(ffp ? 0.4 : 1.1, radius * 0.012 * scale);
  ctx.beginPath();
  ctx.moveTo(-gap, 0);
  ctx.lineTo(gap, 0);
  ctx.moveTo(0, -gap);
  ctx.lineTo(0, gap);
  ctx.stroke();

  if (kind === "BDC-1 Quadplex") {
    const pxPerM = optics?.pxPerM ?? radius / 0.4;
    const distanceM = optics?.distanceM ?? 100;
    const magTrue = optics?.magTrue ?? magMax;
    const holdScale = optics?.focalPlane === "SFP" ? sfpScale(mag, magTrue) : 1;
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    for (const hold of BDC_HOLDS_MOA) {
      const y = moaToMeters(hold.moa, distanceM) * pxPerM * holdScale;
      const w = Math.max(6, radius * 0.08 * scale);
      ctx.beginPath();
      ctx.moveTo(-w, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  if (kind === "Hellfire Quadplex") {
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(ffp ? 0.8 : 2.4, radius * 0.028 * scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function paintReticleCard(canvas: HTMLCanvasElement, kind: ReticleId): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 120;
  const h = canvas.clientHeight || 120;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#d7e0c8";
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a1612";
  ctx.lineWidth = 6;
  ctx.stroke();
  paintReticle(ctx, w / 2, h / 2, Math.min(w, h) * 0.4, kind);
}
