/** Side and top drawings of one bullet's path. Heights are stretched, distance is not, unless the true proportions are asked for. */

import type { UnitSystem } from "../ballistics/units";
import { offsetToMoa } from "../ballistics/units";
import { sightCrossings, type Flight, type FlightPoint } from "../game/flight";
import { length, num } from "../game/hitReport";

const PAPER = "#f7f1e3";
const INK = "#2b2721";
const SOFT = "#6d6557";
const GRID = "rgba(43, 39, 33, 0.1)";
const SIGHT = "#1f5fa8";
const BULLET = "#c8402f";

export interface DiagramOptions {
  view: "side" | "top";
  lang: "tr" | "en";
  units: UnitSystem;
  /** Size of the target sheet, metres. */
  paper: { w: number; h: number };
  /** Draw the path only up to here and put the bullet there, metres. */
  upTo?: number;
  /** Height and distance at one scale, as the path really looks. */
  trueScale?: boolean;
  /** Distance under the mouse, metres. */
  probe?: number | null;
}

function niceStep(span: number, count: number): number {
  const raw = span / count;
  const ten = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * ten).find((s) => s >= raw) ?? raw;
}

export function pointAt(f: Flight, x: number): FlightPoint {
  const k = (Math.min(f.rangeM, Math.max(0, x)) / f.rangeM) * (f.points.length - 1);
  const a = f.points[Math.floor(k)];
  const b = f.points[Math.min(f.points.length - 1, Math.floor(k) + 1)];
  const u = k % 1;
  const mix = (p: number, q: number) => p + (q - p) * u;
  return { t: mix(a.t, b.t), x, y: mix(a.y, b.y), z: mix(a.z, b.z), speed: mix(a.speed, b.speed) };
}

/** Offset of the bullet from the line the player looked along. */
export function fromSight(f: Flight, p: FlightPoint, view: "side" | "top"): number {
  const u = p.x / f.rangeM;
  return view === "side" ? p.y - f.aim.yM * u : p.z - f.aim.xM * u;
}

