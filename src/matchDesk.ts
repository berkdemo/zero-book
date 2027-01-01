/** "Çevrimiçi": rooms, the match bar over the range, the board and the last matches. The server decides; this only shows. */
import { mapById, RANGE_MAPS } from "./data/maps";
import { btn, el, labeled, text } from "./dom";
import { formatRangeM, type UnitSystem } from "./ballistics/units";
import { num } from "./game/hitReport";
import { extremeSpreadM } from "./game/dispersion";
import { lineShot, takeLine } from "./game/audio";
import { account, api, regions } from "./net/api";
import { Line } from "./net/line";
import {
  cleanKit, DEFAULT_MATCH, LANES, matchShot, matchTarget, matchWind, MODES, QUICK, ranking, teamScores,
  type MatchKit, type MatchSettings, type Mode, type Quick, type Seat, type ShotOut, type ToGame, type ToServer,
} from "./net/match";
import type { WindState } from "./game/wind";

type Lang = "tr" | "en";
type Room = Extract<ToGame, { k: "room" }>;
type Cup = Extract<ToGame, { k: "cup" }>;
type Hole = { xM: number; yM: number; value: number };
interface Past { id: string; settings: MatchSettings; seats: { pid: number; name: string; score: number }[]; at: number; pid: number; place: number; score: number }

export interface MatchHost {
  lang: () => Lang;
  units: () => UnitSystem;
  go: (path: string) => void;
  render: () => void;
  kit: () => MatchKit;
  /** Put this rifle on this range. `watch`: look on only. */
  enter: (s: MatchSettings, kit: MatchKit, watch: boolean) => void;
  leave: () => void;
  /** Holes now on the sheet, from the server's own count. */
  holes: (shots: Hole[]) => void;
  aim: () => { yaw: number; pitch: number; press: boolean };
}

export class MatchDesk {
  room: Room | null = null;
  private line = new Line();
  private host: MatchHost;
  private inside = 0;
  private seq = 0;
  /** What I saw for each of my shots still on its way to the server. */
  private mine = new Map<number, ShotOut>();
  /** Between two rounds the last bullet is given time to land. */
  private restUntil = 0;
  private flown = 0;
  private region = 0;
  private cup: Cup | null = null;
  private end: Extract<ToGame, { k: "end" }> | null = null;
  private votes: Extract<ToGame, { k: "again" }> | null = null;
  private talk: { who: string; words: string }[] = [];
  private muted = new Set<number>();
  private said = "";
  private follow = 0;
  private poses = new Map<number, { from: [number, number]; to: [number, number]; at: number }>();
  private bar = el("div", "scout-bar together-bar match-bar");
  private clock = text("b", "match-clock", "");
  private poseAt = 0;
  private lastPose = "";
  private pings: (number | null)[] = [];
  private past: Past[] | null = null;
  private name = "";
  private paper: { title: string; shots: Hole[] } | null = null;

  constructor(host: MatchHost) {
    this.host = host;
    this.line.onMsg = (m) => this.hear(m);
    this.line.onState = () => this.repaint();
  }

  private say(tr: string, en: string): string {
    return this.host.lang() === "tr" ? tr : en;
  }

  /** The rifle on the line belongs to a match. */
  get on(): boolean {
    return this.inside !== 0;
  }
  get me(): Seat | undefined {
    return this.room?.seats.find((s) => s.pid === this.room!.me);
  }
  get watching(): boolean {
    return this.me?.watch === true;
  }
  private get now(): number {
    return Date.now() + this.line.offset;
  }

  wind(): WindState {
    const r = this.room!;
    return matchWind(r.seed, this.now - r.startsAt, r.settings.mapId);
  }

  get mayFire(): boolean {
    const r = this.room;
    if (!r || r.state !== "play" || r.paused || this.watching || this.line.state !== "open") return false;
    if ((r.turn !== null && r.turn !== r.me) || performance.now() < this.restUntil) return false;
    return r.settings.mode === "range" || this.flown < r.settings.shots * r.round;
  }

