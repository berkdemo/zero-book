import { targetById, type TargetId } from "../data/targets";
import * as THREE from "three";

function canvasTexture(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w = 256,
  h = w,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function noise(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[], count: number, size: number): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(Math.random() * w, Math.random() * h, size, size * (0.6 + Math.random()));
  }
}

export function grassTexture(dry: boolean): THREE.CanvasTexture {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = dry ? "#b7a56a" : "#6a7848";
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, dry ? ["#a89458", "#c4b27a", "#8f7d48", "#d2c08a"] : ["#5c6b3c", "#7d8c54", "#4e5c34", "#8a965c"], 4200, 2);
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = dry ? "rgba(90,70,30,0.35)" : "rgba(40,55,24,0.35)";
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 4 - Math.random() * 6);
      ctx.stroke();
    }
  }, 512);
}

export function dirtTexture(): THREE.CanvasTexture {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#7a5c3a";
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, ["#6a4e30", "#8c6c46", "#5c4228", "#9a7850"], 1800, 3);
  }, 512);
}

export function gravelTexture(): THREE.CanvasTexture {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#8d8474";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const g = 110 + Math.floor(Math.random() * 70);
      ctx.fillStyle = `rgb(${g},${g - 8},${g - 18})`;
      ctx.beginPath();
      ctx.ellipse(Math.random() * w, Math.random() * h, 1.2 + Math.random() * 2.2, 1 + Math.random() * 1.6, Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }
  }, 512);
}

export function woodTexture(dark = false): THREE.CanvasTexture {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = dark ? "#5a3d24" : "#8a6238";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.strokeStyle = `rgba(40, 24, 12, ${0.08 + (y % 9) * 0.01})`;
      ctx.beginPath();
      ctx.moveTo(0, y + Math.sin(y * 0.2) * 1.5);
      ctx.lineTo(w, y + Math.sin(y * 0.17) * 2);
      ctx.stroke();
    }
    noise(ctx, w, h, ["rgba(255,220,170,0.08)", "rgba(40,20,8,0.08)"], 200, 8);
  }, 256);
}

export function roofTexture(): THREE.CanvasTexture {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#6e675c";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 10) {
      ctx.fillStyle = x % 20 === 0 ? "#7d7568" : "#5e584e";
      ctx.fillRect(x, 0, 8, h);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(x, 0, 2, h);
    }
  }, 256);
}

