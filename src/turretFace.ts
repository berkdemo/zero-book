/** The turret cap from above, large: its numbers, the arrow, the mark on the body, and the paint line drawn across both. */
import { el } from "./dom";
import { repeatingMark } from "./game/turret";

/** Clicks at which the cap shows 0, and at which a paint line was drawn. Counted from the zero of the scope. */
export interface CapMarks {
  zero: number;
  line: number | null;
}
export const PLAIN_CAP: CapMarks = { zero: 0, line: null };

/** Number on the cap, whole turns from the cap's own zero, and how far the paint line has turned away, in clicks. */
export function capReading(clicks: number, perRev: number, marks: CapMarks): { mark: number; turns: number; lineOff: number | null } {
  const from = clicks - marks.zero;
  return { mark: repeatingMark(from, perRev), turns: Math.trunc(from / perRev), lineOff: marks.line === null ? null : clicks - marks.line };
}

const at = (r: number, deg: number) => {
  const a = ((deg + 90) * Math.PI) / 180;
  return [(r * Math.cos(a)).toFixed(2), (r * Math.sin(a)).toFixed(2)];
};

/** SVG of one cap. Zero sits at the bottom, where the mark on the body is. */
export function capSvg(clicks: number, perRev: number, clickValue: number, marks: CapMarks, way: string): string {
  const step = 360 / perRev;
  const { lineOff } = capReading(clicks, perRev, marks);
  const perUnit = Math.round(1 / clickValue);
  let ring = "";
  for (let i = 0; i < perRev; i++) {
    const whole = i % perUnit === 0;
    const [x1, y1] = at(44, i * step);
    const [x2, y2] = at(whole ? 38 : 41, i * step);
    ring += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${whole ? 1.1 : 0.6}"/>`;
    if (!whole) continue;
    const [x, y] = at(32, i * step);
    ring += `<text x="${x}" y="${y}" transform="rotate(${(i * step).toFixed(1)} ${x} ${y})">${i / perUnit}</text>`;
  }
  const turn = (-(clicks - marks.zero) * step).toFixed(2);
  // The line on the cap goes round with the cap. Its other half stays on the body where it was drawn.
  const line = lineOff === null ? "" : `<g class="cap-line"><line x1="0" y1="46" x2="0" y2="53"/><line x1="0" y1="35" x2="0" y2="44.5" transform="rotate(${(-lineOff * step).toFixed(2)})"/></g>`;
  return `<svg viewBox="-56 -56 112 116" aria-hidden="true"><circle class="cap-body" r="53"/><circle class="cap-top" r="45"/><g class="cap-ring" transform="rotate(${turn})">${ring}</g><path class="cap-arrow" d="M14 -10 A17 17 0 0 0 -14 -10"/><path class="cap-tip" d="M-18.5 -4.5 L-15.9 -13 L-9.6 -7.6 Z"/><text class="cap-way" y="6">${way}</text><path class="cap-index" d="M0 46 L-3.4 53 L3.4 53 Z"/>${line}</svg>`;
}

export class TurretFace {
  readonly box = el("figure", "turret-face");
  private gone = 0;
  pinned = false;

  constructor() {
    this.box.hidden = true;
  }

  show(svg: string, text: string): void {
    this.box.innerHTML = `${svg}<figcaption></figcaption>`;
    this.box.querySelector("figcaption")!.textContent = text;
    this.box.hidden = false;
    window.clearTimeout(this.gone);
    if (!this.pinned) this.gone = window.setTimeout(() => (this.box.hidden = true), 1800);
  }

  pin(on: boolean): void {
    this.pinned = on;
    if (!on) this.box.hidden = true;
  }
}