  /** Flies at once here. The server flies the same one and its answer stands. */
  fire(aim: { xM: number; yM: number }, up: number, right: number): ShotOut {
    const r = this.room!;
    const at = Math.round(this.now);
    const shot = { aimX: Math.round(aim.xM * 1e5) / 1e5, aimY: Math.round(aim.yM * 1e5) / 1e5, up, right };
    this.line.send({ k: "shot", seq: ++this.seq, at, ...shot });
    const out = matchShot(r.settings, cleanKit(this.host.kit(), r.settings), r.seed, r.me, this.flown++, at - r.startsAt, shot);
    this.mine.set(this.seq, out);
    return out;
  }

  /** Once a frame. */
  tick(now: number): void {
    if (!this.room || !this.on) return;
    if (!this.watching && now - this.poseAt > 100) {
      this.poseAt = now;
      const a = this.host.aim();
      const m: ToServer = { k: "pose", yaw: Math.round(a.yaw * 1e4) / 1e4, pitch: Math.round(a.pitch * 1e4) / 1e4, stance: 0, press: a.press };
      const key = JSON.stringify(m);
      if (key !== this.lastPose) this.line.send(m);
      this.lastPose = key;
    }
    const words = this.clockWords();
    if (this.clock.textContent !== words) this.clock.textContent = words;
  }

  /** Where the one being watched points, eased between two messages and held after a quarter of a second. */
  guided(): { yaw: number; pitch: number } | null {
    const p = this.watching ? this.poses.get(this.follow) : undefined;
    if (!p) return null;
    const k = Math.min(1, (performance.now() - p.at) / 110);
    return { yaw: p.from[0] + (p.to[0] - p.from[0]) * k, pitch: p.from[1] + (p.to[1] - p.from[1]) * k };
  }

  private clockWords(): string {
    const r = this.room!;
    const left = (t: number) => Math.max(0, Math.ceil((t - this.now) / 1000));
    if (this.line.state === "back") return this.say("Bağlantı koptu, geri dönülüyor…", "Line lost, coming back…");
    if (r.state === "count") return this.say(`${left(r.startsAt)} sn sonra başlıyor`, `Starts in ${left(r.startsAt)} s`);
    if (r.state === "done") return this.say("Maç bitti", "Match over");
    if (r.settings.mode === "range") return this.say("Açık poligon", "Open range");
    const who = r.seats.find((s) => s.pid === r.turn);
    if (r.paused) return this.say(`${who?.name} bekleniyor`, `Waiting for ${who?.name}`);
    if (who) return `${who.pid === r.me ? this.say("Sıra sende", "Your turn") : this.say(`Sıra: ${who.name}`, `${who.name} is up`)} · ${left(r.until)} sn`.replace(" sn", this.say(" sn", " s"));
    const shots = this.watching ? "" : ` · ${Math.max(0, r.settings.shots * r.round - this.flown)} ${this.say("atış kaldı", "shots left")}`;
    return `${r.settings.rounds > 1 ? `${this.say("Tur", "Round")} ${r.round}/${r.settings.rounds} · ` : ""}${left(r.until)} ${this.say("sn", "s")}${shots}`;
  }

  // What comes in.

  private hear(m: ToGame): void {
    if (m.k === "room") return this.show(m);
    if (m.k === "hit") return this.hit(m);
    if (m.k === "poses") {
      for (const [pid, yaw, pitch] of m.p) {
        const old = this.poses.get(pid)?.to ?? [yaw, pitch];
        this.poses.set(pid, { from: old, to: [yaw, pitch], at: performance.now() });
      }
      return;
    }
    if (m.k === "said") {
      if (this.muted.has(m.pid)) return;
      const who = this.room?.seats.find((s) => s.pid === m.pid)?.name ?? "?";
      this.talk = [...this.talk.slice(-7), { who, words: m.text ?? this.quick(m.say!) }];
    } else if (m.k === "end") {
      this.end = m;
      this.votes = null;
      this.past = null;
    } else if (m.k === "again") this.votes = m;
    else if (m.k === "cup") this.cup = m;
    else if (m.k === "move") {
      this.line.close();
      this.line.open(m.url.replace(/^ws/, "http"), this.name, account()?.token);
      this.line.send({ k: "join", code: m.code });
    } else if (m.k === "gone") {
      this.said = this.say("Odadan çıkıldı ya da sunucuya ulaşılamıyor. Tek başına oyun sürer.", "The room is closed, or the server cannot be reached. Playing alone still works.");
      this.out();
    } else if (m.k === "closing") this.said = this.say("Sunucu birazdan yenilenecek. Süren maç biter, yenisi açılmaz.", "The server restarts soon. Running matches finish, no new ones open.");
    else if (m.k === "no" && m.why !== "turn" && m.why !== "pace" && m.why !== "seq" && m.why !== "watch") this.said = this.why(m.why);
    this.repaint();
  }

