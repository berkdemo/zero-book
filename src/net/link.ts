/** A direct line between two players. There is no server: one sends an invitation, the other sends back an answer. */
import { readMsg, type Msg } from "./relay";

/** Tells each side its own public address, which both need to meet over the internet. Nothing of the game passes through it. */
const ICE: RTCConfiguration = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] };

const b64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const squeeze = async (data: BlobPart, how: "in" | "out") => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(how === "in" ? new CompressionStream("deflate-raw") : new DecompressionStream("deflate-raw"))).arrayBuffer());

async function pack(d: RTCSessionDescription): Promise<string> {
  return `ZB${d.type === "offer" ? 1 : 2}.${b64(await squeeze(d.sdp, "in"))}`;
}

async function unpack(code: string, kind: 1 | 2): Promise<RTCSessionDescriptionInit | null> {
  const clean = code.replace(/\s+/g, "");
  if (!clean.startsWith(`ZB${kind}.`) || clean.length > 6000) return null;
  try {
    const bytes = Uint8Array.from(atob(clean.slice(4).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    return { type: kind === 1 ? "offer" : "answer", sdp: new TextDecoder().decode(await squeeze(bytes, "out")) };
  } catch {
    return null;
  }
}

export type LinkState = "waiting" | "open" | "closed";

export class Link {
  state: LinkState = "waiting";
  onMsg: (m: Msg) => void = () => undefined;
  onState: (s: LinkState) => void = () => undefined;
  private pc = new RTCPeerConnection(ICE);
  private channel: RTCDataChannel | null = null;

  constructor() {
    this.pc.addEventListener("datachannel", (e) => this.take(e.channel));
    this.pc.addEventListener("connectionstatechange", () => {
      if (["failed", "closed"].includes(this.pc.connectionState)) this.set("closed");
    });
  }

  private set(s: LinkState): void {
    if (this.state === s || this.state === "closed") return;
    this.state = s;
    this.onState(s);
  }

  private take(channel: RTCDataChannel): void {
    this.channel = channel;
    channel.addEventListener("open", () => this.set("open"));
    channel.addEventListener("close", () => this.set("closed"));
    channel.addEventListener("message", (e) => {
      if (typeof e.data !== "string" || e.data.length > 4000) return;
      try {
        const m = readMsg(JSON.parse(e.data));
        if (m) this.onMsg(m);
      } catch {
        // Not one of ours.
      }
    });
  }

  /** Waits until this side knows its own addresses, at most four seconds. */
  private async settled(): Promise<string> {
    if (this.pc.iceGatheringState !== "complete")
      await new Promise<void>((done) => {
        this.pc.addEventListener("icegatheringstatechange", () => this.pc.iceGatheringState === "complete" && done());
        setTimeout(done, 4000);
      });
    return pack(this.pc.localDescription!);
  }

  async invite(): Promise<string> {
    this.take(this.pc.createDataChannel("zero-book"));
    await this.pc.setLocalDescription(await this.pc.createOffer());
    return this.settled();
  }

  async answer(code: string): Promise<string | null> {
    const offer = await unpack(code, 1);
    if (!offer) return null;
    try {
      await this.pc.setRemoteDescription(offer);
      await this.pc.setLocalDescription(await this.pc.createAnswer());
    } catch {
      return null;
    }
    return this.settled();
  }

  async finish(code: string): Promise<boolean> {
    const answer = await unpack(code, 2);
    if (!answer || this.pc.signalingState !== "have-local-offer") return false;
    try {
      await this.pc.setRemoteDescription(answer);
      return true;
    } catch {
      return false;
    }
  }

  send(m: Msg): void {
    // A slow line drops the aim, never a shot.
    if (this.channel?.readyState === "open" && (m.k !== "aim" || this.channel.bufferedAmount < 20000)) this.channel.send(JSON.stringify(m));
  }

  close(): void {
    this.channel?.close();
    this.pc.close();
    this.set("closed");
  }
}
