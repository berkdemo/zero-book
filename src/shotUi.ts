/** What the player sees after a shot: the hit card, and the slow replay with both drawings. */

import { bulletText } from "./game/readouts";
import { onFace, type TargetPaper } from "./data/targets";
import type { UnitSystem } from "./ballistics/units";
import { flightAt, type Flight } from "./game/flight";
import { groupLine, length, missLine, num, placeLine, reasons, type Advice } from "./game/hitReport";
import { scoreRing } from "./game/scoring";
import { faultWords, readTrace, type ShotTrace } from "./game/trace";
import { drawTrace } from "./render/traceDiagram";
import { drawFlight, fromSight, pointAt, probeFlight } from "./render/flightDiagram";
import type { RangeWorld } from "./render/range3d";
import { paperCanvas, type PaperKind } from "./render/textures";

export interface ShotRecord {
  flight: Flight;
  target: TargetPaper;
  holeRadiusM: number;
  /** Earlier holes of the same group. */
  before: { xM: number; yM: number }[];
  zeroM: number | null;
  advice: Advice;
  trace?: ShotTrace;
}

interface Host {
  lang: () => "tr" | "en";
  units: () => UnitSystem;
  world: () => RangeWorld | null;
}

const SHOW_MS = 9000;
/** The close look at the target lasts this long. */
const SPOT_MS = 2000;

export class ShotUi {
  last: ShotRecord | null = null;
  private card = document.createElement("section");
  private panel = document.createElement("section");
  private inset = document.createElement("div");
  private timer = 0;
  private spotUntil = 0;
  private probe: number | null = null;
  private face: { kind: string; canvas: HTMLCanvasElement } | null = null;

  constructor(private host: Host) {
    this.card.className = "hit-card";
    this.card.hidden = true;
    this.card.setAttribute("role", "status");
    this.card.addEventListener("pointerenter", () => window.clearTimeout(this.timer));
    this.card.addEventListener("pointerleave", () => this.fadeSoon());
    this.panel.className = "flight-panel";
    this.panel.hidden = true;
    this.inset.className = "spotter";
    this.inset.hidden = true;
    document.body.append(this.card, this.panel, this.inset);
  }

  get watching(): boolean {
    return !this.panel.hidden;
  }

  /** A new session starts without the old shot. */
  reset(): void {
    this.inset.hidden = true;
    this.close();
    this.hide();
    this.last = null;
  }

  /** @param quiet Against the clock only the spotting scope shows. The card waits behind its button. */
  show(record: ShotRecord, quiet = false): void {
    this.last = record;
    if (!quiet) this.reopen();
    this.inset.innerHTML = `<span>${this.host.lang() === "tr" ? "Gözlemci dürbünü" : "Spotting scope"}</span>`;
    this.inset.hidden = false;
    this.spotUntil = performance.now() + SPOT_MS;
  }

  reopen(): void {
    if (!this.last || this.watching) return;
    this.fillCard(this.last);
    this.card.hidden = false;
    this.card.classList.remove("leaving");
    document.body.classList.add("hit-open");
    this.fadeSoon();
  }

  hide(): void {
    window.clearTimeout(this.timer);
    this.card.hidden = true;
    document.body.classList.remove("hit-open");
  }

  private fadeSoon(): void {
    window.clearTimeout(this.timer);
    if (this.card.querySelector("details[open]")) return;
    this.timer = window.setTimeout(() => {
      this.card.classList.add("leaving");
      this.timer = window.setTimeout(() => this.hide(), 450);
    }, SHOW_MS);
  }

