/** The spotting scope on its tripod: a key brings the eye to it, the wheel turns its ring, and the rifle waits. */
import { glassSide, SCOPE_RADIUS } from "./render/fov";
import type { RangeWorld } from "./render/range3d";

/** Vortex Viper HD 20-60x85, source "vortex-viper-20-60" in src/data/gear-sources.json. */
export const SPOTTER = { name: "Vortex Viper HD 20-60x85", min: 20, max: 60 };

export class SpottingScope {
  on = false;
  private mag = 30;

  open(world: RangeWorld): void {
    this.on = true;
    world.startSpotting(this.mag);
  }

  close(world: RangeWorld | null): void {
    if (!this.on) return;
    this.on = false;
    world?.stopScout();
  }

  zoom(world: RangeWorld, steps: number): void {
    this.mag = Math.min(SPOTTER.max, Math.max(SPOTTER.min, this.mag + steps * 2));
    world.zoomSpotting(this.mag);
  }

  /** Dark all around, as the eye is at the eyepiece, and no cross: this glass is only for looking. */
  paint(canvas: HTMLCanvasElement, words: string): void {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const r = glassSide(w, h) * SCOPE_RADIUS;
    ctx.save();
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    const edge = ctx.createRadialGradient(w / 2, h / 2, r * 0.93, w / 2, h / 2, r);
    edge.addColorStop(0, "rgba(5, 5, 5, 0)");
    edge.addColorStop(1, "#050505");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#f4f1ea";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${SPOTTER.name} · ${this.mag}×`, w / 2, h / 2 + r + 26);
    ctx.globalAlpha = 0.75;
    ctx.font = "500 13px system-ui, sans-serif";
    ctx.fillText(words, w / 2, h / 2 + r + 46);
    ctx.restore();
  }
}
