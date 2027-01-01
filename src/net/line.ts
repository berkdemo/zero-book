/** The wire of an online match: one WebSocket that says hello, beats, measures itself and comes back by itself. */
import { PROTOCOL, type ToGame, type ToServer } from "./match";

export type Quality = "good" | "fair" | "poor" | "lost";
const BEAT = 5000;

/** How good the line is, from the middle round trip and the beats that never came back. */
export function qualityOf(trips: number[], missed: number): Quality {
  if (missed >= 2) return "lost";
  const mid = [...trips].sort((a, b) => a - b)[Math.floor(trips.length / 2)] ?? 0;
  return missed || mid > 250 ? "poor" : mid > 100 ? "fair" : "good";
}

/** Server clock minus ours. The quickest answer tells it best. */
export function offsetOf(samples: { trip: number; offset: number }[]): number {
  return samples.reduce((best, s) => (s.trip < best.trip ? s : best), { trip: Infinity, offset: 0 }).offset;
}

export class Line {
  state: "off" | "open" | "waiting" | "back" = "off";
  place = 0;
  trips: number[] = [];
  missed = 0;
  onMsg: (m: ToGame) => void = () => {};
  onState: () => void = () => {};
  private ws: WebSocket | null = null;
  private samples: { trip: number; offset: number }[] = [];
  private resume = "";
  private url = "";
  private hello = { name: "", token: undefined as string | undefined };
  private beat = 0;
  private lostAt = 0;
  private wanted = false;
  private queue: ToServer[] = [];

  get offset(): number {
    return offsetOf(this.samples);
  }
  get quality(): Quality {
    return this.state === "back" ? "lost" : qualityOf(this.trips, this.missed);
  }

  open(url: string, name: string, token?: string): void {
    if (this.wanted && url === this.url) return;
    this.close();
    Object.assign(this, { url, hello: { name, token }, wanted: true, resume: "", samples: [], trips: [] });
    this.dial();
  }

  private dial(): void {
    const ws = (this.ws = new WebSocket(`${this.url.replace(/^http/, "ws")}/v1/live`));
    ws.onopen = () => {
      ws.send(JSON.stringify({ k: "hello", v: PROTOCOL, ...this.hello, resume: this.resume || undefined } satisfies ToServer));
      this.missed = 0;
      this.ping();
      window.clearInterval(this.beat);
      this.beat = window.setInterval(() => this.ping(), BEAT);
    };
    ws.onmessage = (e) => this.hear(JSON.parse(String(e.data)) as ToGame);
    ws.onclose = () => {
      if (ws !== this.ws) return;
      window.clearInterval(this.beat);
      if (!this.wanted) return this.set("off");
      if (this.state !== "back") this.lostAt = Date.now();
      const first = this.state === "off" && !this.resume;
      // A seat is held for a minute. After that there is nothing to come back to.
      if (first || Date.now() - this.lostAt > 60000) {
        this.wanted = false;
        this.set("off");
        return this.onMsg({ k: "gone" });
      }
      this.set("back");
      window.setTimeout(() => this.wanted && this.dial(), Math.min(5000, 500 + (Date.now() - this.lostAt) / 4));
    };
  }

  private set(s: Line["state"]): void {
    this.state = s;
    this.onState();
  }

  private ping(): void {
    if (this.missed >= 3) return this.ws?.close();
    this.missed++;
    this.ws?.send(JSON.stringify({ k: "ping", t: Math.round(performance.now()) } satisfies ToServer));
  }

  private hear(m: ToGame): void {
    if (m.k === "pong") {
      const trip = performance.now() - m.t;
      this.missed = 0;
      this.trips = [...this.trips.slice(-8), trip];
      this.samples = [...this.samples.slice(-8), { trip, offset: m.now + trip / 2 - Date.now() }];
      return this.onState();
    }
    if (m.k === "welcome") {
      this.resume = m.resume;
      this.set("open");
      for (const q of this.queue.splice(0)) this.send(q);
      return;
    }
    if (m.k === "wait") {
      this.place = m.place;
      return this.set("waiting");
    }
    if (m.k === "no" && (m.why === "version" || m.why === "closing")) this.wanted = m.why === "closing" && Boolean(this.resume);
    this.onMsg(m);
  }

  /** Waits for the welcome. What is said while the line is down is not said at all. */
  send(m: ToServer): void {
    if (this.state === "open" && this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
    else if (this.wanted && (this.state === "off" || this.state === "waiting")) this.queue.push(m);
  }

  close(): void {
    this.wanted = false;
    this.queue = [];
    window.clearInterval(this.beat);
    this.ws?.close();
    this.ws = null;
    this.state = "off";
  }
}
