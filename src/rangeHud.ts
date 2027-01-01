/** The instruments around the glass: compass, wind card, magazine and breath. They outlive the redraws of the page. */

import { WALL } from "./game/shooter";
import { pressureText, tempText, windNumber, windUnit } from "./game/readouts";
import type { Atmosphere } from "./ballistics/atmosphere";
import type { Magazine } from "./game/magazine";
import { MAGAZINE } from "./game/magazine";
import type { WindState } from "./game/wind";
import { windSentence, type WindZones } from "./game/windField";

interface Host {
  lang: () => "tr" | "en";
  zones: () => WindZones;
  air: () => Atmosphere;
  headingDeg: () => number;
  magazine: () => Magazine;
  /** Steel temperature, for the ammunition card. */
  barrelC: () => number;
  /** Air left while holding the breath, 0 to 1, and whether it is being held. */
  breath: () => { left: number; holding: boolean };
  trigger: () => number;
  /** Whether the bars for air and trigger are wanted. */
  meters: () => boolean;
  reload: () => void;
  openAir: () => void;
  folded: () => boolean;
  fold: (on: boolean) => void;
}

const POINTS: Record<"tr" | "en", string[]> = {
  tr: ["K", "KD", "D", "GD", "G", "GB", "B", "KB"],
  en: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
};

/** Nearest of the eight compass points. */
export function compassPoint(deg: number, lang: "tr" | "en"): string {
  return POINTS[lang][Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

/** Sizes the canvas to its box and hands back a context in CSS pixels. */
function paper(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx || !w || !h) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
  if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

const INK = "#f4f1ea";
const SOFT = "rgba(244, 241, 234, 0.62)";
const ACCENT = "#f0a742";

export class RangeHud {
  readonly compass = make("canvas", "compass");
  readonly wind = make("section", "hud-card wind-card");
  readonly ammo = make("section", "hud-card ammo-card");
  readonly body = make("div", "body-meters");
  private dial = make("canvas", "wind-dial");
  private painted = 0;
  private folded = false;
  private words = "";

  constructor(private host: Host) {
    this.folded = host.folded();
    this.compass.setAttribute("role", "img");
    this.wind.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      if (target.closest(".wind-fold")) {
        host.fold(!this.folded);
        this.folded = host.folded();
        this.words = "";
      } else if (target.closest(".wind-open")) host.openAir();
    });
    this.ammo.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("button")) host.reload();
    });
    this.body.innerHTML = `<label><span></span><i><b data-m="breath"></b></i></label><label><span></span><i><b data-m="trigger"></b><u style="left:${WALL * 100}%"></u></i></label>`;
  }

  /** Runs every frame. The meters follow every frame, the rest ten times a second. */
  tick(now: number): void {
    const { left, holding } = this.host.breath();
    const bar = (name: string) => this.body.querySelector<HTMLElement>(`[data-m="${name}"]`)!;
    bar("breath").style.width = `${left * 100}%`;
    bar("breath").classList.toggle("low", left < 0.3);
    this.body.classList.toggle("holding", holding);
    const pull = this.host.trigger();
    bar("trigger").style.width = `${pull * 100}%`;
    bar("trigger").classList.toggle("wall", pull >= WALL);
    this.body.hidden = !this.host.meters();
    if (now - this.painted < 100) return;
    this.painted = now;
    this.paintWords();
    this.paintCompass();
    this.paintDial();
  }

  private paintWords(): void {
    const lang = this.host.lang();
    const tr = lang === "tr";
    const zones = this.host.zones();
    const air = this.host.air();
    const { rounds, readyAt } = this.host.magazine();
    const ms = (z: WindState) => windNumber(z.speedMps, lang);
    // One string holds everything the cards show, so they are rebuilt only when something on them changes.
    const words = [lang, windUnit(), tempText(0), pressureText(1000, lang), this.folded, ...zones.map(ms), windSentence(zones, lang), air.temperatureC, air.altitudeM, rounds, Math.round(this.host.barrelC() / 2), readyAt !== null].join("|");
    if (words === this.words) return;
    this.words = words;
    const [breath, trigger] = this.body.querySelectorAll("label > span");
    breath.textContent = tr ? "Nefes" : "Breath";
    trigger.textContent = tr ? "Tetik" : "Trigger";
    this.body.title = tr ? "Tetikteki çizgi duvardır: öncesi boşluk, sonrası atış." : "The line on the trigger bar is the wall: slack before it, the shot after it.";
    const mean = zones.reduce((sum, z) => sum + z.speedMps, 0) / 3;
    this.wind.classList.toggle("folded", this.folded);
    this.wind.innerHTML = `
      <button type="button" class="wind-fold" aria-expanded="${!this.folded}" title="${tr ? "Rüzgâr kartını aç, kapat" : "Open or close the wind card"}">
        <span class="dial-slot"></span><strong>${windNumber(mean, lang)} <small>${windUnit()}</small></strong></button>
      <p class="wind-say">${windSentence(zones, lang)}</p>
      <dl>${[tr ? "yakın" : "near", tr ? "orta" : "middle", tr ? "uzak" : "far"].map((name, i) => `<div><dt>${name}</dt><dd>${ms(zones[i])}</dd></div>`).join("")}</dl>
      <button type="button" class="wind-open">${tempText(air.temperatureC)} · ${pressureText(air.pressureHpa, lang)} · ${Math.round(air.altitudeM)} m</button>`;
    this.wind.querySelector(".dial-slot")!.append(this.dial);
    this.wind.querySelector(".wind-open")!.setAttribute("title", tr ? "Hava ve rüzgâr ayarı" : "Air and wind setup");
    const shells = Array.from({ length: MAGAZINE }, (_, i) => `<i class="shell${i < rounds ? "" : " spent"}"></i>`).join("");
    this.ammo.innerHTML = `<div class="shells" aria-hidden="true">${shells}</div><span>${readyAt !== null ? (tr ? "dolduruluyor" : "reloading") : `${rounds} / ${MAGAZINE} ${tr ? "mermi" : "rounds"}`}<small class="barrel-c">${tr ? "namlu" : "barrel"} ${tempText(this.host.barrelC())}</small></span>
      <button type="button" class="round-btn small" ${readyAt !== null || rounds === MAGAZINE ? "disabled" : ""} aria-label="${tr ? "Şarjör değiştir" : "Reload"}" title="${tr ? "Şarjör değiştir" : "Reload"}">${ICONS.reload}</button>`;
    this.ammo.classList.toggle("empty", rounds === 0 && readyAt === null);
  }

  private paintCompass(): void {
    const page = paper(this.compass);
    if (!page) return;
    const { ctx, w, h } = page;
    const lang = this.host.lang();
    const heading = this.host.headingDeg();
    const perDeg = w / 90;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let d = Math.ceil((heading - 45) / 5) * 5; d <= heading + 45; d += 5) {
      const x = w / 2 + (d - heading) * perDeg;
      ctx.globalAlpha = Math.min(1, (w / 2 - Math.abs(x - w / 2)) / (w * 0.16));
      const big = d % 45 === 0;
      const mid = d % 15 === 0;
      ctx.fillStyle = big ? INK : SOFT;
      ctx.fillRect(x - 0.5, h - (big ? 9 : mid ? 7 : 4), 1, big ? 9 : mid ? 7 : 4);
      if (big) {
        ctx.font = '700 14px "Source Sans 3", sans-serif';
        ctx.fillText(compassPoint(d, lang), x, h - 18);
      } else if (mid) {
        ctx.font = '600 11px "Source Sans 3", sans-serif';
        ctx.fillText(String(((d % 360) + 360) % 360), x, h - 17);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 5, 0);
    ctx.lineTo(w / 2 + 5, 0);
    ctx.lineTo(w / 2, 7);
    ctx.fill();
    this.compass.setAttribute("aria-label", `${Math.round(((heading % 360) + 360) % 360)}° ${compassPoint(heading, lang)}`);
  }

  /** Seen from above, the shooter looking up. The arrow flies with the wind. */
  private paintDial(): void {
    const page = paper(this.dial);
    if (!page) return;
    const { ctx, w, h } = page;
    const zones = this.host.zones();
    const r = Math.min(w, h) / 2 - 2;
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = SOFT;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const long = i % 3 === 0 ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(Math.sin(a) * r, -Math.cos(a) * r);
      ctx.lineTo(Math.sin(a) * (r - long), -Math.cos(a) * (r - long));
      ctx.stroke();
    }
    const arrow = (z: WindState, alpha: number, width: number) => {
      if (z.speedMps < 0.2) return;
      const from = (z.clock / 12) * Math.PI * 2;
      const size = r * (0.35 + 0.5 * Math.min(1, z.speedMps / 8));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.rotate(from + Math.PI);
      ctx.strokeStyle = ctx.fillStyle = ACCENT;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(0, size);
      ctx.lineTo(0, -size + 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3.2 - width, -size + 9);
      ctx.lineTo(0, -size - 2);
      ctx.lineTo(3.2 + width, -size + 9);
      ctx.fill();
      ctx.restore();
    };
    arrow(zones[2], 0.28, 1.5);
    arrow(zones[1], 0.5, 2);
    arrow(zones[0], 1, 3);
  }
}