export function skyTexture(top: string, horizon: string): THREE.CanvasTexture {
  const tex = canvasTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(0.55, horizon);
    g.addColorStop(1, horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 16, 256);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function labelTexture(text: string, bg: string, fg: string, w = 256, h = 128): THREE.CanvasTexture {
  const tex = canvasTexture((ctx, cw, ch) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = "rgba(28,25,20,0.35)";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, cw - 8, ch - 8);
    ctx.fillStyle = fg;
    ctx.font = `700 ${Math.floor(ch * 0.55)}px "Barlow Condensed", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cw / 2, ch / 2 + 2);
  }, w, h);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export type PaperKind = TargetId;

function drawRings(
  ctx: CanvasRenderingContext2D,
  s: number,
  faceM: number,
  rings: { value: number; diameterM: number }[],
  stroke: string,
): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.5, s * 0.004);
  for (const ring of rings) {
    const r = (ring.diameterM / 2 / faceM) * s;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = stroke;
  ctx.font = `700 ${Math.floor(s * 0.035)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const ring of rings) {
    if (ring.value >= 10 || ring.value < 5) continue;
    const r = ((ring.diameterM - 0.025) / 2 / faceM) * s;
    ctx.fillText(String(ring.value), s / 2, s / 2 + r);
  }
}

const VBULL_BLUE = "#0793cf";
/** Sheet pixels per metre. The 1 cm grid gets about 34 px, so the close view stays sharp. */
const SHEET_PX = 3440;

/** White aiming circle with the 1 cm grid, cross and inner circle. All four corners and the centre use it. */
function aimingCircle(ctx: CanvasRenderingContext2D, x: number, y: number, outline: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = VBULL_BLUE;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 0.0005;
  ctx.beginPath();
  for (let i = -4; i <= 4; i++) {
    ctx.moveTo(i * 0.01, -0.05);
    ctx.lineTo(i * 0.01, 0.05);
    ctx.moveTo(-0.05, i * 0.01);
    ctx.lineTo(0.05, i * 0.01);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 0.0019;
  ctx.beginPath();
  ctx.moveTo(-0.05, 0);
  ctx.lineTo(0.05, 0);
  ctx.moveTo(0, -0.05);
  ctx.lineTo(0, 0.05);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = VBULL_BLUE;
  ctx.lineWidth = 0.0019;
  ctx.beginPath();
  ctx.arc(0, 0, 0.016, 0, Math.PI * 2);
  ctx.stroke();
  if (outline) {
    ctx.beginPath();
    ctx.arc(0, 0, 0.05, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = VBULL_BLUE;
  ctx.beginPath();
  ctx.arc(0, 0, 0.0024, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The owner's sheet, drawn in metres from the ring centre with y down. */
function drawMishen4(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const W = 0.21;
  const H = 0.297;
  ctx.save();
  ctx.fillStyle = "#fdfdfb";
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / (2 * W), h / (2 * H));
  // Text is laid out in millimetres. A canvas font a few thousandths of a unit tall does not render.
  const text = (value: string, xMm: number, yMm: number, sizeMm: number, color: string, align: CanvasTextAlign = "center") => {
    ctx.save();
    ctx.scale(0.001, 0.001);
    ctx.fillStyle = color;
    ctx.font = `700 ${sizeMm}px Montserrat, "Source Sans 3", Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, xMm, yMm);
    ctx.restore();
  };
  text("Мішень №4 V", 0, -267, 13.5, VBULL_BLUE);

  // Shoulders: full width below the notches, and a block above them that ends on the 6-ring arc.
  ctx.fillStyle = VBULL_BLUE;
  ctx.fillRect(-W, -0.07, W * 2, 0.32);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 0.25, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillRect(-0.115, -0.25, 0.23, 0.19);
  // The arc reaches past the block and runs under the corner circles.
  ctx.beginPath();
  ctx.moveTo(-0.115, -0.17);
  ctx.lineTo(-0.115, -0.26);
  ctx.lineTo(-0.14, -0.26);
  ctx.lineTo(-0.14, -0.19);
  ctx.moveTo(0.115, -0.17);
  ctx.lineTo(0.115, -0.26);
  ctx.lineTo(0.14, -0.26);
  ctx.lineTo(0.14, -0.19);
  ctx.fill();
  ctx.restore();

  // Rings are white on the blue. On the white notches the 7 ring shows as a hairline of blue.
  ctx.lineWidth = 0.0005;
  ctx.strokeStyle = "rgba(7, 147, 207, 0.55)";
  ctx.beginPath();
  ctx.arc(0, 0, 0.2, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(-W, -0.07, W * 2, 0.32);
  ctx.rect(-0.115, -0.25, 0.23, 0.18);
  ctx.clip();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 0.0021;
  for (const r of [0.1, 0.15, 0.2, 0.25]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-W, 0);
  ctx.lineTo(W, 0);
  ctx.moveTo(0, -0.25);
  ctx.lineTo(0, 0.25);
  ctx.stroke();
  ctx.restore();
  [9, 8, 7, 6].forEach((value, i) => text(String(value), -10, 75 + i * 50, 18, "#ffffff"));

  aimingCircle(ctx, 0, 0, false);
  for (const side of [-1, 1]) {
    aimingCircle(ctx, side * 0.14, -0.22, true);
    aimingCircle(ctx, side * 0.14, 0.18, false);
  }

  // Footer. The logo, code and emblem are simplified stand-ins.
  ctx.fillStyle = VBULL_BLUE;
  ctx.beginPath();
  ctx.arc(-0.192, 0.268, 0.0035, 0, Math.PI * 2);
  ctx.fill();
  text("VBULL", -186, 268.5, 7, VBULL_BLUE, "left");
  text("vbull.cc", -191, 278, 6, VBULL_BLUE, "left");
  for (let y = 0; y < 13; y++) {
    for (let x = 0; x < 13; x++) {
      const corner = (x < 4 || x > 8) && (y < 4 || y > 8) && !(x > 8 && y > 8);
      const cx = x > 8 ? 12 - x : x;
      const cy = y > 8 ? 12 - y : y;
      const on = corner ? cx === 0 || cy === 0 || (cx < 3 && cy < 3 && cx * cy === 1) || cx === 3 || cy === 3 : (x * 7 + y * 11 + x * y) % 5 < 2;
      if (on) ctx.fillRect(-0.15 + x * 0.0014, 0.263 + y * 0.0014, 0.00145, 0.00145);
    }
  }
  ctx.strokeStyle = VBULL_BLUE;
  ctx.lineWidth = 0.0004;
  ["Стрілець", "Зброя", "Локація", "Дата"].forEach((label, i) => {
    const x = -110 + i * 72;
    ctx.beginPath();
    ctx.moveTo(x / 1000, 0.272);
    ctx.lineTo((x + 55) / 1000, 0.272);
    ctx.stroke();
    text(label, x, 277, 4.4, VBULL_BLUE, "left");
  });
  ctx.lineWidth = 0.0006;
  for (const r of [0.0088, 0.0066]) {
    ctx.beginPath();
    ctx.arc(0.189, 0.272, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0.189, 0.2675);
  ctx.lineTo(0.193, 0.273);
  ctx.lineTo(0.189, 0.277);
  ctx.lineTo(0.185, 0.273);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Round club bullseye: white face, black rings, orange centre. Transparent outside the disc. */
function drawBull(ctx: CanvasRenderingContext2D, s: number): void {
  const c = s / 2;
  const disc = (r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c, c, r * s, 0, Math.PI * 2);
    ctx.fill();
  };
  disc(0.5, "#1b1b1a");
  disc(0.494, "#fbfaf5");
  for (let i = 4; i >= 1; i--) {
    disc(i * 0.1 + 0.006, "#1b1b1a");
    disc(i * 0.1 - 0.006, i === 1 ? "#f0641e" : i === 3 ? "#f0641e" : "#fbfaf5");
  }
  ctx.strokeStyle = "#1b1b1a";
  ctx.lineWidth = s * 0.005;
  ctx.beginPath();
  ctx.moveTo(c - s * 0.04, c);
  ctx.lineTo(c + s * 0.04, c);
  ctx.moveTo(c, c - s * 0.04);
  ctx.lineTo(c, c + s * 0.04);
  ctx.stroke();
  ctx.fillStyle = "#1b1b1a";
  ctx.font = `700 ${Math.floor(s * 0.055)}px "Barlow Condensed", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  [9, 8, 7, 6].forEach((value, i) => ctx.fillText(String(value), c, c + s * (0.15 + i * 0.1)));
}

/** One bullet hole in stapled paper: backer showing, grey wipe ring, torn white lip. Overlaps tear wider. */
export function holeTexture(torn: boolean, start = 17): THREE.CanvasTexture {
  const tex = canvasTexture((ctx, w) => {
    const c = w / 2;
    let seed = torn ? 91 : start;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blob = (r: number, rough: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const k = r * (1 + (rnd() - 0.5) * rough);
        ctx.lineTo(c + Math.cos(a) * k, c + Math.sin(a) * k);
      }
      ctx.fill();
    };
    blob(w * 0.44, torn ? 0.5 : 0.28, "rgba(250, 249, 244, 0.95)");
    blob(w * 0.34, torn ? 0.34 : 0.1, "#77756f");
    blob(w * 0.27, torn ? 0.4 : 0.14, "#5b4426");
    blob(w * 0.21, torn ? 0.5 : 0.2, "#17120c");
  }, 128);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Lead splash on painted steel: bare grey where the paint went, streaks thrown outward. */
export function splashTexture(): THREE.CanvasTexture {
  const tex = canvasTexture((ctx, w) => {
    const c = w / 2;
    let seed = 47;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ctx.strokeStyle = "rgba(74, 76, 78, 0.8)";
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2;
      const r = w * (0.22 + rnd() * 0.26);
      ctx.lineWidth = w * (0.006 + rnd() * 0.02);
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * w * 0.14, c + Math.sin(a) * w * 0.14);
      ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = "#6d7072";
    ctx.beginPath();
    ctx.arc(c, c, w * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d3f41";
    ctx.beginPath();
    ctx.arc(c, c, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }, 128);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Corrugated-brown backer board behind the sheet. */
/** `sheet`: share of the board that the paper covers. Its edge leaves a soft dark line on the board. */
export function cardboardTexture(sheet?: [number, number]): THREE.CanvasTexture {
  return canvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#b08a5b";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 ? "rgba(90, 62, 32, 0.10)" : "rgba(255, 232, 196, 0.10)";
      ctx.fillRect(x, 0, 3, h);
    }
    noise(ctx, w, h, ["rgba(70,46,22,0.16)", "rgba(230,200,160,0.14)"], 500, 3);
    if (sheet) {
      const [pw, ph] = [sheet[0] * w, sheet[1] * h];
      ctx.shadowColor = "rgba(24, 14, 6, 0.75)";
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = "#3a2a18";
      ctx.fillRect((w - pw) / 2, (h - ph) / 2, pw, ph);
      // Seen while the sheet is changed: clean board where the paper has kept the sun off.
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#c2a070";
      ctx.fillRect((w - pw) / 2 + 2, (h - ph) / 2 + 2, pw - 4, ph - 4);
    }
  }, 256);
}

/** The face as a canvas. `used` adds a few old holes, for the neighbours' stands. */
export function paperCanvas(kind: PaperKind, used = false): HTMLCanvasElement {
  const sheet = kind === "mishen4";
  const s = kind === "bull" || kind === "mr1fc" || kind === "lrfc" ? 1024 : 512;
  const canvas = document.createElement("canvas");
  canvas.width = sheet ? Math.round(0.42 * SHEET_PX) : s;
  canvas.height = sheet ? Math.round(0.594 * SHEET_PX) : s;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  drawPaper(ctx, s, kind);
  if (used) {
    const at = [[0.02, 0.03], [-0.03, 0.05], [0.05, -0.02], [-0.07, -0.05], [0.1, 0.09], [0.015, 0.045], [-0.02, -0.11], [0.13, -0.17]];
    for (const [x, y] of at) {
      const px = canvas.width / 2 + x * SHEET_PX;
      const py = canvas.height / 2 - y * SHEET_PX;
      for (const [r, color] of [[18, "#f7f5ee"], [13, "#77756f"], [9, "#17120c"]] as const) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return canvas;
}

function drawPaper(ctx: CanvasRenderingContext2D, s: number, kind: PaperKind): void {
  if (kind === "mishen4") {
    drawMishen4(ctx, ctx.canvas.width, ctx.canvas.height);
    return;
  }
  if (kind === "bull") {
    drawBull(ctx, s);
    return;
  }
  if (kind === "mr1fc" || kind === "lrfc") {
    const face = targetById(kind);
    const black = face.rings.filter((r) => r.diameterM < face.blackM!);
    ctx.fillStyle = "#efe6cf";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#1c1914";
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, (face.blackM! / 2 / face.widthM) * s, 0, Math.PI * 2);
    ctx.fill();
    drawRings(ctx, s, face.widthM, black, "#f3efe4");
    drawRings(ctx, s, face.widthM, face.rings.filter((r) => !black.includes(r)), "#1c1914");
    ctx.strokeStyle = "#f3efe4";
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, (face.xRingM! / 2 / face.widthM) * s, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (kind === "issf50" || kind === "nraSr1") {
    ctx.fillStyle = "#f3efe4";
    ctx.fillRect(0, 0, s, s);
    const face = kind === "issf50" ? 0.25 : 0.5334;
    const rings =
      kind === "issf50"
        ? [10.4, 26.4, 42.4, 58.4, 74.4, 90.4, 106.4, 122.4, 138.4, 154.4].map((mm, i) => ({
            value: 10 - i,
            diameterM: mm / 1000,
          }))
        : [3.35, 6.35, 9.35, 12.35, 15.35, 18.35].map((inches, i) => ({
            value: 10 - i,
            diameterM: inches * 0.0254,
          }));
    const blackD = kind === "issf50" ? 0.1124 : 6.35 * 0.0254;
    ctx.fillStyle = "#1c1914";
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, (blackD / 2 / face) * s, 0, Math.PI * 2);
    ctx.fill();
    drawRings(ctx, s, face, rings, kind === "issf50" ? "#f3efe4" : "#1c1914");
    ctx.strokeStyle = "#f3efe4";
    return;
  }
  if (targetById(kind).kind === "steel") {
    const g = ctx.createRadialGradient(s * 0.4, s * 0.35, 10, s * 0.5, s * 0.5, s * 0.5);
    g.addColorStop(0, "#d8d2c4");
    g.addColorStop(0.55, "#8d8680");
    g.addColorStop(1, "#5c5854");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a3632";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = "#2a2622";
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, 8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, s, s);
  if (kind === "grid" || kind === "zero") {
    ctx.strokeStyle = "rgba(40, 62, 92, 0.55)";
    ctx.lineWidth = 1.4;
    const step = kind === "grid" ? s / 8.5 : s / 26;
    for (let p = 0; p <= s; p += step) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, s);
      ctx.moveTo(0, p);
      ctx.lineTo(s, p);
      ctx.stroke();
    }
  }
  if (kind === "nra" || kind === "zero") {
    const rings = kind === "nra" ? [0.42, 0.32, 0.22, 0.12] : [0.38, 0.24, 0.12];
    rings.forEach((r, i) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s * r, 0, Math.PI * 2);
      ctx.fillStyle = i === rings.length - 1 ? "#1c1914" : i % 2 ? "#f6f1e6" : "#1c1914";
      if (kind === "zero" && i < rings.length - 1) ctx.strokeStyle = "#1c1914";
      ctx.fill();
    });
  }
  if (kind === "ipsc") {
    ctx.fillStyle = "#c4a574";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#f3ead7";
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.08);
    ctx.lineTo(s * 0.72, s * 0.22);
    ctx.lineTo(s * 0.78, s * 0.55);
    ctx.lineTo(s * 0.62, s * 0.92);
    ctx.lineTo(s * 0.38, s * 0.92);
    ctx.lineTo(s * 0.22, s * 0.55);
    ctx.lineTo(s * 0.28, s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1c1914";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  if (kind === "grid") {
    ctx.strokeStyle = "#1c1914";
    ctx.lineWidth = 3;
    const c = s / 2;
    const d = s * 0.045;
    ctx.beginPath();
    ctx.moveTo(c, c - d);
    ctx.lineTo(c + d, c);
    ctx.lineTo(c, c + d);
    ctx.lineTo(c - d, c);
    ctx.closePath();
    ctx.stroke();
  }
}

export function paperTexture(kind: PaperKind, used = false): THREE.DataTexture {
  const canvas = paperCanvas(kind, used);
  // Copy the pixels off the canvas. A live canvas can go blank after the GPU upload,
  // and an opaque paper material then draws that blank face as black.
  const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  const tex = new THREE.DataTexture(pixels.data, canvas.width, canvas.height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}
