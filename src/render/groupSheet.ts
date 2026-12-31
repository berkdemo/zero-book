/** The group as one picture to keep or send: 1600 × 1200, target on the left, numbers on the right. */

import type { TargetPaper } from "../data/targets";
import { paperCanvas, type PaperKind } from "./textures";

export interface GroupSheet {
  target: TargetPaper;
  holeRadiusM: number;
  shots: { xM: number; yM: number }[];
  centre: { xM: number; yM: number };
  title: string;
  /** Label and value, one line each. */
  rows: [string, string][];
  foot: string;
}

export function paintGroupSheet(s: GroupSheet): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, 1600, 1200);
  // The face fills its half, whatever its shape.
  const k = Math.min(800 / s.target.widthM, 1080 / s.target.heightM);
  const [w, h] = [s.target.widthM * k, s.target.heightM * k];
  const [cx, cy] = [60 + 400, 600];
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(paperCanvas(s.target.id as PaperKind), cx - w / 2, cy - h / 2, w, h);
  ctx.strokeStyle = "#8a8174";
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
  const r = Math.max(6, s.holeRadiusM * k);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - w / 2, cy - h / 2, w, h);
  ctx.clip();
  s.shots.forEach((shot, i) => {
    const [x, y] = [cx + shot.xM * k, cy - shot.yM * k];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = "#1c1914";
    ctx.fill();
    ctx.strokeStyle = i === s.shots.length - 1 ? "#c8321f" : "#f6f1e6";
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  const [gx, gy] = [cx + s.centre.xM * k, cy - s.centre.yM * k];
  for (const [color, width] of [["#ffffff", 7], ["#1f4e79", 3]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(gx - 18, gy);
    ctx.lineTo(gx + 18, gy);
    ctx.moveTo(gx, gy - 18);
    ctx.lineTo(gx, gy + 18);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#1c1914";
  ctx.textBaseline = "alphabetic";
  const fit = (t: string, max: number, size: number, weight: number) => {
    for (let px = size; px >= 18; px -= 1) {
      ctx.font = `${weight} ${px}px "Source Sans 3", sans-serif`;
      if (ctx.measureText(t).width <= max) break;
    }
  };
  fit(s.title, 600, 56, 700);
  ctx.fillText(s.title, 930, 130);
  let y = 220;
  for (const [label, value] of s.rows) {
    ctx.fillStyle = "#6b6358";
    ctx.font = '400 26px "Source Sans 3", sans-serif';
    ctx.fillText(label, 930, y);
    ctx.fillStyle = "#1c1914";
    fit(value, 600, 38, 600);
    ctx.fillText(value, 930, y + 42);
    y += 98;
  }
  ctx.fillStyle = "#6b6358";
  fit(s.foot, 600, 24, 400);
  ctx.fillText(s.foot, 930, 1150);
  return canvas;
}