  private fillCard(r: ShotRecord): void {
    const { flight: f, target } = r;
    const lang = this.host.lang();
    const units = this.host.units();
    const tr = lang === "tr";
    const on = onFace(target, f.hit.xM, f.hit.yM);
    const ring = on ? scoreRing(f.hit.xM, f.hit.yM, target.rings, r.holeRadiusM).value : 0;
    const steel = target.kind === "steel";
    const title = !on ? (tr ? "ISKA" : "MISS") : `${tr ? "İSABET" : "HIT"}${ring ? ` · ${ring}` : steel ? (tr ? " · çelik" : " · steel") : tr ? " · halka dışı" : " · outside the rings"}`;
    const range = `${Math.round(f.rangeM)} m`;
    const row = (name: string, value: string) => `<dt>${name}</dt><dd>${value}</dd>`;
    const drop = `${length(f.dropM, units, lang)} ${f.dropM < 0 ? (tr ? "altta" : "low") : tr ? "üstte" : "high"}`;
    const drift = Math.abs(f.driftM) < 0.0005 ? (tr ? "yok" : "none") : `${length(f.driftM, units, lang)} ${f.driftM > 0 ? (tr ? "sağa" : "right") : tr ? "sola" : "left"}`;
    const why = reasons(f, r.zeroM, units, lang);
    const group = groupLine([...r.before, f.hit], f.rangeM, units, lang);
    this.card.innerHTML = `
      <header><strong class="${on ? "on" : "off"}">${title}</strong><button type="button" class="hit-close" aria-label="${tr ? "Kapat" : "Close"}">×</button></header>
      <p class="hit-place">${on ? placeLine(f.hit, units, lang) : missLine(f.hit, units, lang)} · ${range}</p>
      <div class="hit-body"><canvas></canvas><dl>
        ${row(tr ? "Uçuş" : "Flight", `${num(f.timeS, 2, lang)} s`)}
        ${row(tr ? "Nişan hattına göre" : "From line of sight", drop)}
        ${row(tr ? "Rüzgâr" : "Wind", document.body.classList.contains("blind") ? (tr ? "gözcün söyler" : "ask your spotter") : drift)}
        ${row(tr ? "Çarpma hızı" : "Impact speed", `${bulletText(f.impactMps)}`)}
        ${row(tr ? "Enerji" : "Energy", `${Math.round(f.energyJ)} J`)}
      </dl></div>
      <p class="hit-why">${why.length ? why.join(" ") : tr ? "Nişan, kule ve rüzgâr yerinde." : "Hold, turret and wind were right."}</p>
      ${group ? `<p class="hit-group">${group}</p>` : ""}
      <p class="hit-fix"><strong>${r.advice.line}</strong><span>${r.advice.note}</span></p>`;
    if (r.trace) {
      const trace = r.trace;
      const fold = document.createElement("details");
      fold.className = "hit-trace";
      const canvas = document.createElement("canvas");
      fold.innerHTML = `<summary>${tr ? "Nişan izi" : "Aim trace"}</summary>`;
      const say = document.createElement("p");
      fold.append(canvas, say);
      fold.addEventListener("toggle", () => {
        if (!fold.open) return this.fadeSoon();
        window.clearTimeout(this.timer);
        say.textContent = readTrace(trace).map((c) => faultWords(c, lang)).join(" ");
        drawTrace(canvas, trace, lang);
      });
      this.card.append(fold);
    }
    const watch = document.createElement("button");
    watch.type = "button";
    watch.className = "btn";
    watch.textContent = tr ? "Mermiyi izle (M)" : "Watch the bullet (M)";
    watch.addEventListener("click", () => this.watch());
    this.card.append(watch);
    this.card.querySelector(".hit-close")!.addEventListener("click", () => this.hide());
    this.drawTarget(this.card.querySelector("canvas")!, r);
  }

