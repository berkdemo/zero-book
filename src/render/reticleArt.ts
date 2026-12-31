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
  const dpr = ctx.getTransform().a || 1;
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
  const even = (px: number) => centredWidth(px, dpr, ctx.canvas.width);
  const thin = even(Math.max(ffp ? 0.6 : 1.4, radius * 0.0055 * scale));
  const thick = even(Math.max(ffp ? 1 : 4, radius * 0.026 * scale));
  // The posts run off the edge of the glass, as on the real scope.
  const bars: [number, number, number, number][] = [
    [-radius, -thin / 2, radius * 2, thin],
    [-thin / 2, -radius, thin, radius * 2],
    [-radius, -thick / 2, radius - gap, thick],
    [gap, -thick / 2, radius - gap, thick],
    [-thick / 2, -radius, thick, radius - gap],
    [-thick / 2, gap, thick, radius - gap],
  ];
  // One path for the whole cross. A hair of light around the black keeps it visible against dark trees.
  const cross = new Path2D();
  for (const bar of bars) cross.rect(...bar);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 1.6;
  ctx.stroke(cross);
  ctx.fillStyle = ink;
  ctx.fill(cross);
  ctx.strokeStyle = ink;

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

/** Line step and number step in MOA. The first row whose marks have room on the glass is used. */
const SCALE_STEPS = [
  { tick: 1, label: 5 },
  { tick: 2, label: 10 },
  { tick: 5, label: 10 },
  { tick: 5, label: 20 },
  { tick: 10, label: 50 },
];
/** Numbers stop here. Further out only the long marks go on, so the glass stays open. */
const NUMBERED_MOA = 20;

export function scaleSteps(pxPerMoa: number): { tick: number; label: number } {
  return SCALE_STEPS.find((s) => s.tick * pxPerMoa >= 3.2 && s.label * pxPerMoa >= 15) ?? SCALE_STEPS[SCALE_STEPS.length - 1];
}

/**
 * A line width in whole device pixels that sits evenly around the middle of the canvas.
 * An even canvas has its middle between two pixels and needs an even line; an odd one needs an odd line.
 */
export function centredWidth(cssPx: number, dpr: number, canvasPx: number): number {
  let px = Math.max(1, Math.round(cssPx * dpr));
  if (px % 2 !== canvasPx % 2) px += 1;
  return px / dpr;
}

export interface ScaleReticle {
  /** What one MOA covers on the glass at the power where the marks are true. */
  pxPerMoa: number;
  dpr: number;
  canvasW: number;
  canvasH: number;
  cantDeg: number;
  /** Shown under the scale when the marks do not read true, one line each. */
  note: string[];
  /** Advanced: a dot on every 5 MOA crossing and bars as tall as a 1 m target at the marked distances. */
  grid?: { label: string };
}

/** Distances the 1 m bars are cut for, metres. */
const BAR_M = [200, 300, 400, 600];

/** Height of a 1 m target in MOA. */
export function metreMoa(rangeM: number): number {
  return (Math.atan(1 / rangeM) * 180 * 60) / Math.PI;
}

/** Dots below the centre for holding off, and bars in the lower left to judge distance. */
function paintGrid(ctx: CanvasRenderingContext2D, radius: number, r: ScaleReticle, label: string, text: (value: string, x: number, y: number) => void): void {
  const step = scaleSteps(r.pxPerMoa).label * r.pxPerMoa;
  for (let y = step; y < radius * 0.54; y += step) {
    for (let x = step; x < radius * 0.8; x += step) {
      if (Math.hypot(x, y) > radius * 0.8) break;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * x, y, 1.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fill();
      }
    }
  }
  const base = -radius * 0.18;
  let x = -radius * 0.78;
  ctx.textAlign = "center";
  for (const m of BAR_M) {
    const tall = metreMoa(m) * r.pxPerMoa;
    if (tall > radius * 0.42) continue;
    ctx.strokeRect(x - 1, base - tall, 2, tall);
    ctx.fillRect(x - 1, base - tall, 2, tall);
    text(String(m), x, base + 9);
    x += radius * 0.12;
  }
  ctx.textAlign = "left";
  text(label, -radius * 0.82, base + 24);
}

