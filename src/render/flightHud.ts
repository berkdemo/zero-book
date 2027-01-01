/** What is written and shaded on the glass while a bullet flies: its label, the way to it, and the eye shadow of the recoil. */

import { SHOT_FEEL, type TracerInk } from "../data/shotFeel";
import { flightLabel } from "../game/shotClock";
import { glassSide, SCOPE_RADIUS } from "./fov";

export interface FlightHud {
  bullet: { x: number; y: number; rangeM: number; timeS: number; slow: number; on: boolean } | null;
  /** False with the bare eye: then the whole window is the picture. */
  scoped: boolean;
  /** Where the bullet has been, oldest first, and how strongly to draw it. */
  path: { x: number; y: number }[];
  pathFade: number;
  ink: TracerInk;
  /** Where the last bullet came down. */
  hit: { x: number; y: number; on: boolean; steel: boolean; sinceS: number; text: string } | null;
  /** The target, when nothing else is being shown, so that a glass that looks past it can be led back. */
  target: { x: number; y: number } | null;
  targetM: number;
  sinceShotS: number;
  /** Lean of the rifle, degrees, clockwise. Null without a bubble level on the scope. */
  leanDeg: number | null;
  /** Less movement asked for. */
  calm: boolean;
  lang: "tr" | "en";
}

/** Plain colours for the glass, over the lines of the cross. */
const INK: Record<TracerInk, string> = { red: "#ff2a1a", green: "#25d04a", yellow: "#ffc400" };

/** Where the label stands: right of the bullet, left of it near the rim, and never over the cross. */
export function labelPlace(x: number, y: number, r: number, wide: number): { x: number; y: number } {
  const gap = 18;
  const right = Math.hypot(x + gap + wide, y - gap) < r * 0.94;
  let lx = right ? x + gap : x - gap - wide;
  const ly = y - gap;
  // Near the middle the numbers of the cross have the room, so the words step out past them.
  if (Math.abs(x) < 46 && lx > 0) lx = Math.max(lx, 50);
  return { x: lx, y: Math.abs(ly) < 30 ? 30 : ly };
}

function markShape(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kind: "paper" | "steel" | "miss"): void {
  if (kind === "paper") ctx.arc(x, y, r, 0, Math.PI * 2);
  else if (kind === "steel") {
    for (const [dx, dy] of [[0, -1.25], [1.25, 0], [0, 1.25], [-1.25, 0]]) ctx.lineTo(x + dx * r, y + dy * r);
    ctx.closePath();
  } else {
    // Open in the middle, so the place itself stays in sight.
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      ctx.moveTo(x + dx * r * 0.35, y + dy * r * 0.35);
      ctx.lineTo(x + dx * r, y + dy * r);
    }
  }
}

/** Degrees at which the bubble touches the end of its glass. Makers give no figure, so this is a choice. */
const LEVEL_FULL_DEG = 5;

/** How far the bubble stands from the middle, -1 to 1. It climbs to the high side: a rifle leaning right sends it left. */
export const bubbleAt = (leanDeg: number): number => Math.max(-1, Math.min(1, -leanDeg / LEVEL_FULL_DEG));

