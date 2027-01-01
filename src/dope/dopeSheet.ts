/** The dope card as one printable page, for the player's own rifle and air. */
import type { RifleProfile } from "../data/schema";
import { num } from "../game/hitReport";
import type { DopeRow } from "./card";

export function paintDopeSheet(profile: RifleProfile, zeroM: number, air: string, rows: DopeRow[], windMps: number, lang: "tr" | "en", units: "metric" | "us" = "metric"): HTMLCanvasElement {
  const us = units === "us";
  // US Letter at the same width.
  const H = us ? 1605 : 1754;
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const canvas = Object.assign(document.createElement("canvas"), { width: 1240, height: H });
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1240, H);
  ctx.fillStyle = "#1c1914";
  const line = (words: string, x: number, y: number, size: number, weight = 400, align: CanvasTextAlign = "left") => {
    ctx.font = `${weight} ${size}px "Source Sans 3", sans-serif`;
    ctx.textAlign = align;
    ctx.fillText(words, x, y, 1240 - 90 - (align === "left" ? x : 0));
  };
  line(profile.name, 90, 130, 46, 700);
  line(`${profile.caliber} · ${profile.bulletWeightGr} gr · ${us ? `${Math.round(profile.muzzleVelocityMps * 3.28084)} fps` : `${Math.round(profile.muzzleVelocityMps)} m/s`} · ${profile.scopeName}`, 90, 180, 28);
  line(`${say("Sıfır", "Zero")} ${us ? `${Math.round(zeroM / 0.9144)} yd` : `${Math.round(zeroM)} m`} · 1 ${say("tık", "click")} = ${num(profile.clickValue, 2, lang)} ${profile.unit} · ${air}`, 90, 222, 28);
  const cols = [230, 480, 720, 930, 1140];
  [say("Mesafe", "Range"), say("Düşüş", "Drop"), profile.unit, say("Yukarı tık", "Up clicks"), say(`${us ? `${num(windMps * 2.236936, 0, lang)} mph` : `${num(windMps, 0, lang)} m/s`} yan`, `${us ? `${num(windMps * 2.236936, 0, lang)} mph` : `${num(windMps, 0, lang)} m/s`} cross`)].forEach((h, i) => line(h, cols[i], 310, 28, 700, "right"));
  const step = Math.min(66, (H - 494) / rows.length);
  rows.forEach((r, i) => {
    const y = 330 + step * (i + 1);
    if (i % 2 === 0) {
      ctx.fillStyle = "#f0ece2";
      ctx.fillRect(80, y - step * 0.7, 1080, step);
      ctx.fillStyle = "#1c1914";
    }
    [us ? `${Math.round(r.rangeM / 0.9144)} yd` : `${r.rangeM} m`, us ? `${num(r.dropM / 0.0254, 1, lang)} in` : `${num(r.dropM * 100, r.rangeM > 300 ? 0 : 1, lang)} cm`, num(r.elevClicks * profile.clickValue, 1, lang), String(r.elevClicks), String(Math.abs(r.wind10Clicks))].forEach((v, k) => line(v, cols[k], y, 32, k === 3 ? 700 : 400, "right"));
  });
  line(say("Hesaplanmış kart. Kendi tüfeğinle denemeden güvenme, gerçek vuruşu yanına yaz.", "A calculated card. Prove it with your own rifle and write the real hits beside it."), 90, H - 64, 25);
  return canvas;
}