  private why(w: string): string {
    const all: Record<string, string> = {
      version: this.say("Oyunun sürümü eski. Sayfayı yenile.", "Your game is out of date. Reload the page."),
      code: this.say("Böyle bir oda yok ya da kodu değişti.", "There is no such room, or its code has changed."),
      password: this.say("Parola yanlış.", "Wrong password."),
      full: this.say("Oda dolu.", "The room is full."),
      started: this.say("Maç başlamış. İzleyici olarak girebilirsin.", "The match has started. You can look on."),
      host: this.say("Bunu yalnız odayı kuran yapabilir.", "Only the host can do that."),
      slow: this.say("Çok hızlı. Biraz bekle.", "Too fast. Wait a little."),
      club: this.say("Bu oda kulüp üyelerine açık.", "This room is for members of the club."),
      closing: this.say("Sunucu yenileniyor. Birazdan dene.", "The server is restarting. Try again soon."),
      form: this.say("Sunucu bunu kabul etmedi.", "The server did not take that."),
    };
    return all[w] ?? "";
  }

  private show(r: Room): void {
    const fresh = !this.room || this.room.startsAt !== r.startsAt || this.room.code !== r.code;
    const round = this.room?.round !== r.round;
    this.room = r;
    this.flown = r.fired;
    this.said = "";
    if (r.state === "count" && fresh) {
      this.end = null;
      this.votes = null;
    }
    if (!r.seats.some((s) => s.pid === this.follow && !s.watch)) this.follow = r.seats.find((s) => !s.watch)?.pid ?? 0;
    if ((r.state === "count" || r.state === "play") && this.inside !== r.startsAt) {
      this.inside = r.startsAt;
      takeLine(true);
      this.host.enter(r.settings, cleanKit(this.host.kit(), r.settings), this.watching);
      this.sheet();
    } else if (this.on && round && r.state === "play") {
      this.restUntil = performance.now() + 2000;
      window.setTimeout(() => this.on && this.sheet(), 1900);
    }
    if (this.on && r.state === "lobby") {
      this.out();
      this.host.go("/online");
    }
    this.repaint();
  }

  /** The holes of this round, as the server has them. */
  sheet(): void {
    const r = this.room;
    if (!r) return;
    const seat = this.watching ? r.seats.find((s) => s.pid === this.follow) : this.me;
    const before = r.settings.mode === "range" ? 0 : r.settings.shots * (r.round - 1);
    this.host.holes((seat?.shots ?? []).slice(before));
  }

  private hit(m: Extract<ToGame, { k: "hit" }>): void {
    const seat = this.room?.seats.find((s) => s.pid === m.pid);
    if (!seat) return;
    seat.shots.push({ xM: m.x, yM: m.y, value: m.value });
    if (this.room!.settings.mode === "range" && seat.shots.length > 10) seat.shots.shift();
    seat.score = this.room!.settings.mode === "range" ? seat.shots.reduce((n, s) => n + s.value, 0) : seat.score + m.value;
    const seen = m.pid === this.room!.me ? this.mine.get(m.seq) : undefined;
    this.mine.delete(m.pid === this.room!.me ? m.seq : -1);
    // The late one of the two was wrong: the sheet is drawn again from the server's holes.
    if (seen && Math.hypot(seen.xM - m.x, seen.yM - m.y) > 0.001) window.setTimeout(() => this.on && this.sheet(), 1000 * m.t + 600);
    if (m.pid !== this.room!.me) lineShot(this.room!.seats.indexOf(seat));
    if (this.watching && m.pid === this.follow) this.sheet();
    this.repaint();
  }

