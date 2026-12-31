/** "Birlikte": two players on one range, the week's event, recordings, and the bar both sides see while they shoot. */
import { btn, el, labeled, text } from "./dom";
import { saveFile } from "./dope/picturePdf";
import { num } from "./game/hitReport";
import { Link } from "./net/link";
import { Playback, readRecording, Recorder, weeklyEvent, type Msg, type Scene, type Zone } from "./net/relay";

type Lang = "tr" | "en";

export interface TogetherHost {
  lang: () => Lang;
  go: (path: string) => void;
  /** What this player's range looks like now. Null away from the range. */
  scene: () => Scene | null;
  zones: () => [Zone, Zone, Zone];
  aim: () => { yaw: number; pitch: number };
  shots: () => number;
  /** Turn this game into a window on the other player's range. */
  showScene: (s: Scene) => void;
  showShot: (m: Extract<Msg, { k: "shot" }>) => void;
  clearShots: () => void;
  leaveGuest: () => void;
}

export class Together {
  /** Shooting with others looking on, or looking on. */
  role: "off" | "host" | "guest" = "off";
  zones: [Zone, Zone, Zone] | null = null;
  /** The guest's glass goes where the shooter aims. */
  follow = false;
  hideWind = false;
  playback: Playback | null = null;
  private host: TogetherHost;
  private links: Link[] = [];
  private pending: Link | null = null;
  private recorder: Recorder | null = null;
  private title = "";
  private lastScene = "";
  private lastWind = 0;
  private lastAim = "";
  private aimAt = 0;
  private seen = 0;
  private bar = el("div", "scout-bar together-bar");
  private said = text("span", "together-said", "");
  private wanted: { yaw: number; pitch: number } | null = null;
  private call = { up: 0, right: 0 };
  private lastTick = 0;
  private slider: HTMLInputElement | null = null;

  constructor(host: TogetherHost) {
    this.host = host;
    this.said.setAttribute("role", "status");
  }

  private say(tr: string, en: string): string {
    return this.host.lang() === "tr" ? tr : en;
  }

  get connected(): boolean {
    return this.links.some((l) => l.state === "open");
  }

  /** The wind card would give the answer away. */
  get blind(): boolean {
    return this.hideWind && this.role !== "off" && (this.role === "guest" || this.connected);
  }

  // The shooter's side.

  private startHost(): void {
    if (this.role === "host") return;
    this.role = "host";
    this.recorder = new Recorder();
    this.lastScene = "";
    this.seen = 0;
    this.paintBar();
  }

  private tell(m: Msg): void {
    this.recorder?.add(m, performance.now());
    for (const l of this.links) l.send(m);
  }

  shot(s: { xM: number; yM: number; timeS: number }, aim: { xM: number; yM: number }): void {
    if (this.role !== "host") return;
    this.catchUp();
    this.tell({ k: "shot", xM: s.xM, yM: s.yM, aimX: aim.xM, aimY: aim.yM, timeS: s.timeS });
    this.seen = this.host.shots();
  }

  private catchUp(): void {
    const scene = this.host.scene();
    if (!scene) return;
    const now = JSON.stringify(scene);
    if (now !== this.lastScene) {
      this.lastScene = now;
      this.tell(scene);
      this.seen = 0;
      this.lastWind = 0;
    }
  }

  /** Once a frame. */
  tick(now: number): void {
    const dt = Math.min(200, now - this.lastTick);
    this.lastTick = now;
    if (this.role === "host" && this.host.scene()) {
      this.catchUp();
      const shots = this.host.shots();
      if (shots < this.seen) this.tell({ k: "clear" });
      this.seen = shots;
      if (now - this.lastWind > 500) {
        this.lastWind = now;
        this.tell({ k: "wind", zones: this.host.zones().map(([s, c]) => [Math.round(s * 100) / 100, Math.round(c * 100) / 100]) as [Zone, Zone, Zone] });
      }
      if (now - this.aimAt > 80) {
        this.aimAt = now;
        const { yaw, pitch } = this.host.aim();
        const m: Msg = { k: "aim", yaw: Math.round(yaw * 1e6) / 1e6, pitch: Math.round(pitch * 1e6) / 1e6 };
        const key = `${m.yaw},${m.pitch}`;
        if (key !== this.lastAim) this.tell(m);
        this.lastAim = key;
      }
    }
    if (this.playback) {
      for (const m of this.playback.tick(dt)) this.hear(m);
      if (this.slider && document.activeElement !== this.slider) this.slider.value = String(this.playback.timeMs);
    }
  }

  /** Where a following guest should look now, eased between two messages. */
  guided(yaw: number, pitch: number): { yaw: number; pitch: number } | null {
    if (this.role !== "guest" || !this.follow || !this.wanted) return null;
    return { yaw: yaw + (this.wanted.yaw - yaw) * 0.35, pitch: pitch + (this.wanted.pitch - pitch) * 0.35 };
  }