const icon = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

/** Line icons, drawn by hand on a 24 grid. */
export const ICONS = {
  fire: icon('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.4"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/>'),
  reload: icon('<path d="M8.5 3.5h7l-.6 13.2a3 3 0 0 1-1 2.1l-1.6 1.7H7.7z"/><path d="M8.3 7.5h7M8.2 11h7"/><path d="M19 9.5v6m0-6-2 2m2-2 2 2"/>'),
  scope: icon('<path d="M2 9.5h4l1.5 1.2h7L16.5 8H22v8h-5.5l-2-2.7h-7L6 14.5H2z"/><path d="M9.5 10.7V8h3v2.7"/>'),
  eye: icon('<path d="M2 12s3.7-6 10-6 10 6 10 6-3.7 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  range: icon('<path d="M3 17.5 21 17.5M3 14.5v6M21 14.5v6"/><path d="m6.5 14.8 0 .1M8 17.5v-2M12 17.5v-3M16 17.5v-2"/><path d="M4 5.5h9l2 2.5-2 2.5H4z"/><path d="M17 8h4"/>'),
  dope: icon('<path d="M5 3h11l3 3v15H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
  computer: icon('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 6.5h10v4H7zM8 14.5h.1M12 14.5h.1M16 14.5h.1M8 17.8h.1M12 17.8h.1M16 17.8h.1"/>'),
  setup: icon('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  group: icon('<circle cx="8" cy="9" r="1.6"/><circle cx="13" cy="7" r="1.6"/><circle cx="11.5" cy="12.5" r="1.6"/><path d="M19 13v6M16 16h6"/><path d="M3 3h16v6M3 3v17h9"/>'),
  coach: icon('<path d="M4 4h16v11h-9l-4 4.5V15H4z"/><path d="M8 8h8M8 11h5"/>'),
  last: icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'),
  help: icon('<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 9.5h.1M9.5 9.5h.1M13 9.5h.1M16.5 9.5h.1M7 14h10"/>'),
  map: icon('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>'),
  menu: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'),
} as const;