  private out(): void {
    const was = this.on;
    this.inside = 0;
    this.seq = this.line.state === "open" ? this.seq : 0;
    takeLine(false);
    this.bar.remove();
    document.body.classList.remove("match");
    if (was) this.host.leave();
    if (this.line.state !== "open" && this.line.state !== "back") this.room = null;
  }

  quit(): void {
    this.line.send({ k: "leave" });
    const was = this.on;
    this.out();
    this.room = null;
    this.cup = null;
    this.end = null;
    this.talk = [];
    if (was) this.host.go("/online");
    else this.repaint();
  }

  private repaint(): void {
    if (this.on) this.paintBar();
    if (location.hash === "#/online") {
      const old = document.querySelector("main.online");
      // A half-written word is not thrown away by somebody else's news.
      const box = document.activeElement as HTMLInputElement | null;
      if (old?.contains(box) && box?.matches("input[type=text], input[type=password]")) {
        old.querySelector(".online-live")?.replaceWith(this.livePart());
        return;
      }
      old?.replaceWith(this.page());
    }
  }

  // The bar over the range.

  private quick(q: Quick): string {
    return { ready: this.say("Hazırım", "Ready"), good: this.say("Güzel atış", "Good shot"), next: this.say("Sonraki tur", "Next round"), thanks: this.say("Teşekkürler", "Thanks"), wait: this.say("Biraz bekle", "Wait a moment") }[q];
  }

  private paintBar(): void {
    const r = this.room;
    if (!r) return;
    document.body.classList.add("match");
    const open = this.bar.querySelector("details")?.open ?? false;
    const board = el("ol", "match-board");
    for (const s of ranking(r.seats)) {
      const li = text("li", s.pid === r.me ? "mine" : "", `${s.name} · ${s.score}${s.here ? "" : ` · ${this.say("yok", "away")}`}`);
      if (this.watching) li.replaceChildren(btn(li.textContent!, () => {
        this.follow = s.pid;
        this.sheet();
        this.paintBar();
      }, this.follow === s.pid ? "" : "quiet"));
      board.append(li);
    }
    const parts: HTMLElement[] = [this.clock, board];
    if (r.settings.mode === "team") {
      const [a, b] = teamScores(r.seats);
      parts.push(text("span", "", `${this.say("Takımlar", "Teams")} ${a} : ${b}`));
    }
    const last = this.talk.at(-1);
    if (last) parts.push(text("span", "match-said", `${last.who}: ${last.words}`));
    const more = document.createElement("details");
    more.open = open;
    more.append(text("summary", "", this.say("Söyle", "Say")), ...QUICK.map((q) => btn(this.quick(q), () => this.line.send({ k: "quick", say: q }), "quiet")));
    if (this.end && r.state === "done" && !this.cup) {
      const first = r.seats.find((s) => s.pid === this.end!.order[0]);
      parts.push(text("b", "", `${this.say("Birinci", "First")}: ${first?.name ?? "?"}`));
      if (!this.watching) parts.push(btn(`${this.say("Bir daha", "Again")}${this.votes ? ` ${this.votes.yes}/${this.votes.need}` : ""}`, () => this.line.send({ k: "again" })));
      parts.push(btn(this.say("Sonuçlar", "Results"), () => this.host.go("/online"), "quiet"));
    }
    if (this.cup) parts.push(text("span", "", this.cupWords(this.cup)));
    parts.push(more, text("span", `match-line ${this.line.quality}`, this.lineWords()), btn(this.say("Çık", "Leave"), () => this.quit(), "quiet"));
    this.bar.replaceChildren(...parts);
    if (!this.bar.isConnected) document.body.append(this.bar);
  }

  private lineWords(): string {
    const mid = [...this.line.trips].sort((a, b) => a - b)[Math.floor(this.line.trips.length / 2)];
    const word = { good: this.say("Hat iyi", "Line good"), fair: this.say("Hat orta", "Line fair"), poor: this.say("Hat zayıf", "Line poor"), lost: this.say("Hat yok", "No line") }[this.line.quality];
    return mid === undefined ? word : `${word} · ${Math.round(mid)} ms`;
  }

