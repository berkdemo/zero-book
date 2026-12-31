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

export type PaperKind = "grid" | "zero" | "nra" | "ipsc" | "steel" | "mishen4" | "issf50" | "nraSr1";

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

function sightBull(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = "#f4f7fb";
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.15, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1d4f9a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(29,79,154,0.45)";
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * r * 0.35, y - r * 0.7);
    ctx.lineTo(x + i * r * 0.35, y + r * 0.7);
    ctx.moveTo(x - r * 0.85, y + i * r * 0.28);
    ctx.lineTo(x + r * 0.85, y + i * r * 0.28);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
  ctx.stroke();
}

export function paperTexture(kind: PaperKind): THREE.DataTexture {
  const s = 512;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d")!;
  ((ctx: CanvasRenderingContext2D, s: number) => {
    if (kind === "mishen4") {
      ctx.fillStyle = "#1f5fbf";
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = "#f7fbff";
      ctx.font = `700 ${Math.floor(s * 0.045)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Мішень №4 V", s / 2, s * 0.07);
      const rings = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((value) => ({ value, diameterM: (11 - value) * 0.05 }));
      drawRings(ctx, s, 0.55, rings, "#f4f8ff");
      const ten = (0.025 / 0.55) * s;
      ctx.fillStyle = "#f7fbff";
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, ten, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(29,79,154,0.55)";
      ctx.lineWidth = 1;
      for (let p = -3; p <= 3; p++) {
        ctx.beginPath();
        ctx.moveTo(s / 2 + p * ten * 0.28, s / 2 - ten);
        ctx.lineTo(s / 2 + p * ten * 0.28, s / 2 + ten);
        ctx.moveTo(s / 2 - ten, s / 2 + p * ten * 0.28);
        ctx.lineTo(s / 2 + ten, s / 2 + p * ten * 0.28);
        ctx.stroke();
      }
      ctx.fillStyle = "#1f5fbf";
      ctx.font = `700 ${Math.floor(s * 0.04)}px sans-serif`;
      ctx.fillText("10", s / 2, s / 2 + ten * 0.15);
      sightBull(ctx, s * 0.16, s * 0.16, s * 0.09);
      sightBull(ctx, s * 0.84, s * 0.16, s * 0.09);
      sightBull(ctx, s * 0.16, s * 0.86, s * 0.09);
      sightBull(ctx, s * 0.84, s * 0.86, s * 0.09);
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
    if (kind === "steel") {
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
  })(ctx, s);
  // Copy the pixels off the canvas. A live canvas can go blank after the GPU upload,
  // and an opaque paper material then draws that blank face as black.
  const pixels = ctx.getImageData(0, 0, s, s);
  const tex = new THREE.DataTexture(pixels.data, s, s, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