/** Rectangles of the scale cross, as x, y, width, height from the centre. */
export function scaleBars(radius: number, r: Pick<ScaleReticle, "pxPerMoa" | "dpr" | "canvasW" | "canvasH">): [number, number, number, number][] {
  const { tick, label } = scaleSteps(r.pxPerMoa);
  const lineH = centredWidth(1.5, r.dpr, r.canvasH);
  const lineV = centredWidth(1.5, r.dpr, r.canvasW);
  const postH = centredWidth(Math.max(5, radius * 0.022), r.dpr, r.canvasH);
  const postV = centredWidth(Math.max(5, radius * 0.022), r.dpr, r.canvasW);
  const post = radius * 0.86;
  const ring = ringRadius(r.pxPerMoa);
  // Each line runs unbroken from edge to edge. The posts and marks are laid on top of it, about the same middle.
  const bars: [number, number, number, number][] = [
    [-radius, -lineH / 2, radius * 2, lineH],
    [-lineV / 2, -radius, lineV, radius * 2],
  ];
  const thin = Math.max(1, Math.round(1.1 * r.dpr)) / r.dpr;
  for (const side of [-1, 1]) {
    bars.push([side < 0 ? -radius : post, -postH / 2, radius - post, postH]);
    bars.push([-postV / 2, side < 0 ? -radius : post, postV, radius - post]);
    for (let moa = tick; moa * r.pxPerMoa < post - 4; moa += tick) {
      const long = moa % (tick === 1 ? 5 : label) === 0;
      if (moa * r.pxPerMoa < ring + 2 || (moa > NUMBERED_MOA && !long)) continue;
      const size = Math.min(radius * 0.06, long ? Math.max(15, radius * 0.05) : Math.max(7, radius * 0.024));
      const at = side * moa * r.pxPerMoa;
      bars.push([at - thin / 2, -size / 2, thin, size]);
      bars.push([-size / 2, at - thin / 2, size, thin]);
    }
  }
  return bars;
}

function ringRadius(pxPerMoa: number): number {
  return Math.min(7, Math.max(4.5, pxPerMoa));
}

/** The default cross: a thin line over the whole glass, a mark every MOA and a number every five. */
export function paintScaleReticle(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, r: ScaleReticle): void {
  const { label } = scaleSteps(r.pxPerMoa);
  const pale = "#f4f6ea";
  const edge = "rgba(10, 13, 9, 0.9)";
  const font = Math.max(15, radius * 0.056);
  const path = new Path2D();
  for (const bar of scaleBars(radius, r)) path.rect(...bar);
  const ring = new Path2D();
  ring.arc(0, 0, ringRadius(r.pxPerMoa), 0, Math.PI * 2);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((r.cantDeg * Math.PI) / 180);
  ctx.lineJoin = "miter";
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke(path);
  ctx.lineWidth = 3.4;
  ctx.stroke(ring);
  ctx.strokeStyle = pale;
  ctx.lineWidth = 1.4;
  ctx.stroke(ring);
  ctx.fillStyle = pale;
  ctx.fill(path);

  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = edge;
  ctx.textBaseline = "middle";
  const text = (value: string, x: number, y: number) => {
    ctx.strokeText(value, x, y);
    ctx.fillText(value, x, y);
  };
  ctx.font = `700 ${font}px "Source Sans 3", sans-serif`;
  const beside = Math.max(15, radius * 0.05) / 2 + 4;
  // Zoomed out, the first number alone says little. Four of them in a row do.
  const top = Math.max(NUMBERED_MOA, label * 4);
  // Along the flat arm numbers can touch. Then only every second or fourth one stays.
  const flat = [1, 2, 4].find((every) => every * label * r.pxPerMoa >= font * 1.7) ?? 8;
  for (let moa = label; moa <= top && moa * r.pxPerMoa < radius * 0.8; moa += label) {
    const at = moa * r.pxPerMoa;
    ctx.textAlign = "left";
    text(String(moa), beside, at);
    text(String(moa), beside, -at);
    ctx.textAlign = "center";
    if ((moa / label) % flat === 0) {
      text(String(moa), at, -beside - font * 0.42);
      text(String(moa), -at, -beside - font * 0.42);
    }
  }
  ctx.textAlign = "left";
  ctx.font = `600 ${font * 0.86}px "Source Sans 3", sans-serif`;
  if (r.grid) {
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.font = `600 ${font * 0.72}px "Source Sans 3", sans-serif`;
    paintGrid(ctx, radius, r, r.grid.label, text);
    ctx.restore();
  }
  ["MOA", ...r.note].forEach((line, i) => text(line, beside, radius * 0.6 + i * font * 1.15));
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