  private cupWords(c: Cup): string {
    if (c.won) return this.say("Turnuvayı kazandın.", "You won the cup.");
    if (c.out) return this.say(`Turnuvada ${c.round}. turda elendin.`, `Out of the cup in round ${c.round}.`);
    return c.round ? this.say(`Turnuva, ${c.round}. tur, ${c.here} oyuncu kaldı`, `Cup, round ${c.round}, ${c.here} players left`) : this.say(`Turnuva sırası: ${c.here}/${c.size}`, `Cup line: ${c.here}/${c.size}`);
  }

  // The page.

  private modeName(m: Mode): string {
    return { precision: this.say("Kâğıtta puan", "Paper, for points"), steel: this.say("Çelik, kim daha çok vurur", "Steel, most hits"), team: this.say("Takım", "Teams"), range: this.say("Açık poligon", "Open range") }[m];
  }

  private begin(m: ToServer, name: HTMLInputElement): void {
    const given = name.value.trim();
    if (given.length < 2) {
      this.said = this.say("Önce bir ad yaz, en az 2 harf.", "Write a name first, 2 letters or more.");
      name.focus();
      return this.repaint();
    }
    this.name = given;
    localStorage.setItem("zerobook.online", given);
    this.said = "";
    const url = regions()[this.region].url;
    this.line.open(url, given, account()?.token);
    this.line.send({ k: "kit", kit: this.host.kit() });
    this.line.send(m);
  }

  private async measure(): Promise<void> {
    const list = regions();
    this.pings = await Promise.all(list.map(async ({ url }) => {
      const at = performance.now();
      const ok = await fetch(`${url}/v1/ready`, { signal: AbortSignal.timeout(4000) }).then((r) => r.ok, () => false);
      return ok ? performance.now() - at : null;
    }));
    const best = this.pings.reduce<number>((b, p, i) => (p !== null && (this.pings[b] === null || p < this.pings[b]!) ? i : b), 0);
    if (this.pings[this.region] === null && this.pings[best] !== null && list.length > 1) this.said = this.say(`${list[this.region].name} şu an kapalı. ${list[best].name} seçildi.`, `${list[this.region].name} is down. ${list[best].name} was chosen.`);
    const wanted = list.findIndex((r) => r.name === localStorage.getItem("zerobook.region"));
    if (this.line.state === "off") this.region = this.pings[wanted] ? wanted : best;
    this.repaint();
  }

  page(): HTMLElement {
    const page = el("main", "page online");
    page.append(text("h1", "", this.say("Çevrimiçi", "Online")), this.livePart());
    if (!this.pings.length) {
      this.pings = [null];
      void this.measure();
    }
    return page;
  }

  private livePart(): HTMLElement {
    const box = el("div", "online-live");
    const said = text("p", "online-said", this.line.state === "waiting" ? this.say(`Sunucu dolu. Sıradaki yerin: ${this.line.place}`, `The server is full. Your place in line: ${this.line.place}`) : this.said);
    said.setAttribute("role", "status");
    box.append(said, ...(this.room ? this.roomPart(this.room) : this.doorPart()));
    return box;
  }

  private card(title: string, ...body: HTMLElement[]): HTMLElement {
    const c = el("section", "stage-card");
    c.append(text("h2", "", title), ...body);
    return c;
  }

