/** What a run of frames says about a machine: the mean, and the slow end that a mean hides. */

export interface Speed {
  preset: "medium" | "high";
  fps: number;
  /** Mean rate over the slowest hundredth of the frames. */
  low1: number;
  /** 95 and 99 of 100 pictures were ready within this time, ms. A mean would hide the stutter. */
  p95: number;
  p99: number;
  /** Time for one finished picture without waiting for the display, in ms. Shows what is left beyond its refresh rate. */
  pictureMs: number;
  /** Share of the preset's pixels the game settled on. 1: all of them. */
  resolution: number;
  width: number;
  height: number;
  /** What the dearest parts of the picture cost, ms. */
  costs?: { part: string; ms: number }[];
}

/** The time within which this share of the frames was ready. */
export function share(frames: readonly number[], of: number): number {
  const sorted = [...frames].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * of) - 1)] ?? 0;
}

/**
 * Share of the pixels for the next second. One slow frame in ten is already felt, so the slow end decides when to give up
 * pixels; they come back only when nearly every frame is in time.
 */
export function nextResolution(now: number, frames: readonly number[], target: number): number {
  const slow = 1000 / share(frames, 0.9);
  const mean = (1000 * frames.length) / frames.reduce((a, b) => a + b, 0);
  const next = slow < target * 0.8 ? now * (slow < target * 0.5 ? 0.8 : 0.9) : mean > target * 0.975 && slow > target * 0.9 ? now * 1.06 : now;
  const clamped = Math.min(1, Math.max(0.6, next));
  return Math.abs(clamped - now) < 0.02 ? now : clamped;
}

export function speedOf(frames: readonly number[]): { fps: number; low1: number; p95: number; p99: number } {
  if (!frames.length) return { fps: 0, low1: 0, p95: 0, p99: 0 };
  const rate = (list: readonly number[]) => Math.round((1000 * list.length) / list.reduce((a, b) => a + b, 0));
  const slow = [...frames].sort((a, b) => b - a).slice(0, Math.max(1, Math.floor(frames.length / 100)));
  return { fps: rate(frames), low1: rate(slow), p95: share(frames, 0.95), p99: share(frames, 0.99) };
}

export function speedText(rows: readonly Speed[], about: { version: string; gpu: string; displayHz: number; map: string }): string {
  return [
    `Zero Book ${about.version} · ${about.map} · ${about.gpu} · ${about.displayHz} Hz`,
    ...rows.map((r) => `${r.preset}: ${r.fps} FPS, 1% low ${r.low1}, p95 ${r.p95.toFixed(1)} ms, p99 ${r.p99.toFixed(1)} ms, ${r.pictureMs.toFixed(1)} ms/picture, ${r.width}×${r.height} at ${Math.round(r.resolution * 100)}%${r.costs?.length ? ` · dearest: ${r.costs.slice(0, 3).map((c) => `${c.part} ${c.ms.toFixed(1)} ms`).join(", ")}` : ""}`),
  ].join("\n");
}
