/** Online matches: rooms, turns, cups and waiting lines over one WebSocket per player. The server flies every bullet itself. */
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import type { DatabaseSync } from "node:sqlite";
import { WebSocketServer, type WebSocket } from "ws";
import {
  cleanKit, DEFAULT_MATCH, LANES, matchShot, PROTOCOL, ranking, readToServer, teamScores,
  type MatchKit, type MatchSettings, type Mode, type RoomState, type Seat, type ShotIn, type ToGame, type ToServer,
} from "../src/net/match";
import { SESSION_DAYS } from "./people";

/** Changes when a change in the ballistics would give other holes for the same shots. */
export const SOLVER = "1";

export interface Times { count: number; round: number; turn: number; lost: number; idle: number; silent: number; tick: number; between: number }
export const TIMES: Times = { count: 5000, round: 180000, turn: 60000, lost: 60000, idle: 600000, silent: 15000, tick: 100, between: 4000 };

export interface LiveOptions {
  db: DatabaseSync;
  origins: string[];
  /** Players at once. The rest wait in line. */
  most?: number;
  /** Address other servers on the same database send players to. Empty: this is the only one. */
  node?: string;
  times?: Partial<Times>;
}

interface Chair extends Seat { player: string | null; resume: string; kit: MatchKit | null; lastSeq: number; lastAt: number; lostAt: number; hits: ToGame[]; conn: Conn | null; agree: boolean; roundShots: number; fired: number; /** What was sent, so that the match can be flown again. */ sent: (ShotIn & { at: number })[] }
interface Room {
  code: string; settings: MatchSettings; state: RoomState; host: number; chairs: Chair[]; nextPid: number; seed: number; startsAt: number; round: number; turn: number | null; until: number; paused: boolean; left: number;
  password: string | null; tries: Map<string, number>; club: string | null; touched: number; made: number; n: number; cup: Cup | null; moved: Set<number>; saved: boolean;
}
interface Conn { ws: WebSocket; ip: string; name: string; player: string | null; young: boolean; resume: string; room: Room | null; chair: Chair | null; heard: number; budget: number; bad: number; bytes: number; waiting: boolean; pose: [number, number, number, 0 | 1] | null; talk: number[]; cup: Cup | null }
interface Cup { size: number; alive: Conn[]; round: number; rooms: Set<Room>; nextAt: number; winners: Conn[] }

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const codeOf = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
/** A short list, whole words only. Blocking and reporting do the rest. */
const FOUL = /(?<![\p{L}])(amk|aq|siktir\p{L}*|orospu\p{L}*|piç|yarrak\p{L}*|göt|ibne|fuck\p{L}*|shit\p{L}*|cunt|bitch\p{L}*|nigg\p{L}*|faggot\p{L}*|блять|сука|хуй\p{L}*|пизд\p{L}*|їбат\p{L}*|ебат\p{L}*)(?![\p{L}])/giu;
export const clean = (s: string) => s.replace(FOUL, (w) => "*".repeat(w.length));