  private doorPart(): HTMLElement[] {
    const name = Object.assign(document.createElement("input"), { type: "text", maxLength: 24, autocomplete: "nickname", value: this.name || localStorage.getItem("zerobook.online") || "" });
    const top = [labeled(this.say("Masadaki adın", "Your name at the table"), name)];
    const list = regions();
    if (list.length > 1) {
      const pick = document.createElement("select");
      list.forEach((r, i) => pick.add(new Option(`${r.name} · ${this.pings[i] ? `${Math.round(this.pings[i]!)} ms` : this.say("kapalı", "down")}`, String(i), false, i === this.region)));
      pick.addEventListener("change", () => {
        this.region = Number(pick.value);
        localStorage.setItem("zerobook.region", list[this.region].name);
      });
      top.push(labeled(this.say("Bölge", "Region"), pick));
    }
    const grid = el("div", "stage-grid");
    const quick = MODES.map((m) => btn(this.modeName(m), () => this.begin({ k: "find", mode: m }, name), m === "precision" ? "" : "quiet"));
    grid.append(this.card(this.say("Hemen oyna", "Play now"), text("p", "", this.say("Açık bir oda bulunur, yoksa senin için açılır. Açık poligona maç sürerken de girilir.", "Finds an open room, or opens one for you. The open range can be joined at any time.")), ...quick));

    const code = Object.assign(document.createElement("input"), { type: "text", maxLength: 6, autocomplete: "off", spellcheck: false });
    code.classList.add("room-code");
    const pass = Object.assign(document.createElement("input"), { type: "password", maxLength: 40, autocomplete: "off" });
    const join = (watch: boolean) => () => this.begin({ k: "join", code: code.value.trim().toUpperCase(), password: pass.value || undefined, watch }, name);
    grid.append(this.card(this.say("Koda katıl", "Join by code"), labeled(this.say("Oda kodu", "Room code"), code), labeled(this.say("Parola, varsa", "Password, if any"), pass), btn(this.say("Katıl", "Join"), join(false)), btn(this.say("İzle", "Watch"), join(true), "quiet")));

    const own = Object.assign(document.createElement("input"), { type: "password", maxLength: 40, autocomplete: "off" });
    const club = Object.assign(document.createElement("input"), { type: "text", maxLength: 8, autocomplete: "off" });
    grid.append(this.card(this.say("Oda kur", "Open a room"), text("p", "", this.say("Altı harflik kodu arkadaşlarına ver. Kuralları içeride seçersin.", "Give the six-letter code to your friends. Choose the rules inside.")), labeled(this.say("Parola, istersen", "Password, if you like"), own), ...(account() ? [labeled(this.say("Yalnız bu kulübe, kulüp kodu", "Only this club, club code"), club)] : []), btn(this.say("Kur", "Open"), () => this.begin({ k: "make", settings: DEFAULT_MATCH, password: own.value || undefined, club: club.value.trim().toUpperCase() || undefined }, name))));

    const cup = this.card(this.say("Turnuva", "Cup"), text("p", "", this.cup ? this.cupWords(this.cup) : this.say("Kişi sayısı dolunca başlar. Üçer atış, kazanan sonraki tura geçer.", "Starts when enough players are in line. Three shots each, the winner goes on.")), ...([8, 16, 32, 64] as const).map((size) => btn(`${size} ${this.say("kişi", "players")}`, () => this.begin({ k: "cup", size }, name), "quiet")));
    if (this.cup && !this.cup.round) cup.append(btn(this.say("Sıradan çık", "Leave the line"), () => {
      this.cup = null;
      this.line.send({ k: "leave" });
      this.repaint();
    }, "quiet"));
    grid.append(cup);
    if (account()) grid.append(this.history());
    const bar = el("div", "online-name");
    bar.append(...top);
    return [bar, grid];
  }

  private history(): HTMLElement {
    const card = this.card(this.say("Son maçların", "Your last matches"));
    if (!this.past) {
      card.append(text("p", "muted", "…"));
      void api<Past[]>("GET", "matches").then((p) => {
        this.past = p;
        if (!this.room) this.repaint();
      }, () => {});
      return card;
    }
    if (!this.past.length) card.append(text("p", "muted", this.say("Daha maç yok.", "No matches yet.")));
    const list = el("ol", "board");
    for (const p of this.past) {
      const li = text("li", "", `${new Date(p.at).toLocaleDateString(this.host.lang())} · ${this.modeName(p.settings.mode)} · ${formatRangeM(p.settings.distanceM, this.host.units())} · ${p.place}/${p.seats.length} · ${p.score} `);
      li.append(btn(this.say("Atışlarım", "My shots"), () => void api<{ shots: Hole[] }>("GET", `matches/${p.id}`).then(({ shots }) => {
        this.paper = { title: `${formatRangeM(p.settings.distanceM, this.host.units())} · ${shots.map((s) => s.value).join(" ")}`, shots };
        this.repaint();
      }), "quiet"));
      list.append(li);
    }
    card.append(list);
    if (this.paper) card.append(text("p", "", this.paper.title), sheetOf(this.paper.shots, matchTarget(DEFAULT_MATCH).widthM));
    return card;
  }

