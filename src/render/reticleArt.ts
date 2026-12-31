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
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = "butt";

  const ffp = optics?.focalPlane === "FFP";
  const mag = Math.max(optics?.mag ?? 7, 0.5);
  const magMax = Math.max(optics?.magMax ?? 7, 1);
  const scale = ffp ? mag / magMax : 1;
  // Second focal plane: every size below hangs on the glass radius only, so zooming never changes it.
  const gap = radius * 0.2 * scale;
  const thin = Math.max(ffp ? 0.6 : 1.4, radius * 0.0055 * scale);
  const thick = Math.max(ffp ? 1 : 4, radius * 0.026 * scale);
  // The posts run off the edge of the glass, as on the real scope.
  const bars: [number, number, number, number][] = [
    [-gap, -thin / 2, gap * 2, thin],
    [-thin / 2, -gap, thin, gap * 2],
    [-radius, -thick / 2, radius - gap, thick],
    [gap, -thick / 2, radius - gap, thick],
    [-thick / 2, -radius, thick, radius - gap],
    [-thick / 2, gap, thick, radius - gap],
  ];
  // A hair of light around the black keeps it visible against dark trees.
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  for (const [x, y, w, h] of bars) ctx.fillRect(x - 0.8, y - 0.8, w + 1.6, h + 1.6);
  ctx.fillStyle = ink;
  for (const [x, y, w, h] of bars) ctx.fillRect(x, y, w, h);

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

/** Tick step, label step and reach in MOA. The first row whose marks have room on the glass is used. */
const LEARNING_STEPS = [
  { tick: 1, label: 5, reach: 15 },
  { tick: 2, label: 10, reach: 20 },
  { tick: 5, label: 10, reach: 30 },
  { tick: 5, label: 25, reach: 50 },
  { tick: 10, label: 50, reach: 50 },
];

export function learningSteps(pxPerMoa: number): { tick: number; label: number; reach: number } {
  return LEARNING_STEPS.find((s) => s.tick * pxPerMoa >= 3.6 && s.label * pxPerMoa >= 18) ?? LEARNING_STEPS[LEARNING_STEPS.length - 1];
}

/**
 * The optional teaching cross. It is an overlay, not a real scope: its marks stay true MOA at every power,
 * so a beginner reads the hold straight off the number.
 */
export function paintLearningReticle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  pxPerMoa: number,
  cantDeg = 0,
): void {
  const { tick, label, reach } = learningSteps(pxPerMoa);
  const end = Math.min(reach * pxPerMoa, radius * 0.82);
  const count = Math.floor(end / (tick * pxPerMoa) + 1e-6);
  const font = Math.max(14, radius * 0.062);
  const pale = "#eef0e2";
  const edge = "rgba(16, 20, 14, 0.85)";
  const bars: [number, number, number, number][] = [];
  const bar = (x: number, y: number, w: number, h: number) => bars.push([x - w / 2, y - h / 2, w, h]);
  const arm = end - 7;
  const post = Math.max(5, radius * 0.024);
  for (const side of [-1, 1]) {
    bar(side * (7 + arm / 2), 0, arm, 1.6);
    bar(0, side * (7 + arm / 2), 1.6, arm);
    bar((side * (end + radius)) / 2, 0, radius - end, post);
    bar(0, (side * (end + radius)) / 2, post, radius - end);
    for (let i = 1; i <= count; i++) {
      const at = side * i * tick * pxPerMoa;
      const size = (i * tick) % label === 0 ? radius * 0.05 : radius * 0.022;
      bar(at, 0, 1.6, size);
      bar(0, at, size, 1.6);
    }
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((cantDeg * Math.PI) / 180);
  ctx.fillStyle = edge;
  for (const [x, y, w, h] of bars) ctx.fillRect(x - 1.1, y - 1.1, w + 2.2, h + 2.2);
  ctx.fillStyle = pale;
  for (const [x, y, w, h] of bars) ctx.fillRect(x, y, w, h);
  // An open ring with a dot marks the exact aim point and leaves the paper visible around it.
  for (const [color, width] of [[edge, 3.4], [pale, 1.5]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, width * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `600 ${font}px "Source Sans 3", sans-serif`;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = edge;
  ctx.fillStyle = pale;
  ctx.textBaseline = "middle";
  const text = (value: string, x: number, y: number) => {
    ctx.strokeText(value, x, y);
    ctx.fillText(value, x, y);
  };
  for (let moa = label; moa * pxPerMoa <= end + 0.5; moa += label) {
    const at = moa * pxPerMoa;
    ctx.textAlign = "left";
    text(String(moa), radius * 0.045, at);
    text(String(moa), radius * 0.045, -at);
    ctx.textAlign = "center";
    // Side numbers sit above the line, on the right only. Two-figure ones that would touch are skipped.
    if (label * pxPerMoa >= font * 1.35 || (moa / label) % 2 === 0) text(String(moa), at, -radius * 0.075);
  }
  ctx.textAlign = "left";
  text("MOA", radius * 0.045, Math.min(end + font * 1.4, radius * 0.9));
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
