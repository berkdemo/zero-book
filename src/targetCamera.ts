/** A camera on a post by the paper. It sends a still every two seconds, so a fresh hole shows a moment late, as on the real thing. */
import { el } from "./dom";
import type { TargetPaper } from "./data/targets";
import { paperCanvas, type PaperKind } from "./render/textures";

const EVERY_S = 2;
const HIGH_PX = 130;

export interface CameraHost {
  lang: () => "tr" | "en";
  on: () => boolean;
  target: () => TargetPaper;
  shots: () => readonly { xM: number; yM: number }[];
  holeRadiusM: () => number;
}

export class TargetCamera {
  readonly box = el("figure", "target-camera");
  private canvas = document.createElement("canvas");
  private words = document.createElement("figcaption");
  private face: { id: string; canvas: HTMLCanvasElement } | null = null;
  private sentAt = -Infinity;
  private said = "";

  constructor(private host: CameraHost) {
    this.box.hidden = true;
    this.canvas.setAttribute("role", "img");
    this.box.append(this.canvas, this.words);
  }

  tick(nowS: number): void {
    const target = this.host.target();
    const on = this.host.on() && target.kind !== "steel";
    this.box.hidden = !on;
    if (!on) {
      this.sentAt = -Infinity;
      return;
    }
    if (nowS - this.sentAt >= EVERY_S) {
      this.sentAt = nowS;
      this.send(target);
    }
    const tr = this.host.lang() === "tr";
    const age = Math.floor(nowS - this.sentAt);
    const text = tr ? `Hedef kamerası\n${age ? `${age} sn önce` : "şimdi"} · ${EVERY_S} sn'de bir` : `Target camera\n${age ? `${age} s ago` : "now"} · every ${EVERY_S} s`;
    if (text !== this.said) this.words.textContent = this.said = text;
  }

  private send(target: TargetPaper): void {
    const shots = this.host.shots();
    const k = HIGH_PX / target.heightM;
    const [w, h] = [Math.round(target.widthM * k), HIGH_PX];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    Object.assign(this.canvas, { width: w * dpr, height: h * dpr });
    Object.assign(this.canvas.style, { width: `${w}px`, height: `${h}px` });
    const g = this.canvas.getContext("2d");
    if (!g) return;
    if (this.face?.id !== target.id) this.face = { id: target.id, canvas: paperCanvas(target.id as PaperKind) };
    g.scale(dpr, dpr);
    g.imageSmoothingQuality = "high";
    g.drawImage(this.face.canvas, 0, 0, w, h);
    const r = Math.max(2.4, this.host.holeRadiusM() * k);
    shots.forEach((s, i) => {
      const last = i === shots.length - 1;
      const [x, y] = [w / 2 + s.xM * k, h / 2 - s.yM * k];
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = "#14120e";
      g.fill();
      g.lineWidth = last ? 2 : 1;
      g.strokeStyle = last ? "#ff5a1f" : "#fff";
      g.stroke();
    });
    const on = shots.filter((s) => Math.abs(s.xM) <= target.widthM / 2 && Math.abs(s.yM) <= target.heightM / 2).length;
    this.canvas.setAttribute("aria-label", this.host.lang() === "tr" ? `Kâğıtta ${on} delik` : `${on} holes on the paper`);
  }
}
