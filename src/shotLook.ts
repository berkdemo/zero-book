/** The big picture of a group: the sheet, every hole and every miss at its true place, as wide as it has to be. */

import { onFace } from "./data/targets";
import { length, missLine, placeLine } from "./game/hitReport";
import { scoreRing } from "./game/scoring";
import type { ShotRecord } from "./shotUi";

type Lang = "tr" | "en";
type Units = Parameters<typeof length>[1];
type At = { xM: number; yM: number; aimM?: { xM: number; yM: number } };

const STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];

export class ShotLook {
  readonly box = document.createElement("section");
  private canvas = document.createElement("canvas");
  private view = { x: 0, y: 0, scale: 100 };
  private record: ShotRecord | null = null;
  private chosen = 0;
  private say = document.createElement("p");
  private list = document.createElement("div");

  constructor(private host: { lang: () => Lang; units: () => Units; face: (r: ShotRecord) => HTMLCanvasElement | null; watch: () => void; closed: () => void }) {
    this.box.className = "shot-look";
    this.box.hidden = true;
    this.box.setAttribute("role", "dialog");
    let held: { x: number; y: number; moved: boolean } | null = null;
    this.canvas.addEventListener("pointerdown", (e) => {
      held = { x: e.clientX, y: e.clientY, moved: false };
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!held) return;
      const [dx, dy] = [e.clientX - held.x, e.clientY - held.y];
      if (!held.moved && Math.hypot(dx, dy) < 4) return;
      this.view.x -= dx / this.view.scale;
      this.view.y += dy / this.view.scale;
      held = { x: e.clientX, y: e.clientY, moved: true };
      this.draw();
    });
    this.canvas.addEventListener("pointerup", (e) => {
      if (held && !held.moved) this.pick(e);
      held = null;
    });
    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const box = this.canvas.getBoundingClientRect();
      this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2);
    }, { passive: false });
    new ResizeObserver(() => this.open && this.draw()).observe(this.canvas);
  }

  get open(): boolean {
    return !this.box.hidden;
  }

  private shots(): At[] {
    const r = this.record!;
    return [...r.before, { ...r.flight.hit, aimM: r.flight.aim }];
  }

  show(r: ShotRecord): void {
    this.record = r;
    this.chosen = r.before.length;
    const tr = this.host.lang() === "tr";
    this.box.setAttribute("aria-label", tr ? "Vuruşun büyük resmi" : "Large picture of the hit");
    const button = (label: string, does: () => void, main = false) => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: `btn${main ? "" : " quiet"}`, textContent: label });
      b.addEventListener("click", does);
      return b;
    };
    const row = document.createElement("div");
    row.className = "shot-look-row";
    row.append(
      button(tr ? "Bu atış" : "This shot", () => this.fit([this.shots()[this.chosen]])),
      button(tr ? "Bütün atışlar" : "All shots", () => this.fit(this.shots())),
      button(tr ? "Yalnız hedef" : "Target only", () => this.fit([])),
      button("−", () => this.zoom(1 / 1.4)),
      button("+", () => this.zoom(1.4)),
    );
    if (r.before.length) row.append(button(tr ? "‹ Önceki" : "‹ Earlier", () => this.step(-1)), button(tr ? "Sonraki ›" : "Later ›", () => this.step(1)));
    row.append(button(tr ? "Mermiyi izle (M)" : "Watch the bullet (M)", () => this.host.watch()), button(tr ? "Kapat (I)" : "Close (I)", () => this.close(), true));
    this.say.setAttribute("role", "status");
    this.list.className = "shot-look-list";
    this.list.replaceChildren(...this.shots().map((s, i) => button(`${i + 1} · ${this.ringWords(s)}`, () => {
      this.chosen = i;
      this.fit([s]);
    })));
    this.box.replaceChildren(this.say, this.list, this.canvas, row);
    this.box.hidden = false;
    document.body.classList.add("looking");
    this.fit([this.shots()[this.chosen]]);
    row.querySelector<HTMLButtonElement>(".btn:last-child")!.focus({ preventScroll: true });
  }

  /** Ring and clock of a hole. Twelve is straight up. */
  private ringWords(s: At): string {
    const { target, holeRadiusM } = this.record!;
    const tr = this.host.lang() === "tr";
    const { value, clock } = scoreRing(s.xM, s.yM, target.rings, holeRadiusM);
    const ring = !onFace(target, s.xM, s.yM) ? (tr ? "ıska" : "miss") : !target.rings.length ? (tr ? "isabet" : "hit") : tr ? `${value} halka` : `ring ${value}`;
    return `${ring} · ${tr ? `saat ${clock}` : `${clock} o'clock`}`;
  }

  close(quiet = false): void {
    if (!this.open) return;
    this.box.hidden = true;
    document.body.classList.remove("looking");
    if (!quiet) this.host.closed();
  }

  private step(by: number): void {
    const all = this.shots();
    this.chosen = (this.chosen + by + all.length) % all.length;
    this.fit([all[this.chosen]]);
  }

  /** The sheet is always in the picture, and so are the given hits with the point that was aimed at. */
  private fit(shots: At[]): void {
    const { target } = this.record!;
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
    const points = shots.flatMap((s) => [s, ...(s.aimM ? [s.aimM] : [])]);
    const xs = [-target.widthM * 0.6, target.widthM * 0.6, ...points.map((p) => p.xM)];
    const ys = [-target.heightM * 0.6, target.heightM * 0.6, ...points.map((p) => p.yM)];
    const [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    this.view = { x: (l + r) / 2, y: (b + t) / 2, scale: Math.max(1, Math.min((w - Math.min(130, w / 3)) / (r - l), (h - Math.min(90, h / 3)) / (t - b))) };
    this.draw();
  }

  private zoom(by: number, px = 0, py = 0): void {
    const v = this.view;
    const scale = Math.min(20000, Math.max(8, v.scale * by));
    v.x += px / v.scale - px / scale;
    v.y -= py / v.scale - py / scale;
    v.scale = scale;
    this.draw();
  }

  private px(p: At): [number, number] {
    const v = this.view;
    return [this.canvas.clientWidth / 2 + (p.xM - v.x) * v.scale, this.canvas.clientHeight / 2 - (p.yM - v.y) * v.scale];
  }

  private pick(e: PointerEvent): void {
    const box = this.canvas.getBoundingClientRect();
    const far = this.shots().map((s, i) => {
      const [x, y] = this.px(s);
      return { i, d: Math.hypot(x - e.clientX + box.left, y - e.clientY + box.top) };
    }).sort((a, b) => a.d - b.d)[0];
    if (far.d > 26) return;
    this.chosen = far.i;
    this.draw();
  }

  private draw(): void {
    const r = this.record!;
    const lang = this.host.lang();
    const units = this.host.units();
    const tr = lang === "tr";
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    const ctx = this.canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#4c5340";
    ctx.fillRect(0, 0, w, h);
    const { scale } = this.view;
    const write = (text: string, x: number, y: number, color = "#fff", align: CanvasTextAlign = "left") => {
      ctx.textAlign = align;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    // A net of equal squares gives the size. Its step is written below.
    const step = STEPS.find((s) => s * scale > 46) ?? 50;
    const [x0, y0] = this.px({ xM: 0, yM: 0 });
    ctx.strokeStyle = "rgba(255,255,255,0.13)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = ((x0 % (step * scale)) + step * scale) % (step * scale); x < w; x += step * scale) ctx.rect(x, -1, 0, h + 2);
    for (let y = ((y0 % (step * scale)) + step * scale) % (step * scale); y < h; y += step * scale) ctx.rect(-1, y, w + 2, 0);
    ctx.stroke();

    const { target } = r;
    const [tw, th] = [target.widthM * scale, target.heightM * scale];
    const face = this.host.face(r);
    if (face) {
      ctx.fillStyle = "#b98d57";
      ctx.fillRect(x0 - tw / 2 - 0.05 * scale, y0 - th / 2 - 0.05 * scale, tw + 0.1 * scale, th + 0.1 * scale);
      ctx.drawImage(face, x0 - tw / 2, y0 - th / 2, tw, th);
    } else {
      ctx.fillStyle = "#f2efe6";
      ctx.beginPath();
      if (target.id === "steel") ctx.arc(x0, y0, Math.min(tw, th) / 2, 0, Math.PI * 2);
      else ctx.rect(x0 - tw / 2, y0 - th / 2, tw, th);
      ctx.fill();
    }

    const all = this.shots();
    const size = Math.max(5, r.holeRadiusM * scale);
    ctx.font = '700 14px "Source Sans 3", sans-serif';
    all.forEach((s, i) => {
      if (i === this.chosen) return;
      const [x, y] = this.px(s);
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = "#24272a";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      write(String(i + 1), x + size + 5, y - size - 3);
    });

    const s = all[this.chosen];
    const [x, y] = this.px(s);
    if (s.aimM) {
      const [ax, ay] = this.px(s.aimM);
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax - 13, ay);
      ctx.lineTo(ax + 13, ay);
      ctx.moveTo(ax, ay - 13);
      ctx.lineTo(ax, ay + 13);
      ctx.stroke();
      if (Math.hypot(ax - x, ay - y) > 60) write(tr ? "nişan aldığın yer" : "where you aimed", ax, ay + 24, "#ffe08a", "center");
    }
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = "#e3261b";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, size + 9, 0, Math.PI * 2);
    ctx.strokeStyle = "#e3261b";
    ctx.stroke();
    write(String(this.chosen + 1), x + size + 14, y - size - 8);

    const bar = step * scale;
    ctx.fillStyle = "#fff";
    ctx.fillRect(16, h - 18, bar, 3);
    write(length(step, units, lang, 0), 16 + bar + 8, h - 17);

    const on = onFace(target, s.xM, s.yM);
    const where = on ? placeLine(s, units, lang) : missLine(s, units, lang);
    const aimed = s.aimM ? ` ${tr ? "Artıdan farkı" : "From the cross"}: ${missLine({ xM: s.xM - s.aimM.xM, yM: s.yM - s.aimM.yM }, units, lang) || (tr ? "yok" : "none")}.` : "";
    const early = this.chosen === r.before.length && r.strikeM ? ` ${tr ? `Mermi daha ${Math.round(r.strikeM)} m'de yere girdi. Resimdeki yer, toprak olmasaydı geçeceği yer.` : `The bullet met the ground at ${Math.round(r.strikeM)} m. The picture shows where it would have passed without the ground.`}` : "";
    [...this.list.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === this.chosen)));
    this.say.innerHTML = `<strong class="${on ? "on" : "off"}">${tr ? `${this.chosen + 1}. atış · ${on ? "İSABET" : "ISKA"}` : `Shot ${this.chosen + 1} · ${on ? "HIT" : "MISS"}`}</strong> ${where} · ${Math.round(r.flight.rangeM)} m.${aimed}${early}`;
  }
}