/** The bubble level, on the dark rim under the glass. */
function paintLevel(ctx: CanvasRenderingContext2D, cx: number, y: number, r: number, leanDeg: number): void {
  const wide = Math.max(26, r * 0.15);
  const high = Math.max(5, r * 0.026);
  const bubble = wide * 0.2;
  ctx.save();
  ctx.translate(cx, y);
  ctx.beginPath();
  ctx.roundRect(-wide, -high, wide * 2, high * 2, high);
  ctx.fillStyle = "#b9cf3a";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#0b0c0a";
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(bubbleAt(leanDeg) * (wide - bubble - 2), 0, bubble, high * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f4f8d8";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#0b0c0a";
  for (const side of [-1, 1]) ctx.fillRect(side * (bubble + 3) - 1, -high, 2, high * 2);
  ctx.restore();
}

export function paintFlightHud(canvas: HTMLCanvasElement, hud: FlightHud): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  const [cx, cy] = [w / 2, h / 2];
  const r = hud.scoped ? glassSide(w, h) * SCOPE_RADIUS : h / 2;
  if (r < 8) return;

  if (hud.sinceShotS < SHOT_FEEL.eyeShadowS) {
    // The eye leaves the axis for a moment: a soft dark crescent comes down from the rim and goes again.
    const swell = Math.sin((hud.sinceShotS / SHOT_FEEL.eyeShadowS) * Math.PI);
    const deep = 2 * r * SHOT_FEEL.eyeShadowMax * swell * (hud.calm ? 0.3 : 1);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();
    const shade = ctx.createRadialGradient(cx, cy + deep, r * 0.72, cx, cy + deep, r);
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(0.45, "rgba(0,0,0,0.12)");
    shade.addColorStop(0.8, "rgba(0,0,0,0.6)");
    shade.addColorStop(1, "rgba(0,0,0,0.96)");
    // Only as strong as it is deep, so it neither appears nor leaves with a jump.
    ctx.globalAlpha = swell;
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    ctx.restore();
  }

  if (hud.scoped && hud.leanDeg !== null) paintLevel(ctx, cx, cy + r * 1.055, r, hud.leanDeg);

  const b = hud.bullet?.on ? hud.bullet : null;
  if (!b && !hud.path.length && !hud.hit && !hud.target) return;
  ctx.save();
  const size = Math.max(12, Math.min(16, r * 0.055));
  ctx.font = `600 ${size}px "Source Sans 3", sans-serif`;
  ctx.fontVariantCaps = "normal";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const say = (text: string, x: number, y: number, align: CanvasTextAlign = "left") => {
    ctx.textAlign = align;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, x, y);
  };
  const arrow = (x: number, y: number, color: string, text: string) => {
    const a = Math.atan2(y, x);
    const reach = hud.scoped ? r * 0.9 : Math.min((w / 2 - 30) / Math.max(1e-6, Math.abs(Math.cos(a))), (h / 2 - 70) / Math.max(1e-6, Math.abs(Math.sin(a))));
    ctx.save();
    ctx.translate(cx + Math.cos(a) * reach, cy + Math.sin(a) * reach);
    ctx.rotate(a);
    ctx.beginPath();
    for (const [px, py] of [[14, 0], [-7, -11], [-7, 11]]) ctx.lineTo(px, py);
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    say(text, cx + Math.cos(a) * reach * 0.5, cy + Math.sin(a) * reach * 0.82, "center");
  };
  const inside = (x: number, y: number) => (hud.scoped ? Math.hypot(x, y) < r * 0.97 : Math.abs(x) < w / 2 && Math.abs(y) < h / 2);

  if (hud.target && !b && !(hud.hit && hud.hit.sinceS < SHOT_FEEL.hitWordsS) && !inside(hud.target.x * r, -hud.target.y * r)) arrow(hud.target.x * r, -hud.target.y * r, "#fff", hud.lang === "tr" ? "Hedef bu yanda" : "The target is this way");

  if (hud.path.length > 1 || b) {
    ctx.save();
    if (hud.scoped) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.lineCap = "round";
    const line = (width: number, color: string, alpha: number) => {
      ctx.beginPath();
      for (const p of hud.path) ctx.lineTo(cx + p.x * r, cy - p.y * r);
      ctx.globalAlpha = alpha * Math.max(0, hud.pathFade);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    // Dark under bright, so it reads on white paper, on grass and against the sky.
    line(6, "#000", 0.45);
    line(3, INK[hud.ink], 0.95);
    if (b) {
      const [x, y] = [cx + b.x * r, cy - b.y * r];
      const dot = Math.max(6, r * 0.03);
      ctx.globalAlpha = 1;
      for (const [far, color] of [[dot + 3, "rgba(0, 0, 0, 0.6)"], [dot, INK[hud.ink]], [dot * 0.42, "#fff"]] as const) {
        ctx.beginPath();
        ctx.arc(x, y, far, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  if (hud.hit) {
    const { on, steel, sinceS, text } = hud.hit;
    const [x, y] = [hud.hit.x * r, -hud.hit.y * r];
    const color = on ? "#7ee08a" : "#ff6a55";
    const words = sinceS < SHOT_FEEL.hitWordsS;
    if (inside(x, y)) {
      // A mark closes on the place, then stays there until the next shot. Its shape tells it without the colour: ring on paper, diamond on steel, cross for a miss.
      const grow = hud.calm ? 0 : Math.max(0, 1 - sinceS / 0.5) * r * 0.22;
      const ring = Math.max(9, r * 0.045) + grow;
      for (const [wide, ink] of [[6, "rgba(0, 0, 0, 0.6)"], [3, color]] as const) {
        ctx.beginPath();
        markShape(ctx, cx + x, cy + y, ring, !on ? "miss" : steel ? "steel" : "paper");
        ctx.lineWidth = wide;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
      if (words) {
        const at = labelPlace(x, y + ring, r, ctx.measureText(text).width);
        say(text, cx + at.x, cy + Math.max(at.y, y + ring + 22));
      }
    } else if (words) arrow(x, y, color, text);
  }

  if (!b) {
    ctx.restore();
    return;
  }
  const [x, y] = [b.x * r, -b.y * r];
  if (inside(x, y)) {
    const text = flightLabel(hud.targetM, b.rangeM, b.timeS, hud.lang);
    // Digits of one width each would need another face, so the box is measured once for the widest text.
    const at = labelPlace(x, y, r, ctx.measureText(text.replace(/\d/g, "0")).width);
    say(text, cx + at.x, cy + at.y);
  } else arrow(x, y, "#fff", `${hud.scoped ? (hud.lang === "tr" ? "Mermi dürbünün dışında" : "Bullet outside the scope") : hud.lang === "tr" ? "Mermi" : "Bullet"} / ${Math.round(b.rangeM)} m`);
  if (b.slow > 1.05) say(hud.lang === "tr" ? `${b.slow.toFixed(b.slow < 10 ? 1 : 0).replace(".", ",")} kat yavaş` : `Slowed ${b.slow.toFixed(b.slow < 10 ? 1 : 0)}x`, cx, cy + r * 0.86, "center");
  ctx.restore();
}