export function drawFlight(canvas: HTMLCanvasElement, f: Flight, o: DiagramOptions): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 280;
  const h = canvas.clientHeight || 150;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);

  const tr = o.lang === "tr";
  const side = o.view === "side";
  const small = w < 380;
  const font = small ? 11 : 13;
  const left = small ? 34 : 46;
  const right = w - (small ? 78 : 128);
  const top = small ? 26 : 32;
  const bottom = h - (small ? 20 : 26);
  const unit = o.units === "metric" ? 100 : 39.3701;
  const unitName = o.units === "metric" ? "cm" : "in";
  const seen = f.points.map((p) => fromSight(f, p, o.view));
  const end = seen[seen.length - 1];
  const centre = side ? -f.aim.yM : -f.aim.xM;
  // Sideways, right is drawn downward: the reader stands at the rifle and looks along the page.
  const flip = side ? 1 : -1;
  const half = Math.min((side ? o.paper.h : o.paper.w) / 2, Math.max(0.06, Math.abs(end) * 1.2));
  const values = [...seen, centre - half, centre + half, 0.02, -0.02, side ? 0 : f.calmZ[f.calmZ.length - 1] - f.aim.xM].map((v) => v * flip);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const air = (hi - lo) * 0.08;
  lo -= air;
  hi += air;
  const flat = Boolean(o.trueScale);
  if (flat) {
    const reach = ((bottom - top) / (right - left)) * f.rangeM;
    const middle = (hi + lo) / 2;
    lo = middle - reach / 2;
    hi = middle + reach / 2;
  }
  const X = (m: number) => left + (m / f.rangeM) * (right - left);
  const Y = (v: number) => top + ((hi - v * flip) / (hi - lo)) * (bottom - top);
  const text = (value: string, x: number, y: number, align: CanvasTextAlign = "left", color = SOFT, weight = 500, size = font) => {
    ctx.font = `${weight} ${size}px "Source Sans 3", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 4;
    ctx.strokeText(value, x, y);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, color: string, width = 1, dash: number[] = []) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  const step = niceStep((hi - lo) * unit, small ? 3 : 5) / unit;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    const y = Y(v * flip);
    line(left, y, right, y, GRID);
    const shown = Math.round(v * unit * 10) / 10;
    text(side ? `${shown < 0 ? "−" : ""}${num(shown, step * unit < 1 ? 1 : 0, o.lang)}` : num(shown, step * unit < 1 ? 1 : 0, o.lang), left - 6, y, "right", SOFT, 500, font - 1);
  }
  const stepX = niceStep(f.rangeM, small ? 3 : 6);
  for (let m = 0; m <= f.rangeM + 0.01; m += stepX) {
    line(X(m), bottom, X(m), bottom + 4, SOFT);
    text(`${Math.round(m)}${m + stepX > f.rangeM + 0.01 ? " m" : ""}`, X(m), bottom + 13, "center", SOFT, 500, font - 1);
  }
  line(left, bottom, right, bottom, SOFT);
  text(side ? (tr ? "YANDAN" : "FROM THE SIDE") : tr ? "ÜSTTEN" : "FROM ABOVE", 10, 13, "left", INK, 700);
  if (!small && flat) text(tr ? `${unitName}, gerçek oran` : `${unitName}, true proportions`, tr ? 78 : side ? 118 : 100, 13);
  else if (!small) text(side ? (tr ? `${unitName}, yükseklik büyütülmüş` : `${unitName}, height stretched`) : tr ? `${unitName}, yan kayma büyütülmüş` : `${unitName}, sideways stretched`, tr ? 78 : side ? 118 : 100, 13);

  // The sheet at the far end, seen edge-on, with its bull.
  const sheet = 7;
  ctx.fillStyle = "#fffdf6";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  const y0 = Math.min(Y(centre - half), Y(centre + half));
  const y1 = Math.max(Y(centre - half), Y(centre + half));
  ctx.fillRect(right, y0, sheet, y1 - y0);
  ctx.strokeRect(right, y0, sheet, y1 - y0);
  ctx.fillStyle = INK;
  ctx.fillRect(right, Y(centre) - 2, sheet, 4);

  // Where the same bullet would have gone in still air, and where the three winds meet.
  if (!side && Math.abs(f.driftM) > 0.002) {
    const calm = f.points.map((p, i) => Y(f.calmZ[i] - (f.aim.xM * p.x) / f.rangeM));
    if (f.zones) [1, 2].forEach((k) => line(X((f.rangeM * k) / 3), top, X((f.rangeM * k) / 3), bottom, SOFT, 1, [2, 4]));
    for (let i = 4; i < calm.length; i += 4) if (i % 8) line(X(f.points[i - 4].x), calm[i - 4], X(f.points[i].x), calm[i], INK, 1.5);
    text(tr ? "rüzgârsız" : "no wind", X(f.rangeM * 0.8), calm[Math.floor(calm.length * 0.8)] + (f.driftM > 0 ? -11 : 12), "center", INK, 600);
  }
  // Line of sight, then the bullet.
  line(X(0), Y(0), right, Y(0), SIGHT, 2, [7, 5]);
  const upTo = o.upTo ?? f.rangeM;
  const path = (from: number, to: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = BULLET;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    f.points.forEach((p, i) => {
      if (p.x < from || p.x > to) return;
      ctx.lineTo(X(p.x), Y(seen[i]));
    });
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  if (upTo < f.rangeM) path(0, f.rangeM, 0.25);
  path(0, upTo, 1);

  // Rifle: a plain stroke under the scope.
  if (side) {
    ctx.fillStyle = INK;
    ctx.fillRect(4, Y(-f.sightHeightM) - 2, left - 6, 4);
  }

  const dot = (x: number, y: number, r: number, color: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  // Name the lines where they are furthest apart, so the words sit clear of both.
  const at = f.rangeM * (side ? 0.62 : 0.4);
  const gapHere = Y(fromSight(f, pointAt(f, at), o.view)) - Y(0);
  const lift = gapHere > 0 ? -12 : 13;
  text(tr ? "nişan hattı" : "line of sight", X(at), Y(0) + lift, "center", SIGHT, 600);

  // At one scale the peak and the zeros lie on the line of sight, and their names would lie on each other.
  if (!flat && side && f.apex.y > 0.004 && f.apex.x > f.rangeM * 0.04 && f.apex.x < f.rangeM * 0.97 && upTo >= f.apex.x) {
    dot(X(f.apex.x), Y(f.apex.y), 4, BULLET);
    text(
      `${tr ? "tepe" : "peak"} ${length(f.apex.y, o.units, o.lang)} · ${Math.round(f.apex.x)} m`,
      Math.min(right - 60, Math.max(left + 62, X(f.apex.x))),
      Y(f.apex.y) - 13,
      "center",
      INK,
    );
  }
  if (side && !flat) {
    const cross = sightCrossings(f);
    // Two marks on top of each other would only blot the line.
    const marks = [[cross.near, tr ? "yakın sıfır" : "near zero"], [cross.far, tr ? "uzak sıfır" : "far zero"]] as const;
    marks.forEach(([x, name], i) => {
      if (x === null || upTo < x) return;
      dot(X(x), Y(0), 4, SIGHT);
      text(`${name} ${Math.round(x)} m`, Math.min(right - 44, Math.max(left + 44, X(x))), Y(0) + (i ? 15 : 28), "center", INK, 600);
    });
  }
  if (side) {
    const scale = (bottom - top) / (hi - lo) / ((right - left) / f.rangeM);
    text(`${tr ? "dikey" : "vertical"} ×${Math.round(scale)}`, right - 2, top - 10, "right", SOFT, 600, font - 1);
  }
  if (upTo >= f.rangeM) {
    dot(right, Y(end), 5, BULLET);
    const x = right + sheet + 7;
    const y = Y(end);
    if (Math.abs(y - Y(0)) > 10) {
      line(x, Y(0), x, y, INK, 1.5);
      line(x - 3, Y(0), x + 3, Y(0), INK, 1.5);
      line(x - 3, y, x + 3, y, INK, 1.5);
    }
    const word = side ? (end < 0 ? (tr ? "altta" : "low") : tr ? "üstte" : "high") : end < 0 ? (tr ? "solda" : "left") : tr ? "sağda" : "right";
    const mid = Math.min(bottom - 10, Math.max(top + 10, (Y(0) + y) / 2));
    text(`${length(end, o.units, o.lang)} ${small ? "" : word}`, x + 7, mid - 8, "left", INK, 700, small ? 11 : 14);
    text(small ? word : `${num(offsetToMoa(end, f.rangeM), 1, o.lang)} MOA`, x + 7, mid + 8, "left", SOFT, 500, font);
  } else dot(X(upTo), Y(fromSight(f, pointAt(f, upTo), o.view)), 6, BULLET);

  if (o.probe != null && o.probe >= 0 && o.probe <= f.rangeM) {
    const p = pointAt(f, o.probe);
    const v = fromSight(f, p, o.view);
    line(X(p.x), top, X(p.x), bottom, SOFT, 1);
    dot(X(p.x), Y(v), 4, INK);
    const word = side ? (v < 0 ? "−" : "+") : "";
    const tip = `${Math.round(p.x)} m · ${word}${length(v, o.units, o.lang)}${side ? "" : v < 0 ? (tr ? " sol" : " left") : tr ? " sağ" : " right"} · ${Math.round(p.speed)} m/s · ${num(p.t, 2, o.lang)} s`;
    ctx.font = `600 ${font}px "Source Sans 3", sans-serif`;
    const wide = ctx.measureText(tip).width + 14;
    const tx = Math.min(w - wide - 4, Math.max(4, X(p.x) - wide / 2));
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(tx, top - 9, wide, 20, 5);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.textAlign = "left";
    ctx.fillText(tip, tx + 7, top + 1);
  }
}

/** Reads distance, height, speed and time under the mouse. */
export function probeFlight(canvas: HTMLCanvasElement, f: Flight, redraw: (probe: number | null) => void): void {
  canvas.addEventListener("pointermove", (e) => {
    const box = canvas.getBoundingClientRect();
    const small = box.width < 380;
    const left = small ? 34 : 46;
    const right = box.width - (small ? 78 : 128);
    const m = ((e.clientX - box.left - left) / (right - left)) * f.rangeM;
    redraw(m >= 0 && m <= f.rangeM ? m : null);
  });
  canvas.addEventListener("pointerleave", () => redraw(null));
}