  private drawTarget(canvas: HTMLCanvasElement, r: ShotRecord): void {
    const { target, flight, before } = r;
    const w = 92;
    const h = Math.round(Math.min(130, (w * target.heightM) / target.widthM));
    const scale = Math.min(w / target.widthM, h / target.heightM);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#e9e4d6";
    ctx.fillRect(0, 0, w, h);
    if (target.kind === "steel") {
      ctx.fillStyle = "#f7f5ee";
      ctx.strokeStyle = "#77736a";
      ctx.beginPath();
      if (target.id === "steel") ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - 1, 0, Math.PI * 2);
      else ctx.rect(1, 1, w - 2, h - 2);
      ctx.fill();
      ctx.stroke();
    } else {
      if (this.face?.kind !== target.id) this.face = { kind: target.id, canvas: paperCanvas(target.id as PaperKind) };
      ctx.drawImage(this.face.canvas, w / 2 - (target.widthM * scale) / 2, h / 2 - (target.heightM * scale) / 2, target.widthM * scale, target.heightM * scale);
    }
    const dot = (s: { xM: number; yM: number }, radius: number, fill: string) => {
      const x = w / 2 + s.xM * scale;
      const y = h / 2 - s.yM * scale;
      // Off the sheet: an arrow on the edge points to where it went.
      const ex = Math.min(w - 8, Math.max(8, x));
      const ey = Math.min(h - 8, Math.max(8, y));
      ctx.fillStyle = fill;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (x < 0 || y < 0 || x > w || y > h) {
        const a = Math.atan2(y - ey, x - ex);
        for (const [turn, far] of [[0, 7], [2.5, 6], [-2.5, 6]]) ctx.lineTo(ex + Math.cos(a + turn) * far, ey + Math.sin(a + turn) * far);
        ctx.closePath();
      } else ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
    };
    for (const s of before) dot(s, 3, "#6f6f6f");
    dot(flight.hit, 4.5, "#e3261b");
  }

  /** Slow motion behind the bullet, with the side and top drawings running along. */
  watch(): void {
    const record = this.last;
    const world = this.host.world();
    if (!record || !world) return;
    this.hide();
    if (document.pointerLockElement) document.exitPointerLock();
    const lang = this.host.lang();
    const tr = lang === "tr";
    const f = record.flight;
    this.panel.innerHTML = `
      <div class="flight-now"><strong class="flight-speed"></strong><span class="flight-rest"></span></div>
      <div class="flight-pair"><canvas data-view="side"></canvas><canvas data-view="top"></canvas></div>
      <div class="flight-actions"><span class="note">${tr ? `Çıkış ${bulletText(f.muzzleMps)}, hedefte ${bulletText(f.impactMps)}. Mermi büyük çizildi.` : `${bulletText(f.muzzleMps)} at the muzzle, ${bulletText(f.impactMps)} at the target. The bullet is drawn large.`}</span></div>`;
    const actions = this.panel.querySelector(".flight-actions")!;
    const button = (label: string, quiet: boolean, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `btn${quiet ? " quiet" : ""}`;
      b.textContent = label;
      b.addEventListener("click", onClick);
      actions.append(b);
      return b;
    };
    const line = document.createElement("input");
    Object.assign(line, { type: "range", min: "0", max: "1000", value: "0", className: "flight-scrub" });
    line.setAttribute("aria-label", tr ? "Merminin yolu" : "Along the flight");
    line.addEventListener("input", () => {
      this.host.world()?.watchControl({ t: (Number(line.value) / 1000) * f.timeS, playing: false });
      play.textContent = tr ? "Oynat" : "Play";
    });
    const play = button(tr ? "Durdur" : "Pause", true, () => {
      const now = world.watched();
      const go = play.textContent !== (tr ? "Durdur" : "Pause") || Boolean(now?.done);
      world.watchControl({ playing: go, ...(now?.done ? { t: 0 } : {}) });
      play.textContent = go ? (tr ? "Durdur" : "Pause") : tr ? "Oynat" : "Play";
    });
    const speed = document.createElement("select");
    speed.setAttribute("aria-label", tr ? "Hız" : "Speed");
    for (const [v, name] of [["", tr ? "Hız: uygun" : "Speed: to fit"], ["1", "1×"], ["4", tr ? "0,25×" : "0.25×"], ["10", tr ? "0,1×" : "0.1×"], ["40", tr ? "0,025×" : "0.025×"]]) speed.add(new Option(name, v));
    speed.addEventListener("change", () => world.watchControl({ slow: speed.value ? Number(speed.value) : null }));
    actions.prepend(line);
    actions.append(speed);
    button(tr ? "Kapat (M)" : "Close (M)", false, () => this.close());
    for (const canvas of this.panel.querySelectorAll("canvas")) {
      probeFlight(canvas, f, (probe) => {
        this.probe = probe;
      });
    }
    this.panel.hidden = false;
    document.body.classList.add("watching");
    world.watch(f);
  }

  close(): void {
    if (this.panel.hidden) return;
    this.panel.hidden = true;
    this.probe = null;
    document.body.classList.remove("watching");
    this.host.world()?.watch(null);
  }

  /** Runs every frame. */
  tick(): void {
    if (!this.inset.hidden && (performance.now() > this.spotUntil || this.watching || !this.last)) this.inset.hidden = true;
    this.host.world()?.spot(this.inset.hidden || !this.last ? null : { hit: this.last.flight.hit, box: this.inset.getBoundingClientRect() });
    if (this.panel.hidden || !this.last) return;
    const world = this.host.world();
    const now = world?.watched();
    if (!now) return this.close();
    const f = this.last.flight;
    const lang = this.host.lang();
    const tr = lang === "tr";
    const line = this.panel.querySelector<HTMLInputElement>(".flight-scrub");
    if (line && line !== document.activeElement?.closest(":active")) line.value = String(Math.round((now.done ? 1 : now.point.t / f.timeS) * 1000));
    const x = now.done ? f.rangeM : flightAt(f, now.point.t).x;
    const off = fromSight(f, pointAt(f, x), "side");
    this.panel.querySelector(".flight-speed")!.textContent = `${bulletText(now.point.speed)}`;
    this.panel.querySelector(".flight-rest")!.textContent =
      `${Math.round(x)} m · ${num(now.point.t, 2, lang)} s · ${tr ? "nişan hattının" : ""} ${length(off, this.host.units(), lang)} ${off < 0 ? (tr ? "altında" : "under the line of sight") : tr ? "üstünde" : "over the line of sight"} · ${tr ? `${Math.round(now.slow)} kat yavaş` : `${Math.round(now.slow)}× slower`}`;
    for (const canvas of this.panel.querySelectorAll<HTMLCanvasElement>("canvas")) {
      drawFlight(canvas, f, {
        view: canvas.dataset.view as "side" | "top",
        lang,
        units: this.host.units(),
        paper: { w: this.last.target.widthM, h: this.last.target.heightM },
        upTo: x,
        probe: this.probe,
      });
    }
  }
}
