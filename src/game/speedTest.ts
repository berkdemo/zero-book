/** What a run of frames says about a machine: the mean, and the slow end that a mean hides. */

export interface Speed {
  preset: "medium" | "high";
  fps: number;
  /** Mean rate over the slowest hundredth of the frames. */
  low1: number;
  /** Time for one finished picture without waiting for the display, in ms. Shows what is left beyond its refresh rate. */
  pictureMs: number;
  /** Share of the preset's pixels the game settled on. 1: all of them. */
  resolution: number;
  width: number;
  height: number;
}

export function speedOf(frames: readonly number[]): { fps: number; low1: number } {
  if (!frames.length) return { fps: 0, low1: 0 };
  const rate = (list: readonly number[]) => Math.round((1000 * list.length) / list.reduce((a, b) => a + b, 0));
  const slow = [...frames].sort((a, b) => b - a).slice(0, Math.max(1, Math.floor(frames.length / 100)));
  return { fps: rate(frames), low1: rate(slow) };
}

export function speedText(rows: readonly Speed[], about: { version: string; gpu: string; displayHz: number; map: string }): string {
  return [
    `Zero Book ${about.version} · ${about.map} · ${about.gpu} · ${about.displayHz} Hz`,
    ...rows.map((r) => `${r.preset}: ${r.fps} FPS, 1% low ${r.low1}, ${r.pictureMs.toFixed(1)} ms/picture, ${r.width}×${r.height} at ${Math.round(r.resolution * 100)}%`),
  ].join("\n");
}
