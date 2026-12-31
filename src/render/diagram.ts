import type { Atmosphere } from "../ballistics/atmosphere";
import { pathVsLos, type LoadSpec } from "../ballistics/solver";
import { inchesToMeters } from "../ballistics/units";

export function drawTrajectory(
  canvas: HTMLCanvasElement,
  load: LoadSpec,
  sightHeightIn: number,
  zeroM: number,
  maxM = 320,
  atmosphere?: Atmosphere,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 280;
  const h = canvas.clientHeight || 180;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = "#f3ead7";
  ctx.fillRect(0, 0, w, h);

  const ranges: number[] = [];
  for (let m = 1; m <= maxM; m += 2) ranges.push(m);
  const path = pathVsLos(
    {
      load,
      sightHeightM: inchesToMeters(sightHeightIn),
      zeroRangeM: zeroM,
      atmosphere,
    },
    ranges,
  );

  const padL = 36;
  const padR = 28;
  const padT = 16;
  const padB = 26;
  const ys = path.map((p) => p.yM * 100);
  const minCm = Math.min(-sightHeightIn * 2.54 - 1, ...ys);
  const maxCm = Math.max(6, ...ys);
  const xOf = (m: number) => padL + (m / maxM) * (w - padL - padR);
  const yOf = (cm: number) => padT + ((maxCm - cm) / (maxCm - minCm)) * (h - padT - padB);

  ctx.strokeStyle = "#1f4e79";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(xOf(0), yOf(0));
  ctx.lineTo(xOf(maxM), yOf(0));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#1f4e79";
  ctx.font = "12px Source Sans 3, sans-serif";
  ctx.fillText("LOS", xOf(maxM * 0.72), yOf(0) - 6);

  ctx.strokeStyle = "#b4332a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  path.forEach((p, i) => {
    const x = xOf(p.rangeM);
    const y = yOf(p.yM * 100);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.fillStyle = "#5c564c";
  for (const m of [50, 100, 200, 300]) {
    if (m > maxM) continue;
    ctx.fillRect(xOf(m), h - padB, 1, 6);
    ctx.fillText(String(m), xOf(m) - 8, h - 8);
  }
  ctx.fillText("m", w - 22, h - 8);
  ctx.fillText("cm", 6, 14);
}
