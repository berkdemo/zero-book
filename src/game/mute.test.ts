import { expect, it, vi } from "vitest";

/** A stand-in for the sound card: it only remembers what is plugged into what. */
class Param {
  value = 1;
  setValueAtTime(v: number) { this.value = v; return this; }
  setTargetAtTime(v: number) { this.value = v; return this; }
  linearRampToValueAtTime() { return this; }
  exponentialRampToValueAtTime() { return this; }
  cancelScheduledValues() { return this; }
}
class Node {
  to: unknown[] = [];
  gain?: Param;
  [key: string]: unknown;
  constructor(readonly kind: string) {
    for (const k of ["threshold", "knee", "ratio", "attack", "release", "frequency", "Q", "pan", "playbackRate", "detune", "delayTime"]) this[k] = new Param();
    if (kind === "Gain") this.gain = new Param();
  }
  connect(next: unknown) { this.to.push(next); return next; }
  disconnect() {}
  start() { sources.push(this); }
  stop() { stopped += 1; }
}
let stopped = 0;
const sources: Node[] = [];
const contexts: { destination: Node }[] = [];
class Context {
  currentTime = 0;
  sampleRate = 8000;
  state = "running";
  destination = new Node("Destination");
  constructor() {
    contexts.push(this);
    for (const kind of ["Gain", "DynamicsCompressor", "BiquadFilter", "Convolver", "WaveShaper", "StereoPanner", "Panner", "BufferSource", "Oscillator", "Delay"])
      (this as Record<string, unknown>)[`create${kind}`] = () => new Node(kind);
  }
  createBuffer(channels: number, length: number, sampleRate: number) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, sampleRate, duration: length / sampleRate, numberOfChannels: channels, getChannelData: (c: number) => data[c], copyToChannel: () => {} };
  }
  decodeAudioData() { return Promise.resolve(this.createBuffer(1, 80000, 8000)); }
  resume() { return Promise.resolve(); }
}

/** Every way from a sound to the ear. True when one of them never meets a gain of nothing. */
const heard = (n: Node, seen = new Set<Node>()): boolean => {
  if (n.kind === "Destination") return true;
  if (n.gain?.value === 0 || seen.has(n)) return false;
  seen.add(n);
  return n.to.some((next) => next instanceof Node && heard(next, seen));
};

it("no sound gets past the master volume at nothing", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("window", Object.assign(globalThis, { AudioContext: Context }));
  vi.stubGlobal("PannerNode", class extends Node { constructor() { super("Panner"); } });
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }));
  const a = await import("./audio");
  const scene = { weather: "rain" as const, indoor: false, tunnel: false, earPro: "off" as const, windMps: 3 };
  const every = async () => {
    sources.length = 0;
    a.unlockAudio();
    await vi.advanceTimersByTimeAsync(50);
    a.setFiringLine([{ calibre: ".308", x: 3 }], () => {});
    a.playShot({ suppressed: false, distanceM: 100, timeOfFlightS: 0.1, speedOfSoundMps: 340, muzzleVelocityMps: 940, impact: "steel" });
    a.playThud(100);
    a.playClick(3);
    a.playMove("bench", "prone");
    a.playPress();
    a.playDone();
    a.playSignal();
    a.playDryFire();
    a.playMagRing();
    a.playMagRelease();
    a.playMagInsert();
    a.playSide(0);
    a.playSample();
    a.compareEars();
    // Long enough for the neighbours and for steps behind the line.
    await vi.advanceTimersByTimeAsync(60000);
    a.leaveRange();
    return { all: sources.length, loud: sources.filter((s) => heard(s)).length };
  };
  a.setAudioScene({ ...scene, volume: 0 });
  const silent = await every();
  expect(silent.all).toBeGreaterThan(20);
  expect(silent.loud).toBe(0);
  a.setAudioScene({ ...scene, volume: 0.8 });
  const open = await every();
  expect(open.loud).toBe(open.all);
  vi.useRealTimers();
  // Sixty hits at once: the oldest give way, so the newest are always heard.
  stopped = 0;
  for (let i = 0; i < 60; i++) a.playThud(100);
  expect(stopped).toBeGreaterThanOrEqual(60 - a.MAX_VOICES);
  vi.unstubAllGlobals();
});