  private roomPart(r: Room): HTMLElement[] {
    const lang = this.host.lang();
    const host = r.host === r.me && !this.cup;
    const idle = r.state === "lobby" || r.state === "done";
    const grid = el("div", "stage-grid");
    const code = text("output", "room-code", r.code);
    code.setAttribute("aria-label", this.say("Oda kodu", "Room code"));
    const top = this.card(this.say("Oda", "Room"), code, btn(this.say("Kodu kopyala", "Copy the code"), () => {
      void navigator.clipboard?.writeText(r.code).then(() => {
        this.said = this.say("Kopyalandı.", "Copied.");
        this.repaint();
      }, () => {});
    }, "quiet"));
    if (host) top.append(btn(this.say("Kodu değiştir", "New code"), () => this.line.send({ k: "recode" }), "quiet"));
    top.append(text("p", "muted", this.lineWords()));
    if (this.on) top.append(btn(this.say("Poligona dön", "Back to the range"), () => this.host.go("/sandbox")));
    top.append(btn(this.say("Odadan çık", "Leave the room"), () => this.quit(), "quiet"));
    grid.append(top);

    const seats = this.card(r.state === "done" ? this.say("Sonuç", "Result") : this.say(`Oyuncular ${r.seats.filter((s) => !s.watch).length}/${LANES}`, `Players ${r.seats.filter((s) => !s.watch).length}/${LANES}`));
    seats.classList.add("match-seats");
    const table = document.createElement("table");
    table.className = "match-table";
    const order = r.state === "lobby" ? r.seats : [...ranking(r.seats), ...r.seats.filter((s) => s.watch)];
    for (const [i, s] of order.entries()) {
      const row = table.insertRow();
      const spread = s.shots.length > 1 ? `${num((Math.atan2(extremeSpreadM(s.shots), r.settings.distanceM) * 10800) / Math.PI, 2, lang)} MOA` : "";
      const state = s.watch ? this.say("izliyor", "watching") : !s.here ? this.say("bağlantı yok", "away") : r.state === "lobby" ? (s.ready ? this.say("hazır", "ready") : this.say("bekliyor", "not ready")) : `${s.score} ${this.say("puan", "points")}`;
      for (const words of [r.state === "lobby" || s.watch ? "" : String(i + 1), `${s.name}${s.pid === r.host ? ` (${this.say("kuran", "host")})` : ""}`, r.settings.mode === "team" && !s.watch ? `${this.say("Takım", "Team")} ${s.team + 1}` : "", state, spread]) row.insertCell().textContent = words;
      const act = row.insertCell();
      if (s.pid !== r.me) {
        act.append(
          btn(this.muted.has(s.pid) ? this.say("Sesini aç", "Unmute") : this.say("Sustur", "Mute"), () => {
            if (!this.muted.delete(s.pid)) this.muted.add(s.pid);
            this.repaint();
          }, "quiet"),
          btn(this.say("Şikâyet et", "Report"), () => {
            this.line.send({ k: "report", pid: s.pid, why: this.say("Maç sonrası şikâyet", "Reported from the table") });
            this.muted.add(s.pid);
            this.said = this.say("Şikâyetin yazıldı. Bu oyuncuyu artık duymazsın.", "Your report is written down. You will not hear this player again.");
            this.repaint();
          }, "quiet"),
        );
      }
    }
    seats.append(table);
    if (r.settings.mode === "team" && r.state !== "lobby") seats.append(text("p", "", `${this.say("Takımlar", "Teams")} ${teamScores(r.seats).join(" : ")}`));
    if (idle && !this.cup && !this.watching) {
      const mine = this.me?.ready === true;
      seats.append(btn(mine ? this.say("Hazır değilim", "Not ready") : this.say("Hazırım", "I am ready"), () => this.line.send({ k: "ready", on: !mine })));
      if (r.settings.mode === "team") seats.append(btn(this.say("Takım değiştir", "Change team"), () => this.line.send({ k: "team", team: this.me?.team ? 0 : 1 }), "quiet"));
      if (host) seats.append(btn(this.say("Beklemeden başlat", "Start without waiting"), () => this.line.send({ k: "start" }), "quiet"));
    }
    grid.append(seats, this.rules(r, host && idle), this.chat());
    return [grid];
  }

