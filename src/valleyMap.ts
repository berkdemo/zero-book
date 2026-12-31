/** The valley from above, and a free camera to look around before choosing a place. */

import { STANDS, riverX, standById, targetsOf, VALLEY, valleyHeight, waterY, woodAt, type Stand, type ValleyTarget } from "./data/valley";
import type { RangeWorld } from "./render/range3d";
import { FARM, RUINS } from "./render/valleyEnv";

/** Points across the relief picture, and across the page the labels are laid out on. */
const RELIEF = 480;
const SIZE = 330;
const SPAN = VALLEY.east - VALLEY.west;
let relief: HTMLCanvasElement | null = null;

/** Paper map: height tints, hill shading, wood and water. Drawn once. */
function drawRelief(): HTMLCanvasElement {
  if (relief) return relief;
  relief = document.createElement("canvas");
  relief.width = relief.height = RELIEF;
  const ctx = relief.getContext("2d")!;
  const image = ctx.createImageData(RELIEF, RELIEF);
  const step = SPAN / RELIEF;
  const heights = new Float32Array((RELIEF + 1) * (RELIEF + 1));
  for (let j = 0; j <= RELIEF; j++) for (let i = 0; i <= RELIEF; i++) heights[j * (RELIEF + 1) + i] = valleyHeight(VALLEY.west + i * step, VALLEY.north + j * step);
  for (let j = 0; j < RELIEF; j++) {
    for (let i = 0; i < RELIEF; i++) {
      const at = j * (RELIEF + 1) + i;
      const h = heights[at];
      const x = VALLEY.west + i * step;
      const z = VALLEY.north + j * step;
      const light = Math.max(0.62, Math.min(1.18, 0.95 + ((h - heights[at + 1]) * 0.7 + (h - heights[at + RELIEF + 1]) * 0.7) * -0.09));
      const high = Math.min(1, Math.max(0, h / 230));
      const wood = woodAt(x, z) > 0.4;
      let ink = wood ? [168 - high * 14, 184 - high * 22, 132 - high * 10] : [236 - high * 26, 226 - high * 40, 196 - high * 54];
      // Contour lines every 20 m.
      const line = Math.floor(h / 20) !== Math.floor(heights[at + 1] / 20) || Math.floor(h / 20) !== Math.floor(heights[at + RELIEF + 1] / 20);
      if (line) ink = ink.map((c) => c * 0.86);
      if (Math.abs(x - riverX(z)) < 14 && h < waterY(z) + 0.4) ink = [120, 156, 178];
      image.data.set([ink[0] * light, ink[1] * light, ink[2] * light, 255], (j * RELIEF + i) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return relief;
}

export interface MapHost {
  lang: "tr" | "en";
  stand: Stand["id"];
  target: string;
  label: (m: number) => string;
  open: (t: ValleyTarget) => boolean;
  pickStand: (id: Stand["id"]) => void;
  pickTarget: (t: ValleyTarget) => void;
}

export function valleyMap(host: MapHost): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.className = "valley-map";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", host.lang === "tr" ? "Vadi haritası: atış yerleri ve hedefler" : "Valley map: firing positions and targets");
  const dpr = Math.min(3, window.devicePixelRatio || 1) * 1.8;
  canvas.width = canvas.height = Math.round(SIZE * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const stand = standById(host.stand);
  const targets = targetsOf(host.stand);
  // The page of the map is the part this position can see.
  const xs = [...targets.map((t) => t.x), ...STANDS.map((s) => s.x)];
  const zs = [...targets.map((t) => t.z), ...STANDS.map((s) => s.z)];
  const side = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) * 1.16;
  const left = Math.min(VALLEY.east - side, Math.max(VALLEY.west, (Math.max(...xs) + Math.min(...xs) - side) / 2));
  const top = Math.min(VALLEY.south - side, Math.max(VALLEY.north, (Math.max(...zs) + Math.min(...zs) - side) / 2));
  const k = SIZE / side;
  const px = (x: number) => (x - left) * k;
  const py = (z: number) => (z - top) * k;
  ctx.imageSmoothingQuality = "high";
  const cut = RELIEF / SPAN;
  ctx.drawImage(drawRelief(), (left - VALLEY.west) * cut, (top - VALLEY.north) * cut, side * cut, side * cut, 0, 0, SIZE, SIZE);
  ctx.textAlign = "center";
  const write = (text: string, x: number, y: number, ink: string, font: string) => {
    ctx.font = font;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(247, 241, 227, 0.9)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = ink;
    ctx.fillText(text, x, y);
  };
  for (const [place, name] of [[FARM, host.lang === "tr" ? "çiftlik" : "farm"], [RUINS, host.lang === "tr" ? "harabe" : "ruins"]] as const) {
    ctx.fillStyle = "#4a4438";
    ctx.fillRect(px(place.x) - 3, py(place.z) - 3, 6, 6);
    write(name, px(place.x), py(place.z) + 15, "#4a4438", "italic 11px serif");
  }
  const taken: [number, number][] = [];
  for (const t of targets) {
    const [x, y] = [px(t.x), py(t.z)];
    const now = t.id === host.target;
    ctx.globalAlpha = host.open(t) ? 1 : 0.5;
    ctx.strokeStyle = now ? "#b5471f" : "rgba(60, 54, 42, 0.35)";
    ctx.lineWidth = now ? 1.6 : 0.8;
    ctx.beginPath();
    ctx.moveTo(px(stand.x), py(stand.z));
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = now ? "#b5471f" : "#2e2a22";
    ctx.beginPath();
    ctx.arc(x, y, now ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // The numbers last, each moved aside until it is clear of the others.
  for (const t of targets) {
    let [x, y] = [px(t.x), py(t.z) - 7];
    for (let i = 0; i < 12 && taken.some(([a, b]) => Math.abs(a - x) < 36 && Math.abs(b - y) < 12); i++) y -= 6;
    x = Math.min(SIZE - 22, Math.max(22, x));
    taken.push([x, y]);
    ctx.globalAlpha = host.open(t) ? 1 : 0.6;
    write(host.label(t.rangeM), x, y, t.id === host.target ? "#9a3a17" : "#2e2a22", "600 11px 'Source Sans 3', sans-serif");
  }
  ctx.globalAlpha = 1;
  for (const s of STANDS) {
    const [x, y] = [px(s.x), py(s.z)];
    ctx.fillStyle = s.id === host.stand ? "#1f5fa8" : "#f7f1e3";
    ctx.strokeStyle = "#1f3f66";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 7, y + 5);
    ctx.lineTo(x - 7, y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    write(s.name[host.lang].split(",")[0], Math.min(SIZE - 28, Math.max(28, x)), y + 18, "#1f3f66", "600 12px 'Source Sans 3', sans-serif");
  }
  // A scale bar, and north.
  const bar = side > 2000 ? 1000 : side > 900 ? 500 : 200;
  ctx.fillStyle = "#2e2a22";
  ctx.fillRect(12, SIZE - 16, bar * k, 2);
  write(host.label(bar), 12 + (bar * k) / 2, SIZE - 21, "#2e2a22", "11px 'Source Sans 3', sans-serif");
  write(host.lang === "tr" ? "K ↑" : "N ↑", SIZE - 18, 20, "#2e2a22", "700 13px 'Source Sans 3', sans-serif");

  canvas.addEventListener("click", (e) => {
    const box = canvas.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SIZE;
    const y = ((e.clientY - box.top) / box.height) * SIZE;
    const spots = [
      ...STANDS.map((s) => ({ d: Math.hypot(px(s.x) - x, py(s.z) - y) - 4, go: () => host.pickStand(s.id) })),
      ...targets.map((t) => ({ d: Math.hypot(px(t.x) - x, py(t.z) - y), go: () => host.pickTarget(t) })),
    ].sort((a, b) => a.d - b.d);
    if (spots[0].d < 22) spots[0].go();
  });
  return canvas;
}

/** Fly over the land with W A S D and the mouse. Escape or the button goes back to the rifle. */
export function bindScout(world: RangeWorld, lang: "tr" | "en", done: () => void, photo?: () => void): void {
  const down = new Set<string>();
  if (photo) world.startPhoto();
  else world.startScout();
  const tr = lang === "tr";
  const bar = document.createElement("div");
  bar.className = "scout-bar";
  const say = document.createElement("span");
  say.textContent = tr ? "W A S D gez · Q E alçal, yüksel · Shift hızlı · sürükleyip bak" : "W A S D move · Q E down, up · Shift faster · drag to look";
  const back = document.createElement("button");
  back.type = "button";
  back.textContent = tr ? "Tüfeğe dön" : "Back to the rifle";
  if (photo) {
    say.textContent = tr ? "W A S D gez · Q E alçal, yüksel · sürükleyip bak · tekerlek yakınlaştırır" : "W A S D move · Q E down, up · drag to look · wheel zooms";
    const take = document.createElement("button");
    take.type = "button";
    take.textContent = tr ? "Çek (P)" : "Take it (P)";
    take.addEventListener("click", photo);
    bar.append(say, take, back);
  } else bar.append(say, back);
  document.body.append(bar);
  document.body.classList.add("scouting");
  let last = performance.now();
  let on = true;
  const step = (now: number) => {
    if (!on) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const axis = (minus: string, plus: string) => Number(down.has(plus)) - Number(down.has(minus));
    world.moveScout(axis("KeyA", "KeyD"), axis("KeyQ", "KeyE"), axis("KeyS", "KeyW"), dt * (down.has("ShiftLeft") || down.has("ShiftRight") ? 160 : 45) * (photo ? 0.06 : 1));
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  const key = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.type === "keyup") down.delete(e.code);
    else if (e.code === "Escape") stop();
    else if (photo && e.code === "KeyP" && !e.repeat) photo();
    else {
      down.add(e.code);
      if (e.code !== "Tab" && e.code !== "Enter") e.preventDefault();
    }
  };
  const drag = (e: PointerEvent) => {
    if (e.buttons && !(e.target as HTMLElement).closest(".scout-bar")) {
      e.stopImmediatePropagation();
      world.turnScout(e.movementX, e.movementY);
    }
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (photo) world.zoomPhoto(Math.exp(e.deltaY * 0.0012));
  };
  const block = (e: Event) => {
    if (!(e.target as HTMLElement).closest(".scout-bar")) e.stopImmediatePropagation();
  };
  const stop = () => {
    on = false;
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("keyup", key, true);
    window.removeEventListener("pointermove", drag, true);
    window.removeEventListener("pointerdown", block, true);
    window.removeEventListener("wheel", wheel, true);
    window.removeEventListener("hashchange", stop);
    bar.remove();
    document.body.classList.remove("scouting");
    world.stopScout();
    done();
  };
  window.addEventListener("keydown", key, true);
  window.addEventListener("keyup", key, true);
  window.addEventListener("pointermove", drag, true);
  window.addEventListener("pointerdown", block, true);
  window.addEventListener("wheel", wheel, { capture: true, passive: false });
  window.addEventListener("hashchange", stop);
  back.addEventListener("click", stop);
  back.focus();
}