export class Live {
  readonly stats = { joined: 0, refused: 0, messages: 0, shots: 0, errors: 0, finished: 0, bytesOut: 0, tickMs: 0, worstTickMs: 0 };
  readonly rooms = new Map<string, Room>();
  private conns = new Set<Conn>();
  private line: Conn[] = [];
  private cups: Conn[][] = [];
  private resumes = new Map<string, { room: Room; chair: Chair }>();
  private wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: { threshold: 512, serverNoContextTakeover: true, clientNoContextTakeover: true } });
  private t: Times;
  private timer: NodeJS.Timeout;
  private closing = false;
  /** Everything is written down; nothing more may change it. */
  private over = false;
  private beat = 0;
  private readonly db: DatabaseSync;
  private readonly most: number;
  private readonly node: string;
  private readonly origins: string[];
  private readonly onUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const origin = req.headers.origin;
    if (new URL(req.url ?? "/", "http://x").pathname !== "/v1/live" || (origin && !this.origins.includes(origin))) {
      socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      return;
    }
    this.wss.handleUpgrade(req, socket, head, (ws) => this.meet(ws, req.socket.remoteAddress ?? ""));
  };

  constructor(server: Server, o: LiveOptions) {
    this.db = o.db;
    this.most = o.most ?? 160;
    this.node = o.node ?? "";
    this.origins = o.origins;
    this.t = { ...TIMES, ...o.times };
    this.restore();
    server.on("upgrade", this.onUpgrade);
    this.timer = setInterval(() => this.tick(), this.t.tick);
    server.on("close", () => clearInterval(this.timer));
  }

  get ready(): boolean {
    return !this.closing;
  }

  get numbers() {
    const states = { lobby: 0, count: 0, play: 0, done: 0 };
    for (const r of this.rooms.values()) states[r.state]++;
    return { connections: this.conns.size, most: this.most, rooms: this.rooms.size, ...states, line: this.line.length, cupLine: this.cups.reduce((n, c) => n + c.length, 0), ...this.stats };
  }

  /** No new matches; the ones running may finish. */
  async close(waitMs = 120000): Promise<void> {
    this.closing = true;
    for (const c of this.conns) this.say(c, { k: "closing" });
    const end = Date.now() + waitMs;
    while (Date.now() < end && [...this.rooms.values()].some((r) => r.settings.mode !== "range" && (r.state === "play" || r.state === "count") && r.chairs.some((c) => c.here && !c.watch))) await new Promise((ok) => setTimeout(ok, 100));
    clearInterval(this.timer);
    this.over = true;
    for (const r of this.rooms.values()) this.keep(r);
    for (const c of this.conns) c.ws.close(1012);
    this.wss.close();
  }

  // Speaking.

  private send(c: Conn, text: string): void {
    if (c.ws.readyState !== c.ws.OPEN) return;
    // A player who cannot keep up gets no more until the line is clear; a full room message follows on return.
    if (c.ws.bufferedAmount > 1_000_000) return void c.ws.terminate();
    c.bytes += text.length;
    this.stats.bytesOut += text.length;
    c.ws.send(text);
  }
  private say(c: Conn, m: ToGame): void {
    this.send(c, JSON.stringify(m));
  }
  private tell(r: Room, m: ToGame): void {
    const text = JSON.stringify(m);
    for (const c of r.chairs) if (c.conn) this.send(c.conn, text);
  }
  private show(r: Room): void {
    const seats: Seat[] = r.chairs.map(({ pid, name, ready, here, watch, team, score, shots }) => ({ pid, name, ready, here, watch, team, score, shots }));
    const body = JSON.stringify({ k: "room", code: r.code, settings: r.settings, state: r.state, host: r.host, seats, seed: r.seed, startsAt: r.startsAt, round: r.round, turn: r.turn, until: r.until, paused: r.paused });
    for (const c of r.chairs) if (c.conn) this.send(c.conn, `${body.slice(0, -1)},"me":${c.pid},"fired":${c.fired}}`);
    this.keep(r);
  }

  // Kept in the database, so a restart loses no match.

  private keep(r: Room): void {
    const free = r.settings.open && !r.password && !r.club && !r.cup && (r.state === "lobby" || r.settings.mode === "range") && r.chairs.length < LANES ? 1 : 0;
    const body = JSON.stringify({ ...r, tries: undefined, moved: undefined, cup: null, chairs: r.chairs.map((c) => ({ ...c, conn: null, hits: [] })) });
    this.db.prepare("INSERT INTO live VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (code) DO UPDATE SET free = excluded.free, body = excluded.body, at = excluded.at").run(r.code, this.node, free, r.settings.mode, r.settings.mapId, body, Date.now());
  }
  private restore(): void {
    for (const row of this.db.prepare("SELECT body FROM live WHERE node = ?").all(this.node) as { body: string }[]) {
      const r = JSON.parse(row.body) as Room;
      const now = Date.now();
      Object.assign(r, { tries: new Map(), moved: new Set(), touched: now, until: r.until ? now + this.t.lost + this.t.round : 0 });
      for (const c of r.chairs) {
        Object.assign(c, { here: false, lostAt: now });
        this.resumes.set(c.resume, { room: r, chair: c });
      }
      if (r.turn !== null) Object.assign(r, { paused: true, left: this.t.turn });
      this.rooms.set(r.code, r);
    }
  }

  // Coming and going.

  private meet(ws: WebSocket, ip: string): void {
    const c: Conn = { ws, ip, name: "", player: null, young: false, resume: "", room: null, chair: null, heard: Date.now(), budget: 60, bad: 0, bytes: 0, waiting: false, pose: null, talk: [], cup: null };
    ws.on("error", () => ws.terminate());
    ws.on("message", (raw) => {
      if (this.over) return;
      c.heard = Date.now();
      this.stats.messages++;
      if (--c.budget < 0) return this.no(c, "slow"), ws.close(1008);
      const m = readToServer(raw);
      if (!m) {
        this.stats.refused++;
        if (++c.bad > 20) return ws.close(1008);
        return this.no(c, "form");
      }
      try {
        this.hear(c, m);
      } catch (e) {
        this.stats.errors++;
        console.error(e);
      }
    });
    // The browser answers this by itself, even while the page is busy loading a range.
    ws.on("pong", () => (c.heard = Date.now()));
    ws.on("close", () => this.lose(c));
  }

  private no(c: Conn, why: Extract<ToGame, { k: "no" }>["why"]): void {
    this.say(c, { k: "no", why });
  }

  private lose(c: Conn): void {
    if (this.over) return;
    this.conns.delete(c);
    this.line = this.line.filter((x) => x !== c);
    for (const q of this.cups) if (q.includes(c)) q.splice(q.indexOf(c), 1);
    const [r, chair] = [c.room, c.chair];
    if (r && chair && chair.conn === c) {
      chair.conn = null;
      chair.here = false;
      chair.lostAt = Date.now();
      if (r.state === "lobby" || r.state === "done") chair.ready = false;
      if (r.turn === chair.pid && !r.paused && !r.settings.open) Object.assign(r, { paused: true, left: Math.max(5000, r.until - Date.now()) });
      this.passHost(r);
      this.show(r);
    }
    this.admit();
  }

  private passHost(r: Room): void {
    if (r.chairs.find((c) => c.pid === r.host)?.here) return;
    const next = r.chairs.find((c) => c.here && !c.watch) ?? r.chairs.find((c) => c.here);
    if (next) r.host = next.pid;
  }

  private admit(): void {
    while (this.line.length && this.conns.size < this.most) {
      const c = this.line.shift()!;
      this.welcome(c);
    }
    this.line.forEach((c, i) => this.say(c, { k: "wait", place: i + 1 }));
  }

  private welcome(c: Conn): void {
    c.waiting = false;
    this.conns.add(c);
    this.stats.joined++;
    c.resume ||= randomBytes(18).toString("base64url");
    this.say(c, { k: "welcome", v: PROTOCOL, resume: c.resume, now: Date.now() });
  }

  // Hearing.

  private hear(c: Conn, m: ToServer): void {
    if (m.k === "ping") return this.say(c, { k: "pong", t: m.t, now: Date.now() });
    if (m.k === "hello") return this.hello(c, m);
    if (!this.conns.has(c)) return this.no(c, "form");
    const [r, me] = [c.room, c.chair];
    switch (m.k) {
      case "find": return this.find(c, m.mode, m.mapId);
      case "make": {
        if (this.closing) return this.no(c, "closing");
        if (m.club && !this.member(c, m.club)) return this.no(c, "club");
        const made = this.open(m.settings);
        made.password = m.password ? hash(m.password) : null;
        made.club = m.club ?? null;
        return this.sit(c, made, false);
      }
      case "join": return this.join(c, m);
      case "cup": return this.cupLine(c, m.size);
      case "leave": return this.leave(c);
    }
    if (!r || !me) return this.no(c, "form");
    r.touched = Date.now();
    switch (m.k) {
      case "set":
        if (r.host !== me.pid || r.cup) return this.no(c, "host");
        if (r.state !== "lobby" && r.state !== "done") return this.no(c, "started");
        this.toLobby(r);
        r.settings = m.settings;
        for (const x of r.chairs) x.ready = false;
        return this.show(r);
      case "kit":
        // Picking other gear keeps the seat ready; it counts from the next match.
        me.kit = m.kit;
        return;
      case "ready":
        if (me.watch) return this.no(c, "watch");
        if (r.state === "done") this.toLobby(r);
        if (r.state !== "lobby") return this.no(c, "started");
        me.ready = m.on;
        this.show(r);
        if (!r.cup) {
          const all = r.chairs.filter((x) => x.here && !x.watch);
          if (all.length > 1 && all.every((x) => x.ready)) this.begin(r);
        }
        return;
      case "start":
        if (r.host !== me.pid || r.cup) return this.no(c, "host");
        if (this.closing) return this.no(c, "closing");
        if (r.state === "done") this.toLobby(r);
        return r.state === "lobby" ? this.begin(r) : this.no(c, "started");
      case "team":
        if (r.state !== "lobby") return this.no(c, "started");
        me.team = m.team;
        return this.show(r);
      case "pose":
        c.pose = [Math.round(m.yaw * 1e4) / 1e4, Math.round(m.pitch * 1e4) / 1e4, m.stance, m.press ? 1 : 0];
        r.moved.add(me.pid);
        return;
      case "shot": return this.shot(c, r, me, m);
      case "quick":
        return this.mayTalk(c) ? this.tell(r, { k: "said", pid: me.pid, say: m.say }) : this.no(c, "slow");
      case "chat":
        // Written words only from a signed-in grown-up. Everybody has the ready-made ones.
        if (!c.player || c.young) return this.no(c, "form");
        return this.mayTalk(c) ? this.tell(r, { k: "said", pid: me.pid, text: clean(m.text) }) : this.no(c, "slow");
      case "report": {
        const about = r.chairs.find((x) => x.pid === m.pid);
        if (about && this.mayTalk(c)) this.db.prepare("INSERT INTO reports (by_player, about, match, why, at) VALUES (?, ?, ?, ?, ?)").run(c.player, about.player ?? about.name, r.code, m.why, Date.now());
        return;
      }
      case "recode": {
        if (r.host !== me.pid) return this.no(c, "host");
        this.rooms.delete(r.code);
        this.db.prepare("DELETE FROM live WHERE code = ?").run(r.code);
        r.code = this.freshCode();
        r.made = Date.now();
        this.rooms.set(r.code, r);
        return this.show(r);
      }
      case "again": {
        if (r.state !== "done" || me.watch || r.cup) return;
        me.agree = true;
        const here = r.chairs.filter((x) => x.here && !x.watch);
        const [yes, need] = [here.filter((x) => x.agree).length, Math.floor(here.length / 2) + 1];
        this.tell(r, { k: "again", yes, need });
        if (yes >= need && !this.closing) {
          this.toLobby(r);
          this.begin(r);
        }
      }
    }
  }

  private mayTalk(c: Conn): boolean {
    const now = Date.now();
    c.talk = c.talk.filter((t) => now - t < 10000);
    return c.talk.length < 5 && Boolean(c.talk.push(now));
  }

  private hello(c: Conn, m: Extract<ToServer, { k: "hello" }>): void {
    if (c.name) return;
    if (m.v !== PROTOCOL) {
      this.no(c, "version");
      return c.ws.close(1008);
    }
    c.name = clean(m.name);
    if (m.token) {
      const who = this.db.prepare("SELECT p.id, p.name, p.young FROM tokens t JOIN players p ON p.id = t.player WHERE t.hash = ? AND MAX(t.used, t.created) > ?").get(hash(m.token), Date.now() - SESSION_DAYS * 86400000) as { id: string; name: string; young: number } | undefined;
      if (who) Object.assign(c, { player: who.id, name: who.name, young: Boolean(who.young) });
    }
    const back = m.resume ? this.resumes.get(m.resume) : undefined;
    if (back && (!back.chair.player || back.chair.player === c.player)) {
      back.chair.conn?.ws.terminate();
      c.resume = m.resume!;
      this.welcome(c);
      Object.assign(c, { room: back.room, chair: back.chair });
      Object.assign(back.chair, { conn: c, here: true });
      // Nobody who only looks on keeps the room from a player who is back.
      if (!back.chair.watch && back.room.chairs.find((x) => x.pid === back.room.host)?.watch) back.room.host = back.chair.pid;
      const cup = back.room.cup;
      if (cup) {
        for (const list of [cup.alive, cup.winners]) for (const [i, x] of list.entries()) if (x.resume === c.resume) list[i] = c;
        c.cup = cup;
      }
      this.unpause(back.room, back.chair);
      this.show(back.room);
      return;
    }
    if (this.closing) return this.no(c, "closing"), c.ws.close(1012);
    if (this.conns.size >= this.most) {
      if (this.line.length >= 500) return this.no(c, "full"), c.ws.close(1013);
      c.waiting = true;
      this.line.push(c);
      return this.say(c, { k: "wait", place: this.line.length });
    }
    this.welcome(c);
  }

  private unpause(r: Room, chair: Chair): void {
    if (r.paused && r.turn === chair.pid) Object.assign(r, { paused: false, until: Date.now() + r.left });
  }

  private member(c: Conn, club: string): boolean {
    return Boolean(c.player && this.db.prepare("SELECT 1 AS x FROM members WHERE club = ? AND player = ?").get(club, c.player));
  }

  private freshCode(): string {
    let code = codeOf();
    while (this.db.prepare("SELECT 1 AS x FROM live WHERE code = ?").get(code)) code = codeOf();
    return code;
  }

  private open(settings: MatchSettings): Room {
    const now = Date.now();
    const play = settings.mode === "range";
    const r: Room = { code: this.freshCode(), settings, state: play ? "play" : "lobby", host: 1, chairs: [], nextPid: 1, seed: randomInt(2 ** 31), startsAt: now, round: 1, turn: null, until: 0, paused: false, left: 0, password: null, tries: new Map(), club: null, touched: now, made: now, n: 0, cup: null, moved: new Set(), saved: false };
    this.rooms.set(r.code, r);
    return r;
  }

  private sit(c: Conn, r: Room, watch: boolean): void {
    this.leave(c);
    const chair: Chair = { pid: r.nextPid++, name: c.name, ready: false, here: true, watch, team: (r.chairs.filter((x) => !x.watch).length % 2) as 0 | 1, score: 0, shots: [], player: c.player, resume: c.resume, kit: null, lastSeq: 0, lastAt: 0, lostAt: 0, hits: [], conn: c, agree: false, roundShots: 0, fired: 0, sent: [] };
    r.chairs.push(chair);
    r.touched = Date.now();
    Object.assign(c, { room: r, chair, pose: null });
    this.resumes.set(c.resume, { room: r, chair });
    this.passHost(r);
    this.show(r);
  }

  private find(c: Conn, mode: Mode, mapId?: MatchSettings["mapId"]): void {
    if (this.closing) return this.no(c, "closing");
    for (const r of this.rooms.values()) {
      if (r === c.room || !r.settings.open || r.password || r.club || r.cup || r.settings.mode !== mode || (mapId && r.settings.mapId !== mapId)) continue;
      if ((r.state === "lobby" || mode === "range") && r.chairs.length < LANES) return this.sit(c, r, false);
    }
    if (this.node) {
      const far = this.db.prepare("SELECT code, node FROM live WHERE free = 1 AND node != ? AND mode = ? AND (map = ? OR ? = '') AND at > ? LIMIT 1").get(this.node, mode, mapId ?? "", mapId ?? "", Date.now() - 30000) as { code: string; node: string } | undefined;
      if (far) return this.say(c, { k: "move", url: far.node, code: far.code });
    }
    this.sit(c, this.open({ ...DEFAULT_MATCH, mode, mapId: mapId ?? DEFAULT_MATCH.mapId, open: true }), false);
  }

  private join(c: Conn, m: Extract<ToServer, { k: "join" }>): void {
    const r = this.rooms.get(m.code);
    if (!r) {
      const far = this.node && (this.db.prepare("SELECT node FROM live WHERE code = ? AND node != ?").get(m.code, this.node) as { node: string } | undefined);
      return far ? this.say(c, { k: "move", url: far.node, code: m.code }) : this.no(c, "code");
    }
    const tries = r.tries.get(c.ip) ?? 0;
    if (tries >= 5) return this.no(c, "slow");
    if (r.password && hash(m.password ?? "") !== r.password) {
      r.tries.set(c.ip, tries + 1);
      return this.no(c, "password");
    }
    if (r.club && !this.member(c, r.club)) return this.no(c, "club");
    if (r.chairs.filter((x) => Boolean(x.watch) === Boolean(m.watch)).length >= LANES) return this.no(c, "full");
    if (!m.watch && (r.cup || (r.settings.mode !== "range" && r.state !== "lobby" && r.state !== "done"))) return this.no(c, "started");
    if (r === c.room) return;
    this.sit(c, r, m.watch === true);
  }

  private leave(c: Conn): void {
    for (const q of this.cups) if (q.includes(c)) q.splice(q.indexOf(c), 1);
    const [r, chair] = [c.room, c.chair];
    Object.assign(c, { room: null, chair: null });
    if (!r || !chair) return;
    this.resumes.delete(chair.resume);
    // In a match the seat stays on the board with what it has.
    if (r.settings.mode !== "range" && !chair.watch && (r.state === "play" || r.state === "count")) Object.assign(chair, { conn: null, here: false, lostAt: 1 });
    else r.chairs = r.chairs.filter((x) => x !== chair);
    if (!r.chairs.some((x) => x.here) && !r.cup) return this.drop(r);
    this.passHost(r);
    this.show(r);
  }

  private drop(r: Room): void {
    for (const c of r.chairs) {
      this.resumes.delete(c.resume);
      if (c.conn) {
        Object.assign(c.conn, { room: null, chair: null });
        this.say(c.conn, { k: "gone" });
      }
    }
    this.rooms.delete(r.code);
    this.db.prepare("DELETE FROM live WHERE code = ?").run(r.code);
  }

  // The match.

  private toLobby(r: Room): void {
    if (r.state === "lobby") return;
    r.state = "lobby";
    r.chairs = r.chairs.filter((c) => c.here);
    for (const c of r.chairs) Object.assign(c, { ready: false, agree: false, score: 0, shots: [], roundShots: 0, hits: [] });
    Object.assign(r, { round: 1, turn: null, until: 0, n: 0, saved: false });
  }

  private begin(r: Room): void {
    r.chairs = r.chairs.filter((c) => c.here);
    for (const c of r.chairs) Object.assign(c, { score: 0, shots: [], roundShots: 0, fired: 0, sent: [], agree: false, hits: [] });
    Object.assign(r, { state: "count", seed: randomInt(2 ** 31), startsAt: Date.now() + this.t.count, round: 1, turn: null, until: 0, paused: false, n: 0, saved: false });
    this.show(r);
  }

  private shooters = (r: Room) => r.chairs.filter((c) => !c.watch);
  private canShoot = (c: Chair) => c.here || Date.now() - c.lostAt < this.t.lost;

  private nextTurn(r: Room): void {
    const next = this.shooters(r).find((c) => c.roundShots < r.settings.shots && this.canShoot(c));
    if (!next) return this.nextRound(r);
    Object.assign(r, { turn: next.pid, until: Date.now() + this.t.turn, paused: !next.here, left: this.t.turn });
    this.show(r);
  }

  private nextRound(r: Room): void {
    if (r.round >= r.settings.rounds) return this.finish(r);
    r.round++;
    for (const c of r.chairs) c.roundShots = 0;
    r.until = Date.now() + this.t.round;
    if (r.settings.turns) return this.nextTurn(r);
    this.show(r);
  }

  private shot(c: Conn, r: Room, me: Chair, m: Extract<ToServer, { k: "shot" }>): void {
    if (me.watch) return this.no(c, "watch");
    // The same shot sent twice is answered twice and flown once.
    if (m.seq <= me.lastSeq) {
      const before = me.hits.find((h) => h.k === "hit" && h.seq === m.seq);
      return before ? this.say(c, before) : this.no(c, "seq");
    }
    const now = Date.now();
    if (r.state !== "play") return this.no(c, "turn");
    if (r.turn !== null && r.turn !== me.pid) return this.no(c, "turn");
    const free = r.settings.mode === "range";
    if (!free && me.roundShots >= r.settings.shots) return this.no(c, "turn");
    if (now - me.lastAt < 300) return this.no(c, "pace");
    me.lastSeq = m.seq;
    me.lastAt = now;
    const n = ++r.n;
    // The wind the player saw, as far back as an honest line may be late.
    const at = Math.min(now, Math.max(now - 500, m.at)) - r.startsAt;
    const s = matchShot(r.settings, cleanKit(me.kit, r.settings), r.seed, me.pid, me.fired++, at, m);
    this.stats.shots++;
    const round = (v: number) => Math.round(v * 1e4) / 1e4;
    const hole = { xM: round(s.xM), yM: round(s.yM), value: s.value };
    me.shots.push(hole);
    me.sent.push({ at, aimX: m.aimX, aimY: m.aimY, up: m.up, right: m.right });
    me.roundShots++;
    if (free && me.shots.length > 10) me.shots.shift(), me.sent.shift();
    me.score = free ? me.shots.reduce((t, x) => t + x.value, 0) : me.score + s.value;
    const hit: ToGame = { k: "hit", pid: me.pid, seq: m.seq, n, x: hole.xM, y: hole.yM, t: Math.round(s.timeS * 1000) / 1000, value: s.value };
    me.hits = [...me.hits.slice(-4), hit];
    this.tell(r, hit);
    if (free) return;
    this.keep(r);
    if (me.roundShots < r.settings.shots) return;
    if (r.settings.turns) this.nextTurn(r);
    else if (this.shooters(r).every((x) => x.roundShots >= r.settings.shots || !this.canShoot(x))) this.nextRound(r);
  }

  private finish(r: Room): void {
    const order = ranking(r.chairs) as Chair[];
    const id = randomUUID();
    // First on disk, then on the screens.
    this.db.exec("BEGIN");
    this.db.prepare("INSERT INTO matches (id, settings, seed, solver, seats, shots, at, inputs) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(id, JSON.stringify(r.settings), r.seed, SOLVER, JSON.stringify(order.map((c) => ({ pid: c.pid, name: c.name, score: c.score, team: c.team, here: c.here }))), JSON.stringify(Object.fromEntries(order.map((c) => [c.pid, c.shots]))), Date.now(), JSON.stringify(Object.fromEntries(order.map((c) => [c.pid, { kit: cleanKit(c.kit, r.settings), sent: c.sent }]))));
    for (const [i, c] of order.entries()) {
      if (c.player && this.db.prepare("SELECT 1 AS x FROM players WHERE id = ?").get(c.player)) this.db.prepare("INSERT INTO match_players VALUES (?, ?, ?, ?, ?)").run(id, c.player, c.pid, i + 1, c.score);
    }
    this.db.exec("COMMIT");
    Object.assign(r, { state: "done", turn: null, until: 0, paused: false, saved: true });
    this.stats.finished++;
    for (const c of r.chairs) c.ready = false;
    this.show(r);
    this.tell(r, { k: "end", id, order: order.map((c) => c.pid), teams: r.settings.mode === "team" ? teamScores(r.chairs) : null });
    if (r.cup) this.cupDone(r, order);
  }

  // Cups: everybody in pairs, the winner goes on.

  private cupLine(c: Conn, size: number): void {
    if (this.closing) return this.no(c, "closing");
    this.leave(c);
    const i = [8, 16, 32, 64].indexOf(size);
    const q = (this.cups[i] ??= []);
    for (let j = 0; j < 4; j++) this.cups[j] ??= [];
    q.push(c);
    for (const x of q) this.say(x, { k: "cup", size, here: q.length, round: 0, out: false, won: false });
    if (q.length < size) return;
    const cup: Cup = { size, alive: q.splice(0, size), round: 0, rooms: new Set(), nextAt: 0, winners: [] };
    for (const x of cup.alive) x.cup = cup;
    this.cupRound(cup);
  }

  private cupRound(cup: Cup): void {
    cup.round++;
    cup.winners = [];
    cup.nextAt = 0;
    const pairs = cup.alive;
    for (let i = 0; i < pairs.length; i += 2) {
      const r = this.open({ ...DEFAULT_MATCH, shots: 3 });
      r.cup = cup;
      cup.rooms.add(r);
      for (const c of pairs.slice(i, i + 2)) {
        if (this.conns.has(c)) this.sit(c, r, false);
        else r.chairs.push({ pid: r.nextPid++, name: c.name, ready: false, here: false, watch: false, team: 0, score: 0, shots: [], player: c.player, resume: "", kit: null, lastSeq: 0, lastAt: 0, lostAt: 1, hits: [], conn: null, agree: false, roundShots: 0, fired: 0, sent: [] });
      }
      const all = r.chairs;
      this.begin(r);
      r.chairs = all;
    }
    for (const c of pairs) this.say(c, { k: "cup", size: cup.size, here: pairs.length, round: cup.round, out: false, won: false });
  }

  private cupDone(r: Room, order: Chair[]): void {
    const cup = r.cup!;
    cup.rooms.delete(r);
    // Level on points, whoever is still on the line goes on.
    const win = order.find((c) => c.here) ?? order[0];
    for (const c of order) {
      if (c === win || !c.conn) continue;
      c.conn.cup = null;
      this.say(c.conn, { k: "cup", size: cup.size, here: 0, round: cup.round, out: true, won: false });
    }
    const conn = win.conn ?? cup.alive.find((x) => x.chair === win) ?? cup.alive.find((x) => x.name === win.name && !this.conns.has(x));
    if (conn) cup.winners.push(conn);
    if (cup.rooms.size) return;
    if (cup.winners.length > 1) {
      // Pairs stay in the order of the draw, however their matches ended.
      cup.alive = cup.alive.filter((c) => cup.winners.includes(c));
      cup.nextAt = Date.now() + this.t.between;
      this.running.add(cup);
      return;
    }
    const best = cup.winners[0];
    if (best) {
      best.cup = null;
      this.say(best, { k: "cup", size: cup.size, here: 1, round: cup.round, out: false, won: true });
    }
  }
  private running = new Set<Cup>();

  // The clock.

  private tick(): void {
    const began = performance.now();
    const now = Date.now();
    const second = now - this.beat >= 1000;
    if (second) this.beat = now;
    for (const c of [...this.conns, ...this.line]) {
      if (second) c.budget = Math.min(60, c.budget + 30);
      if (second && now - c.heard > this.t.silent / 3) c.ws.ping();
      if (now - c.heard > this.t.silent) c.ws.terminate();
    }
    for (const cup of this.running) {
      if (now < cup.nextAt) continue;
      this.running.delete(cup);
      this.cupRound(cup);
    }
    for (const r of this.rooms.values()) {
      if (r.moved.size) {
        const p = [...r.moved].flatMap((pid) => {
          const pose = r.chairs.find((c) => c.pid === pid)?.conn?.pose;
          return pose ? [[pid, ...pose] as [number, number, number, number, 0 | 1]] : [];
        });
        r.moved.clear();
        if (r.chairs.length > 1) this.tell(r, { k: "poses", p });
      }
      if (r.state === "count" && now >= r.startsAt) {
        r.state = "play";
        r.until = now + this.t.round;
        if (r.settings.turns) this.nextTurn(r);
        else this.show(r);
      } else if (r.state === "play" && r.settings.mode !== "range") {
        if (r.turn !== null) {
          const who = r.chairs.find((c) => c.pid === r.turn);
          if (r.paused ? !who || !this.canShoot(who) : now > r.until) {
            if (who) who.roundShots = r.settings.shots;
            r.paused = false;
            this.nextTurn(r);
          }
        } else if (now > r.until || this.shooters(r).every((c) => c.roundShots >= r.settings.shots || !this.canShoot(c))) this.nextRound(r);
      }
      if (!second) continue;
      if (r.settings.mode === "range") {
        const gone = r.chairs.filter((c) => !this.canShoot(c));
        if (gone.length) {
          r.chairs = r.chairs.filter((c) => !gone.includes(c));
          for (const c of gone) this.resumes.delete(c.resume);
          this.show(r);
        }
      }
      const empty = !r.chairs.some((c) => this.canShoot(c));
      const old = (r.state === "lobby" || r.state === "done") && (now - r.touched > this.t.idle || now - r.made > 12 * 3600000);
      if ((empty && r.state !== "play" && r.state !== "count") || (empty && r.settings.mode === "range") || old || (r.cup && r.state === "done" && !r.cup.rooms.has(r) && !r.chairs.some((c) => c.here))) this.drop(r);
    }
    // Rooms of this server stay visible to the others while it lives.
    if (second && this.node && Math.floor(now / 1000) % 10 === 0) this.db.prepare("UPDATE live SET at = ? WHERE node = ?").run(now, this.node);
    const ms = performance.now() - began;
    this.stats.tickMs = this.stats.tickMs * 0.98 + ms * 0.02;
    this.stats.worstTickMs = Math.max(this.stats.worstTickMs, ms);
  }
}
