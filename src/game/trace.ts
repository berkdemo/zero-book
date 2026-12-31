/**
 * Where the reticle went in the last second before the shot and the half second after, and what that says about it.
 * Angles in MOA, right and up. No drawing and no page here, so another engine can use it as it is.
 */

export interface TracePoint {
  /** Seconds. After the shot is taken out of the recorder: from the break, before it is negative. */
  t: number;
  xMoa: number;
  yMoa: number;
  /** Where the hand put the rifle, without breath, pulse and tremor. */
  handX: number;
  handY: number;
  trigger: number;
}

/** What the lungs were doing at the break. */
export type AirState = "hold" | "empty" | "pause" | "moving";

export interface ShotTrace {
  points: TracePoint[];
  air: AirState;
  /** Share of the pressing time a good press takes, 0 to 1. */
  pressS: number;
}

export type Fault = "flinch" | "snatch" | "breath" | "empty" | "wander" | "clean";
export interface FaultCall {
  id: Fault;
  /** False when the trace only hints at it. */
  sure: boolean;
}

export const BEFORE_S = 1;
export const AFTER_S = 0.5;

export class TraceRecorder {
  private ring: TracePoint[] = [];
  private open: { trace: ShotTrace; at: number } | null = null;

  push(p: TracePoint): void {
    this.ring.push(p);
    while (this.ring.length && this.ring[0].t < p.t - BEFORE_S - 0.1) this.ring.shift();
    if (!this.open) return;
    const t = p.t - this.open.at;
    if (t > AFTER_S) this.open = null;
    else if (t > 0) this.open.trace.points.push({ ...p, t });
  }

  /** The shot broke now. The half second after it is filled in as it happens. */
  fire(at: number, air: AirState, pressS: number): ShotTrace {
    const trace: ShotTrace = { air, pressS, points: this.ring.filter((p) => p.t >= at - BEFORE_S && p.t <= at).map((p) => ({ ...p, t: p.t - at })) };
    this.open = { trace, at };
    return trace;
  }
}

const dist = (a: TracePoint, b: TracePoint) => Math.hypot(a.xMoa - b.xMoa, a.yMoa - b.yMoa);

/** How far the reticle was from its own mean place in the second before, MOA. */
export function wanderMoa(trace: ShotTrace): number {
  const before = trace.points.filter((p) => p.t <= 0);
  if (!before.length) return 0;
  const [mx, my] = [before.reduce((s, p) => s + p.xMoa, 0) / before.length, before.reduce((s, p) => s + p.yMoa, 0) / before.length];
  return Math.sqrt(before.reduce((s, p) => s + (p.xMoa - mx) ** 2 + (p.yMoa - my) ** 2, 0) / before.length);
}

/** Main cause first. A flinch needs a jump of the hand itself, so breath and pulse can never be taken for one. */
export function readTrace(trace: ShotTrace): FaultCall[] {
  const before = trace.points.filter((p) => p.t <= 0);
  const calls: FaultCall[] = [];
  if (before.length >= 6) {
    const speed = before.slice(1).map((p, i) => Math.hypot(p.handX - before[i].handX, p.handY - before[i].handY) / Math.max(1e-3, p.t - before[i].t));
    const last = speed.filter((_, i) => before[i + 1].t > -0.12);
    const calm = speed.filter((_, i) => before[i + 1].t <= -0.12).sort((a, b) => a - b);
    const usual = calm[Math.floor(calm.length / 2)] ?? 0;
    const peak = Math.max(0, ...last);
    if (peak > 12 && peak > usual * 4) calls.push({ id: "flinch", sure: peak > 30 && usual < 3 });
  }
  if (trace.pressS < 0.25) calls.push({ id: "snatch", sure: trace.pressS < 0.15 });
  if (trace.air === "empty") calls.push({ id: "empty", sure: true });
  if (trace.air === "moving") {
    const tail = before.filter((p) => p.t > -0.3);
    const rise = tail.length ? Math.abs(tail[tail.length - 1].yMoa - tail[0].yMoa) : 0;
    calls.push({ id: "breath", sure: rise > 0.4 });
  }
  if (!calls.length && before.length && wanderMoa(trace) > 1.2) calls.push({ id: "wander", sure: false });
  return calls.length ? calls : [{ id: "clean", sure: true }];
}

const WORDS: Record<Fault, { tr: string; en: string }> = {
  flinch: { tr: "El, tetik kırılmadan hemen önce sıçradı.", en: "The hand jumped just before the break." },
  snatch: { tr: "Tetik bir anda çekildi. Bastıktan sonra yarım saniye bekle.", en: "The trigger was snatched. Take half a second on the press." },
  empty: { tr: "Nefes fazla uzun tutuldu, titreme başladı.", en: "The breath was held too long and the shake set in." },
  breath: { tr: "Atış nefes hareket ederken çıktı.", en: "The shot broke while the breath was moving." },
  wander: { tr: "Artı son saniyede çok gezindi.", en: "The reticle wandered in the last second." },
  clean: { tr: "Son saniye sakindi.", en: "The last second was calm." },
};

/** A weak call says so in its own words. */
export function faultWords(call: FaultCall, lang: "tr" | "en"): string {
  const words = WORDS[call.id][lang];
  return call.sure ? words : lang === "tr" ? `Kesin değil: ${words[0].toLocaleLowerCase("tr")}${words.slice(1)}` : `Not certain: ${words[0].toLowerCase()}${words.slice(1)}`;
}

/** Ties a tall group to the breath, when the breath really moved. Null when it says nothing. */
export function breathDebrief(shots: { yM: number; xM: number; air?: AirState }[], lang: "tr" | "en"): string | null {
  const moving = shots.filter((s) => s.air === "moving" || s.air === "empty").length;
  if (shots.length < 3 || moving < 2) return null;
  const sd = (k: "xM" | "yM") => {
    const m = shots.reduce((n, s) => n + s[k], 0) / shots.length;
    return Math.sqrt(shots.reduce((n, s) => n + (s[k] - m) ** 2, 0) / shots.length);
  };
  if (sd("yM") < sd("xM") * 1.2) return null;
  return lang === "tr"
    ? `${shots.length} atışın ${moving} tanesi nefes hareket ederken ya da tükenirken çıktı. Grup bu yüzden yukarı aşağı açılmış olabilir.`
    : `${moving} of ${shots.length} shots broke while the breath was moving or running out. That may be why the group is tall.`;
}

/** Longest step between two pictures, so a drawing can fade the recoil part. */
export const jumpMoa = (trace: ShotTrace): number => trace.points.slice(1).reduce((m, p, i) => Math.max(m, dist(p, trace.points[i])), 0);