  private rules(r: Room, mayChange: boolean): HTMLElement {
    const s = r.settings;
    const set = (next: Partial<MatchSettings>) => {
      const all = { ...s, ...next };
      const far = mapById(all.mapId).distancesM;
      if (!far.includes(all.distanceM)) all.distanceM = far.includes(100) ? 100 : far[0];
      this.line.send({ k: "set", settings: all });
    };
    const pick = <T extends string | number | boolean>(label: string, key: keyof MatchSettings, options: [T, string][]) => {
      const sel = document.createElement("select");
      sel.disabled = !mayChange;
      options.forEach(([v, words], i) => sel.add(new Option(words, String(i), false, v === s[key])));
      sel.addEventListener("change", () => set({ [key]: options[Number(sel.value)][0] }));
      return labeled(label, sel);
    };
    const yes = this.say("Evet", "Yes");
    const no = this.say("Hayır", "No");
    const lang = this.host.lang();
    return this.card(
      this.say("Kurallar", "Rules"),
      pick(this.say("Maç", "Match"), "mode", MODES.filter((m) => m !== "range" || s.mode === "range").map((m) => [m, this.modeName(m)])),
      pick(this.say("Poligon", "Range"), "mapId", RANGE_MAPS.filter((m) => m.status === "open" && m.id !== "valley").map((m) => [m.id, m.name[lang]])),
      pick(this.say("Mesafe", "Distance"), "distanceM", mapById(s.mapId).distancesM.map((m) => [m, formatRangeM(m, this.host.units())])),
      pick(this.say("Turda atış", "Shots a round"), "shots", [[3, "3"], [5, "5"]]),
      pick(this.say("Tur", "Rounds"), "rounds", [1, 2, 3, 4, 5].map((n) => [n, String(n)])),
      ...(s.mode === "precision" ? [pick(this.say("Sırayla atış", "Take turns"), "turns", [[false, no], [true, yes]])] : []),
      pick(this.say("Tüfek", "Rifle"), "kit", [["same", this.say("Herkeste aynı tüfek ve mermi", "The same rifle and load for all")], ["own", this.say("Herkes kendi tüfeğiyle", "Everybody's own rifle")]]),
      pick(this.say("Düzeltme yardımı", "Correction help"), "hints", [[true, yes], [false, no]]),
      pick(this.say("Odayı herkes bulsun", "Anybody may find the room"), "open", [[false, no], [true, yes]]),
    );
  }

  private chat(): HTMLElement {
    const list = el("ul", "match-talk");
    list.setAttribute("aria-live", "polite");
    for (const t of this.talk) list.append(text("li", "", `${t.who}: ${t.words}`));
    const card = this.card(this.say("Konuşma", "Talk"), list, ...QUICK.map((q) => btn(this.quick(q), () => this.line.send({ k: "quick", say: q }), "quiet")));
    if (account()) {
      const input = Object.assign(document.createElement("input"), { type: "text", maxLength: 200, autocomplete: "off" });
      input.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || !input.value.trim()) return;
        this.line.send({ k: "chat", text: input.value.trim() });
        input.value = "";
      });
      card.append(labeled(this.say("Yaz, Enter gönderir", "Write, Enter sends"), input));
    } else card.append(text("p", "muted", this.say("Yazılı sohbet için hesap gerekir.", "Writing needs an account.")));
    return card;
  }
}

/** One player's holes on the sheet they were shot at. */
function sheetOf(shots: Hole[], widthM: number): SVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  const far = Math.max(widthM / 2, ...shots.map((s) => Math.max(Math.abs(s.xM), Math.abs(s.yM)) * 1.1));
  svg.setAttribute("viewBox", `${-far} ${-far} ${2 * far} ${2 * far}`);
  svg.setAttribute("class", "match-sheet");
  const ring = (r: number) => `<circle r="${r}" fill="none" stroke="currentColor" stroke-width="${far / 200}"/>`;
  svg.innerHTML = matchTarget(DEFAULT_MATCH).rings.map((g) => ring(g.diameterM / 2)).join("") + shots.map((s) => `<circle cx="${s.xM}" cy="${-s.yM}" r="${far / 40}" fill="#b3271e"/>`).join("");
  return svg;
}