  // Both sides.

  private hear(m: Msg): void {
    if (m.k === "word") this.said.textContent = m.text;
    if (m.k === "call") this.said.textContent = this.callWords(m);
    if (m.k === "call" || m.k === "word") {
      if (this.role === "host") this.recorder?.add(m, performance.now());
      return;
    }
    if (this.role !== "guest") return;
    if (m.k === "scene") {
      this.hideWind = m.hidden && !this.playback;
      this.host.showScene(m);
      this.paintBar();
    } else if (m.k === "wind") this.zones = m.zones;
    else if (m.k === "aim") this.wanted = { yaw: m.yaw, pitch: m.pitch };
    else if (m.k === "shot") this.host.showShot(m);
    else if (m.k === "clear") this.host.clearShots();
  }

  callWords({ up, right }: { up: number; right: number }): string {
    const lang = this.host.lang();
    const one = (v: number, plus: string, minus: string) => (v ? [`${num(Math.abs(v), 1, lang)} MOA ${v > 0 ? plus : minus}`] : []);
    const parts = [...one(up, this.say("yukarı", "up"), this.say("aşağı", "down")), ...one(right, this.say("sağ", "right"), this.say("sol", "left"))];
    return parts.length ? parts.join(", ") : this.say("Aynı yere", "Same hold");
  }

  private wire(link: Link, guest: boolean): void {
    link.onMsg = (m) => this.hear(m);
    link.onState = (s) => {
      if (s === "open" && guest) {
        this.role = "guest";
        this.follow = false;
        this.paintBar();
        this.said.textContent = this.say("Bağlandı. Atıcı poligona girince burada göreceksin.", "Connected. You will see the range when the shooter walks on.");
      }
      if (s === "open" && !guest) {
        this.startHost();
        this.pending = null;
        this.lastScene = "";
        this.said.textContent = this.say("Gözcü bağlandı.", "Your spotter is here.");
        if (location.hash === "#/together") this.host.go("/sandbox");
      }
      if (s === "closed") {
        this.links = this.links.filter((l) => l !== link);
        this.said.textContent = this.say("Bağlantı kesildi.", "The line was lost.");
        if (guest) this.follow = false;
      }
    };
    this.links.push(link);
  }

  leave(): void {
    const guest = this.role === "guest";
    for (const l of [...this.links]) l.close();
    this.links = [];
    this.role = "off";
    this.playback = null;
    this.zones = null;
    this.wanted = null;
    this.recorder = null;
    this.follow = false;
    this.bar.remove();
    document.body.classList.remove("guest", "blind");
    if (guest) this.host.leaveGuest();
  }

  private save(): void {
    if (!this.recorder?.shots) {
      this.said.textContent = this.say("Kayıtta henüz atış yok.", "There is no shot in the recording yet.");
      return;
    }
    const name = this.title || this.say("Atış kaydı", "Shooting record");
    saveFile(new Blob([this.recorder.pack(name, new Date())], { type: "application/json" }), `${this.say("atis-kaydi", "shooting-record")}-${new Date().toISOString().slice(0, 10)}.json`);
  }

  private step(axis: "up" | "right", label: string): HTMLElement {
    const out = text("output", "", "0");
    const box = el("span", "together-step");
    const lang = this.host.lang();
    const turn = (d: number) => () => {
      this.call[axis] = Math.max(-30, Math.min(30, this.call[axis] + d));
      out.textContent = `${this.call[axis] > 0 ? "+" : ""}${num(this.call[axis], 1, lang)}`;
    };
    const [less, more] = [btn("−", turn(-0.5), "quiet"), btn("+", turn(0.5), "quiet")];
    less.setAttribute("aria-label", `${label} −0,5 MOA`);
    more.setAttribute("aria-label", `${label} +0,5 MOA`);
    box.append(text("span", "", label), less, out, more);
    return box;
  }

