import type { AngularUnit } from "../data/schema";
import { yardsToMeters } from "../ballistics/units";

export interface ScopeShot {
  xM: number;
  yM: number;
}

export interface ScopeView {
  distanceYd: number;
  mag: number;
  magMin: number;
  magMax: number;
  unit: AngularUnit;
  shots: ScopeShot[];
  marker: { xM: number; yM: number } | null;
  measuring: boolean;
  cantDeg: number;
  parallaxYd: number;
  boreMode: boolean;
  flash: number;
}

function paperSizeM(distanceYd: number): number {
  if (distanceYd <= 50) return 0.22;
  if (distanceYd <= 100) return 0.30;
  return 0.46;
}

export function drawScope(canvas: HTMLCanvasElement, view: ScopeView): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  if (cssW < 2 || cssH < 2) return;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = cssW;
  const h = cssH;
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * 0.46;

  ctx.fillStyle = "#2a241c";
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  drawRange(ctx, w, h, view);
  drawTarget(ctx, cx, cy, radius, view);
  ctx.restore();

  // Scope housing
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#1a1612";
  ctx.lineWidth = Math.max(10, radius * 0.08);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
  ctx.strokeStyle = "#6a5a42";
  ctx.lineWidth = 2;
  ctx.stroke();

  const paraMiss = Math.abs(view.parallaxYd - view.distanceYd) > view.distanceYd * 0.2;
  if (paraMiss) {
    ctx.fillStyle = "rgba(40, 36, 28, 0.18)";
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (view.flash > 0) {
    ctx.fillStyle = `rgba(255, 244, 214, ${0.28 * view.flash})`;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRange(ctx: CanvasRenderingContext2D, w: number, h: number, view: ScopeView): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#d5ddd4");
  sky.addColorStop(0.42, "#c5d0c4");
  sky.addColorStop(0.43, "#8a9a72");
  sky.addColorStop(1, "#6d7a52");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Distant trees
  ctx.fillStyle = "#4d5c40";
  for (let i = 0; i < 9; i++) {
    const x = (i / 8) * w;
    const th = 28 + (i % 3) * 10;
    ctx.beginPath();
    ctx.moveTo(x - 18, h * 0.42);
    ctx.lineTo(x, h * 0.42 - th);
    ctx.lineTo(x + 18, h * 0.42);
    ctx.fill();
  }

  // Berm
  ctx.fillStyle = "#6b5a3e";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.58);
  ctx.quadraticCurveTo(w * 0.5, h * 0.5, w, h * 0.6);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();

  ctx.fillStyle = "#5a4a32";
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  // Lane boards
  ctx.fillStyle = "#3a2a1c";
  ctx.font = "600 11px Source Sans 3, sans-serif";
  ctx.fillText(`${Math.round(view.distanceYd)} YD`, 16, h * 0.7);
}

