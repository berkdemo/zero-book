/** What is written and shaded on the glass while a bullet flies: its label, the way to it, and the eye shadow of the recoil. */

import { SHOT_FEEL } from "../data/shotFeel";
import { flightLabel } from "../game/shotClock";
import { glassSide, SCOPE_RADIUS } from "./fov";

export interface FlightHud {
  bullet: { x: number; y: number; rangeM: number; timeS: number; slow: number; on: boolean } | null;
  targetM: number;
  sinceShotS: number;
  /** Less movement asked for. */
  calm: boolean;
  lang: "tr" | "en";
}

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

export function paintFlightHud(canvas: HTMLCanvasElement, hud: FlightHud): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  const [cx, cy] = [w / 2, h / 2];
  const r = glassSide(w, h) * SCOPE_RADIUS;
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

  const b = hud.bullet;
  if (!b?.on) return;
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
  const [x, y] = [b.x * r, -b.y * r];
  const far = Math.hypot(x, y);
  if (far < r * 0.97) {
    const text = flightLabel(hud.targetM, b.rangeM, b.timeS, hud.lang);
    // Digits of one width each would need another face, so the box is measured once for the widest text.
    const at = labelPlace(x, y, r, ctx.measureText(text.replace(/\d/g, "0")).width);
    say(text, cx + at.x, cy + at.y);
  } else {
    const a = Math.atan2(y, x);
    const [ex, ey] = [cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9];
    ctx.translate(ex, ey);
    ctx.rotate(a);
    ctx.beginPath();
    for (const [px, py] of [[12, 0], [-6, -9], [-6, 9]]) ctx.lineTo(px, py);
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.rotate(-a);
    ctx.translate(-ex, -ey);
    say(`${hud.lang === "tr" ? "Mermi dürbünün dışında" : "Bullet outside the scope"} / ${Math.round(b.rangeM)} m`, cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.74, "center");
  }
  if (b.slow > 1.05) say(hud.lang === "tr" ? `${b.slow.toFixed(b.slow < 10 ? 1 : 0).replace(".", ",")} kat yavaş` : `Slowed ${b.slow.toFixed(b.slow < 10 ? 1 : 0)}x`, cx, cy + r * 0.86, "center");
  ctx.restore();
}
