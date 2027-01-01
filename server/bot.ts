/** A player without a screen. Speaks the same messages as the game; used by the tests and the load test. */
import { WebSocket } from "ws";
import { PROTOCOL, type Seat, type ToGame, type ToServer } from "../src/net/match";

export type RoomMsg = Extract<ToGame, { k: "room" }>;

export class Bot {
  ws!: WebSocket;
  room: RoomMsg | null = null;
  resume = "";
  seq = 0;
  offset = 0;
  got: ToGame[] = [];
  hits: Extract<ToGame, { k: "hit" }>[] = [];
  latency: number[] = [];
  bytes = 0;
  lastEnd: Extract<ToGame, { k: "end" }> | null = null;
  onMsg: (m: ToGame) => void = () => {};
  /** A bad line: waits this long before each message goes out or is heard. */
  lag: () => number = () => 0;
  private sent = new Map<number, number>();
  private inbox: string[] = [];
  private outbox: string[] = [];
  private outAt = 0;
  private inAt = 0;
  readonly url: string;
  readonly name: string;
  readonly token?: string;
  constructor(url: string, name: string, token?: string) {
    this.url = url;
    this.name = name;
    this.token = token;
  }

  connect(version = PROTOCOL): Promise<void> {
    return new Promise((ok, bad) => {
      const ws = (this.ws = new WebSocket(this.url));
      ws.on("open", () => {
        this.send({ k: "hello", v: version, name: this.name, token: this.token, resume: this.resume || undefined });
        ok();
      });
      ws.on("error", bad);
      ws.on("message", (raw) => {
        const text = String(raw);
        this.bytes += text.length;
        // One line keeps its order however late it is, as TCP does.
        this.inAt = Math.max(this.inAt, performance.now() + this.lag());
        this.inbox.push(text);
        const next = () => this.hear(JSON.parse(this.inbox.shift()!) as ToGame);
        const wait = this.inAt - performance.now();
        if (wait > 1 || this.inbox.length > 1) setTimeout(next, wait);
        else next();
      });
    });
  }

  private hear(m: ToGame): void {
    this.got.push(m);
    if (this.got.length > 400) this.got.splice(0, 200);
    if (m.k === "welcome") Object.assign(this, { resume: m.resume, offset: m.now - Date.now() });
    if (m.k === "room") this.room = m;
    if (m.k === "gone") this.room = null;
    if (m.k === "end") this.lastEnd = m;
    if (m.k === "hit") {
      this.hits.push(m);
      const at = this.sent.get(m.seq);
      if (m.pid === this.room?.me && at) {
        this.latency.push(performance.now() - at);
        this.sent.delete(m.seq);
      }
    }
    this.onMsg(m);
  }

  send(m: ToServer | string): void {
    const text = typeof m === "string" ? m : JSON.stringify(m);
    this.outAt = Math.max(this.outAt, performance.now() + this.lag());
    this.outbox.push(text);
    const go = () => {
      const first = this.outbox.shift()!;
      if (this.ws.readyState === WebSocket.OPEN) this.ws.send(first);
    };
    const wait = this.outAt - performance.now();
    if (wait > 1 || this.outbox.length > 1) setTimeout(go, wait);
    else go();
  }

  get me(): Seat | undefined {
    return this.room?.seats.find((s) => s.pid === this.room!.me);
  }

  get mayShoot(): boolean {
    const r = this.room;
    return Boolean(r && r.state === "play" && !this.me?.watch && (r.turn === null || r.turn === r.me) && !r.paused);
  }

  shoot(aimX = 0, aimY = 0, up = 0, right = 0): number {
    const seq = ++this.seq;
    this.sent.set(seq, performance.now());
    this.send({ k: "shot", seq, at: Date.now() + this.offset, aimX, aimY, up, right });
    return seq;
  }

  async until(f: () => unknown, ms = 5000): Promise<void> {
    const end = Date.now() + ms;
    while (!f()) {
      if (Date.now() > end) throw new Error(`${this.name} waited in vain: ${f}`);
      await new Promise((ok) => setTimeout(ok, 5));
    }
  }
  heard = (k: ToGame["k"]) => this.got.some((m) => m.k === k);
  why = (why: string) => this.got.some((m) => m.k === "no" && m.why === why);
  close(): void {
    this.ws.terminate();
  }
}