function drawTarget(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  view: ScopeView,
): void {
  const rangeM = yardsToMeters(view.distanceYd);
  const paperM = paperSizeM(view.distanceYd);
  // Field of view shrinks with magnification. ~ 7.5° at 5x, scaled.
  const fovRad = (0.13 * 5) / Math.max(view.mag, 1);
  const visibleM = Math.tan(fovRad) * rangeM;
  const pxPerM = (radius * 1.7) / Math.max(visibleM, 0.05);
  const paperPx = paperM * pxPerM;

  // Stand
  ctx.fillStyle = "#3a2a1c";
  ctx.fillRect(cx - 6, cy + paperPx * 0.48, 12, paperPx * 0.55);

  // Paper
  ctx.fillStyle = "#f7f1e4";
  ctx.strokeStyle = "#cbb892";
  ctx.lineWidth = 1;
  ctx.fillRect(cx - paperPx / 2, cy - paperPx / 2, paperPx, paperPx);
  ctx.strokeRect(cx - paperPx / 2, cy - paperPx / 2, paperPx, paperPx);

  // 1-inch grid
  const inchM = 0.0254;
  const inchPx = inchM * pxPerM;
  if (inchPx > 6) {
    ctx.strokeStyle = "rgba(90, 74, 50, 0.18)";
    ctx.lineWidth = 1;
    const half = paperPx / 2;
    for (let x = -half; x <= half; x += inchPx) {
      ctx.beginPath();
      ctx.moveTo(cx + x, cy - half);
      ctx.lineTo(cx + x, cy + half);
      ctx.stroke();
    }
    for (let y = -half; y <= half; y += inchPx) {
      ctx.beginPath();
      ctx.moveTo(cx - half, cy + y);
      ctx.lineTo(cx + half, cy + y);
      ctx.stroke();
    }
  }

  // Aiming diamond
  ctx.strokeStyle = "#1c1914";
  ctx.lineWidth = 1.5;
  const d = Math.max(8, inchPx * 0.7);
  ctx.beginPath();
  ctx.moveTo(cx, cy - d);
  ctx.lineTo(cx + d, cy);
  ctx.lineTo(cx, cy + d);
  ctx.lineTo(cx - d, cy);
  ctx.closePath();
  ctx.stroke();

  // Shots: +x right, +y up
  view.shots.forEach((s, i) => {
    const sx = cx + s.xM * pxPerM;
    const sy = cy - s.yM * pxPerM;
    const last = i === view.shots.length - 1;
    const hole = Math.max(3.2, 0.0045 * pxPerM);
    ctx.beginPath();
    ctx.arc(sx, sy, hole + 1.4, 0, Math.PI * 2);
    ctx.fillStyle = "#d9c7a4";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy, hole, 0, Math.PI * 2);
    ctx.fillStyle = last ? "#b4332a" : "#1c1914";
    ctx.fill();
    if (last) {
      ctx.beginPath();
      ctx.arc(sx, sy, hole + 4, 0, Math.PI * 2);
      ctx.strokeStyle = "#b4332a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });

  if (view.marker) {
    const mx = cx + view.marker.xM * pxPerM;
    const my = cy - view.marker.yM * pxPerM;
    ctx.strokeStyle = "#1f4e79";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - 10, my);
    ctx.lineTo(mx + 10, my);
    ctx.moveTo(mx, my - 10);
    ctx.lineTo(mx, my + 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx, my, 12, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawReticle(ctx, cx, cy, radius, pxPerM, view);
}

function drawReticle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  pxPerM: number,
  view: ScopeView,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((view.cantDeg * Math.PI) / 180);
  ctx.strokeStyle = view.boreMode ? "#b4332a" : "#1c1914";
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 1.25;

  const arm = radius * 0.78;
  ctx.beginPath();
  ctx.moveTo(-arm, 0);
  ctx.lineTo(-10, 0);
  ctx.moveTo(10, 0);
  ctx.lineTo(arm, 0);
  ctx.moveTo(0, -arm);
  ctx.lineTo(0, -10);
  ctx.moveTo(0, 10);
  ctx.lineTo(0, arm);
  ctx.stroke();

  // Hash marks: 1 MOA or 0.2 MRAD, FFP so they stay true on the target.
  const stepM =
    view.unit === "MOA"
      ? Math.tan((1 * Math.PI) / (180 * 60)) * yardsToMeters(view.distanceYd)
      : 0.0002 * yardsToMeters(view.distanceYd);
  const stepPx = stepM * pxPerM;
  if (stepPx > 4) {
    for (let i = 1; i <= 10; i++) {
      const p = i * stepPx;
      const tick = i % 5 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(p, -tick);
      ctx.lineTo(p, tick);
      ctx.moveTo(-p, -tick);
      ctx.lineTo(-p, tick);
      ctx.moveTo(-tick, p);
      ctx.lineTo(tick, p);
      ctx.moveTo(-tick, -p);
      ctx.lineTo(tick, -p);
      ctx.stroke();
    }
  }

  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Convert a canvas pointer to target metres. */
export function pointerToTargetM(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
  view: ScopeView,
): { xM: number; yM: number } {
  const rect = canvas.getBoundingClientRect();
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const radius = Math.min(rect.width, rect.height) * 0.46;
  const rangeM = yardsToMeters(view.distanceYd);
  const fovRad = (0.13 * 5) / Math.max(view.mag, 1);
  const visibleM = Math.tan(fovRad) * rangeM;
  const pxPerM = (radius * 1.7) / Math.max(visibleM, 0.05);
  const xM = (clientX - rect.left - cx) / pxPerM;
  const yM = -(clientY - rect.top - cy) / pxPerM;
  return { xM, yM };
}
