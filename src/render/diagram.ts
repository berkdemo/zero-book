import type { Atmosphere } from "../ballistics/atmosphere";
import { pathVsLos, trajectoryFromZero, type LoadSpec, type ZeroedShot } from "../ballistics/solver";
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

/** Side view is height. Top view is wind drift. The miss mark is the last hole. */
export function drawMissReplay(
  canvas: HTMLCanvasElement,
  shot: ZeroedShot,
  miss: { xM: number; yM: number },
  rangeM: number,
  view: "side" | "top",
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 280;
  const h = canvas.clientHeight || 140;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#f3ead7";
  ctx.fillRect(0, 0, w, h);

  const { samples } = trajectoryFromZero(shot, rangeM + 2);
  const pts = samples.filter((s) => s.x >= 0 && s.x <= rangeM + 0.5);
  const vals = pts.map((s) => (view === "side" ? s.y : s.z) * 100);
  const end = view === "side" ? miss.yM * 100 : miss.xM * 100;
  const minV = Math.min(-8, end, ...vals);
  const maxV = Math.max(8, end, ...vals);
  const pad = 22;
  const xOf = (m: number) => pad + (m / Math.max(rangeM, 1)) * (w - pad * 2);
  const yOf = (cm: number) => pad + ((maxV - cm) / (maxV - minV || 1)) * (h - pad * 2);

  ctx.strokeStyle = "#1f4e79";
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(xOf(0), yOf(0));
  ctx.lineTo(xOf(rangeM), yOf(0));
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#b4332a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach((s, i) => {
    const cm = (view === "side" ? s.y : s.z) * 100;
    if (i === 0) ctx.moveTo(xOf(s.x), yOf(cm));
    else ctx.lineTo(xOf(s.x), yOf(cm));
  });
  ctx.stroke();

  ctx.fillStyle = "#1c1914";
  ctx.beginPath();
  ctx.arc(xOf(rangeM), yOf(end), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5c564c";
  ctx.font = "12px Source Sans 3, sans-serif";
  ctx.fillText(view === "side" ? "side · cm" : "top · cm", 8, 14);
  ctx.fillText(`${Math.round(rangeM)} m`, w - 48, h - 8);
}