  private wordRow(): HTMLElement {
    const input = Object.assign(document.createElement("input"), { maxLength: 240, placeholder: this.say("Not yaz", "Write a note") });
    input.setAttribute("aria-label", input.placeholder);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key !== "Enter" || !input.value.trim()) return;
      const m: Msg = { k: "word", text: input.value.trim() };
      if (this.role === "host") this.tell(m);
      else for (const l of this.links) l.send(m);
      this.said.textContent = m.text;
      input.value = "";
    });
    return input;
  }

  paintBar(): void {
    document.body.classList.toggle("guest", this.role === "guest");
    document.body.classList.toggle("blind", this.blind);
    this.slider = null;
    if (this.role === "off") return this.bar.remove();
    this.bar.classList.toggle("host", this.role === "host");
    this.bar.classList.toggle("calls", this.role === "guest" && !this.playback);
    this.bar.replaceChildren(this.said);
    if (this.playback) this.bar.append(...this.playControls(this.playback));
    else if (this.role === "guest") {
      this.call = { up: 0, right: 0 };
      this.bar.append(
        this.step("up", this.say("Yukarı", "Up")),
        this.step("right", this.say("Sağ", "Right")),
        btn(this.say("Düzeltmeyi söyle", "Call it"), () => {
          const m: Msg = { k: "call", ...this.call };
          for (const l of this.links) l.send(m);
          this.paintBar();
          this.said.textContent = this.callWords(m);
        }),
        btn(this.follow ? this.say("Serbest bak", "Look freely") : this.say("Nişanını izle", "Follow the aim"), () => {
          this.follow = !this.follow;
          this.paintBar();
        }, "quiet"),
        this.wordRow(),
      );
    } else this.bar.append(this.wordRow(), btn(this.say("Kaydı indir", "Save the recording"), () => this.save(), "quiet"));
    this.bar.append(btn(this.role === "guest" ? this.say("Çık", "Leave") : this.say("Bitir", "End"), () => this.leave(), "quiet"));
    if (!this.bar.isConnected) document.body.append(this.bar);
  }

  private playControls(p: Playback): HTMLElement[] {
    const slider = Object.assign(document.createElement("input"), { type: "range", min: "0", max: String(p.lengthMs), value: String(p.timeMs) });
    slider.setAttribute("aria-label", this.say("Kayıttaki yer", "Place in the recording"));
    slider.addEventListener("input", () => {
      for (const m of p.seek(Number(slider.value))) this.hear(m);
    });
    this.slider = slider;
    const pause = btn(p.paused ? this.say("Oynat", "Play") : this.say("Durdur", "Pause"), () => {
      if (p.ended) for (const m of p.seek(0)) this.hear(m);
      p.paused = !p.paused;
      this.paintBar();
    }, "quiet");
    const pace = btn(`${num(p.speed, p.speed % 1 ? 2 : 0, this.host.lang())}×`, () => {
      p.speed = { 1: 2, 2: 4, 4: 0.25, 0.25: 1 }[p.speed] ?? 1;
      this.paintBar();
    }, "quiet");
    pace.setAttribute("aria-label", this.say("Hız", "Speed"));
    return [slider, pause, pace, btn(this.follow ? this.say("Serbest bak", "Look freely") : this.say("Nişanını izle", "Follow the aim"), () => {
      this.follow = !this.follow;
      this.paintBar();
    }, "quiet")];
  }

  play(fileText: string): boolean {
    const rec = readRecording(fileText);
    if (!rec) return false;
    this.leave();
    this.role = "guest";
    this.follow = true;
    this.playback = new Playback(rec);
    this.said.textContent = [rec.title, rec.date].filter(Boolean).join(" · ");
    for (const m of this.playback.seek(0)) this.hear(m);
    this.paintBar();
    return true;
  }

  // The page.

  page(): HTMLElement {
    const page = el("main", "page");
    page.append(text("h1", "", this.say("Birlikte", "Together")));
    const grid = el("div", "stage-grid");
    grid.append(this.hostCard(), this.guestCard(), this.weekCard(), this.replayCard());
    page.append(grid);
    return page;
  }

  private codeBox(label: string, readOnly: boolean): [HTMLElement, HTMLTextAreaElement] {
    const area = Object.assign(document.createElement("textarea"), { rows: 4, readOnly, spellcheck: false });
    area.className = "code-box";
    return [labeled(label, area), area];
  }

  private copy(area: HTMLTextAreaElement, status: HTMLElement): HTMLElement {
    return btn(this.say("Kopyala", "Copy"), () => {
      area.select();
      void navigator.clipboard?.writeText(area.value).then(
        () => (status.textContent = this.say("Kopyalandı.", "Copied.")),
        () => (status.textContent = this.say("Kodu seçtim, kopyala.", "The code is selected, copy it.")),
      );
    }, "quiet");
  }

  private hostCard(): HTMLElement {
    const card = el("article", "stage-card");
    const status = text("p", "note", this.connected && this.role === "host" ? this.say("Bir gözcü bağlı. Başka birini de çağırabilirsin.", "A spotter is here. You can invite another.") : "");
    status.setAttribute("role", "status");
    const steps = el("div", "");
    const blind = Object.assign(document.createElement("input"), { type: "checkbox", checked: true });
    const row = el("label", "row");
    row.append(blind, text("span", "", this.say("Rüzgârı gizle, gözcü camdan okusun", "Hide the wind, the spotter reads it through the glass")));
    const start = btn(this.say("Davet kodu oluştur", "Make an invitation"), () => void (async () => {
      this.hideWind = blind.checked;
      this.pending?.close();
      const link = (this.pending = new Link());
      this.wire(link, false);
      status.textContent = this.say("Kod hazırlanıyor…", "Making the code…");
      const [offerBox, offer] = this.codeBox(this.say("1. Bu kodu arkadaşına gönder", "1. Send this code to your friend"), true);
      const [answerBox, answer] = this.codeBox(this.say("2. Onun cevap kodunu buraya yapıştır", "2. Paste the answer here"), false);
      offer.value = await link.invite();
      status.textContent = "";
      steps.replaceChildren(offerBox, this.copy(offer, status), answerBox, btn(this.say("Bağlan", "Connect"), () => void (async () => {
        status.textContent = (await link.finish(answer.value)) ? this.say("Bağlanıyor…", "Connecting…") : this.say("Bu bir cevap kodu değil. Kodun tamamını yapıştır.", "This is not an answer. Paste the whole code.");
      })()));
    })());
    card.append(text("h3", "", this.say("Atıcı", "Shooter")), text("p", "", this.say("Sen atarsın. Gözcün aynı poligona bakar, rüzgârı okur ve düzeltme söyler.", "You shoot. Your spotter looks at the same range, reads the wind and calls corrections.")), row, start, steps, status);
    return card;
  }

  private guestCard(): HTMLElement {
    const card = el("article", "stage-card");
    const status = text("p", "note", "");
    status.setAttribute("role", "status");
    const [inBox, code] = this.codeBox(this.say("Atıcının davet kodu", "The shooter's invitation"), false);
    const out = el("div", "");
    const join = btn(this.say("Cevap kodu oluştur", "Make the answer"), () => void (async () => {
      const link = new Link();
      const reply = await link.answer(code.value);
      if (!reply) {
        link.close();
        status.textContent = this.say("Bu bir davet kodu değil. Kodun tamamını yapıştır.", "This is not an invitation. Paste the whole code.");
        return;
      }
      this.leave();
      this.wire(link, true);
      const [box, area] = this.codeBox(this.say("Bu kodu atıcıya geri gönder", "Send this code back to the shooter"), true);
      area.value = reply;
      out.replaceChildren(box, this.copy(area, status));
      status.textContent = this.say("Atıcı kodu yapıştırınca poligon burada açılır.", "The range opens here once the shooter pastes it.");
    })());
    card.append(text("h3", "", this.say("Gözcü ya da antrenör", "Spotter or coach")), text("p", "", this.say("Dürbünden bayraklara ve serap çizgilerine bak, ıskanın yerini gör, düzeltmeyi söyle.", "Watch the flags and the mirage, see where the miss went, call the correction.")), inBox, join, out, status, text("p", "muted", this.say("İki bilgisayar doğrudan bağlanır, arada sunucu yoktur. Bu yüzden birbirinizin internet adresini görürsünüz. Kodu yalnızca tanıdığın birine ver.", "The two computers connect directly, with no server in between. Each of you can see the other's internet address, so share codes only with people you know.")));
    return card;
  }

  private weekCard(): HTMLElement {
    const { spec, focus } = weeklyEvent(new Date());
    const lang = this.host.lang();
    const card = el("article", "stage-card");
    card.append(
      text("h3", "", spec.name[lang]),
      text("p", "", focus[lang]),
      text("p", "", spec.brief[lang]),
      text("p", "muted", this.say("Bu hafta herkes aynı hedeflere, aynı rüzgârda atar. Antrenör canlı yayın için önce soldan davet kodu verir. Kayıt kendiliğinden tutulur, sonunda indirip paylaşabilirsin.", "Everybody shoots the same targets in the same wind this week. To go live, the coach invites people first. A recording runs by itself and can be saved at the end.")),
      btn(this.say("Etkinliği başlat", "Start the event"), () => {
        this.title = spec.name[lang];
        if (this.role === "guest") this.leave();
        if (!this.connected) this.hideWind = false;
        this.startHost();
        this.host.go(`/stage/${spec.id}`);
      }),
    );
    return card;
  }

  private replayCard(): HTMLElement {
    const card = el("article", "stage-card");
    const status = text("p", "note", "");
    status.setAttribute("role", "status");
    const file = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json" });
    file.addEventListener("change", () => void (async () => {
      const got = file.files?.[0];
      if (!got) return;
      if (got.size > 20e6 || !this.play(await got.text())) status.textContent = this.say("Bu dosya bir atış kaydı değil.", "This file is not a shooting record.");
    })());
    card.append(text("h3", "", this.say("Kaydı izle", "Watch a recording")), text("p", "", this.say("Antrenörün ya da kendi atışını onun nişanından izle. Yavaşlat, geri sar, notları oku.", "Watch your coach or yourself through the shooter's own aim. Slow it down, go back, read the notes.")), labeled(this.say("Kayıt dosyası", "Recording file"), file), status);
    return card;
  }
}
