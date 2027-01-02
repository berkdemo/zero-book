/**
 * Range audio from real recordings, mixed with the Web Audio API.
 * The recordings are CC0 (see CREDITS.md) and arrive with `npm run assets`. Timing uses the shot's
 * time of flight and the local speed of sound.
 *
 * Levels. Real peaks at the shooter's ear are far beyond any speaker, so only the differences are kept.
 * - .223 from a 16 in barrel, no suppressor: about 155 to 165 dB SPL peak.
 * - .223 with a typical rifle suppressor: about 130 to 140 dB SPL peak. The supersonic crack stays.
 * AFTactical publishes no dB figure for the S44, so this is the generic range, not a measured S44 value.
 */

import type { Ambience } from "../data/ambience";

export type EarPro = "off" | "passive" | "electronic";
export type ImpactKind = "paper" | "steel" | "dirt" | "none";
export type Calibre = ".223" | ".308" | "9mm" | "12ga" | ".22lr";

/** What the player can set apart: own rifle, the line beside, hits, the place itself, hands on the gear. */
export type AudioPart = "own" | "others" | "impacts" | "ambience" | "tools" | "ui";
export type AudioLevels = Record<AudioPart, number>;
export const FULL_LEVELS: AudioLevels = { own: 1, others: 1, impacts: 1, ambience: 1, tools: 1, ui: 0.5 };

export interface AudioScene {
  levels?: AudioLevels;
  /** Quiet listening: loud things come down, soft ones up. */
  night?: boolean;
  /** Roof over the line: short, strong reflections. Off: open field with a late, soft return. */
  indoor: boolean;
  tunnel: boolean;
  /** Rain drums, and birds keep quiet in it. Snow swallows the birds and most of the echo. */
  /** Something solid stands between the shooter and the people beside: partitions of the tunnel, or the boards when lying down. */
  walled?: boolean;
  weather?: "clear" | "overcast" | "fog" | "rain" | "snow";
  /** The place and the hour: birds, wind and insects. */
  ambience?: Ambience;
  earPro: EarPro;
  windMps: number;
  /** Master volume, 0 to 1. */
  volume: number;
}

export interface ShotSound {
  suppressed: boolean;
  /** Peak level, dB, from the calibre and the can. */
  blastDb?: number;
  caliber?: string;
  /** A handgun: the short bark of the 9 mm recording, deeper for the big bores. */
  pistol?: boolean;
  /** Bolt gun: the brass comes out when the hand works the bolt. */
  manualAction?: boolean;
  distanceM: number;
  timeOfFlightS: number;
  speedOfSoundMps: number;
  muzzleVelocityMps: number;
  impact: ImpactKind;
  /** Width of the plate that was hit, metres. A big one rings lower and longer. */
  plateM?: number;
}

export interface NeighbourShot {
  calibre: Calibre;
  /** Metres to the right of the shooter. Negative is left. */
  x: number;
  distanceM: number;
}

const UNSUPPRESSED_DB = 160;
const SUPPRESSED_DB = 135;
/** Bullet shock wave near the line. A suppressor does not touch it. */
const CRACK_DB = 144;
/** Typical peaks at one metre for the other guns on the line. */
const CALIBRE_DB: Record<Calibre, number> = { ".223": 160, ".308": 163, "9mm": 157, "12ga": 158, ".22lr": 141 };

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

/** Puts a sound around the head: -1 is hard left, 0 straight ahead, 1 hard right. Loudness is set elsewhere. */
function placed(ac: BaseAudioContext, side: number): PannerNode {
  const angle = (Math.max(-1, Math.min(1, side)) * Math.PI) / 2;
  return new PannerNode(ac, {
    panningModel: "HRTF",
    distanceModel: "linear",
    rolloffFactor: 0,
    positionX: Math.sin(angle),
    positionY: 0,
    positionZ: -Math.cos(angle),
  });
}

/** Playback gain of the muzzle blast, the owner's bare .223 being 1. */
export function blastGain(suppressed: boolean, db = suppressed ? SUPPRESSED_DB : UNSUPPRESSED_DB): number {
  // Above the .223 there is little room left before the limiter.
  return Math.min(1.7, dbToGain(db - UNSUPPRESSED_DB));
}

/**
 * Gain of someone else's shot. Falls with distance more slowly than the inverse law (17 rather than 20 dB
 * per tenfold), because speakers cannot carry the real range and a shot 60 m away must still be heard.
 */
export function neighbourGain(calibre: Calibre, distanceM: number): number {
  return dbToGain(CALIBRE_DB[calibre] - UNSUPPRESSED_DB - 17 * Math.log10(Math.max(1, distanceM)));
}

export function impactDelayS(timeOfFlightS: number, distanceM: number, speedOfSoundMps: number): number {
  return Math.max(0, timeOfFlightS + distanceM / Math.max(speedOfSoundMps, 280));
}

/** Playback speed of the ring for a plate this wide. The recording as used so far stands for 30 cm. */
export function plateRate(widthM = 0.3): number {
  return 0.42 * Math.max(0.6, Math.min(1.9, Math.sqrt(0.3 / Math.max(0.05, widthM))));
}

/** The bank behind the target throws the shot back: there and back at the speed of sound, weaker with the way it went. */
export function bermEcho(distanceM: number, speedOfSoundMps: number): { delayS: number; gain: number } {
  return { delayS: (2 * distanceM) / Math.max(speedOfSoundMps, 280), gain: Math.min(0.2, 6 / Math.max(1, distanceM)) };
}

/** Pieces cut from the recordings at load. `at` lists start and end seconds of each take. */
export const CLIPS = {
  rifle: { file: "ar15_close.mp3", at: [[0, 2.6]] },
  rifleFar: { file: "ar15_50yd.mp3", at: [[0.4, 3.8]] },
  suppressed: { file: "rifle_suppressed.mp3", at: [[0, 0.33]] },
  crack: { file: "bullet_crack.mp3", at: [[0, 0.39]] },
  r308: { file: "rifle_308.mp3", at: [[2.28, 3.02], [12.05, 12.8]] },
  r22: { file: "rifle_22.mp3", at: [[0.55, 2.05], [3.25, 4.7], [6.1, 7.8]] },
  pistol9: { file: "pistol_9mm.mp3", at: [[0, 1.66]] },
  shotgun: { file: "shotgun_12ga.mp3", at: [[0, 1.2]] },
  bolt: { file: "ar15_action.mp3", at: [[3.4, 3.95], [2.82, 3.4], [1.52, 2.1]] },
  magOut: { file: "rifle_reload.mp3", at: [[0.4, 1.0]] },
  magIn: { file: "rifle_reload.mp3", at: [[2.2, 2.9]] },
  charge: { file: "rifle_reload.mp3", at: [[4.05, 5.1]] },
  brass: { file: "brass_drop.mp3", at: [[0, 1.4], [2.25, 3.6], [4.0, 5.3], [5.35, 6.8], [7.55, 9.2]] },
  plate: { file: "steel_plate.mp3", at: [[0, 0.61]] },
  ping: { file: "steel_ping.mp3", at: [[0, 2.8]] },
  paper: { file: "cardboard_hit.mp3", at: [[0, 0.3]] },
  dirt: { file: "dirt_hit.mp3", at: [[0.2, 0.8]] },
  steps: { file: "steps_gravel.mp3", at: [[3.1, 10.8]] },
  chatter: { file: "chatter.mp3", at: [[0, 121]] },
  wind: { file: "wind_field.mp3", at: [[0, 27.8]] },
  birds: { file: "meadow_birds.mp3", at: [[0, 62]] },
  rain: { file: "rain.mp3", at: [[0, 10.8]] },
  chain: { file: "chain.mp3", at: [[0, 0.73]] },
  detent: { file: "click_metal.mp3", at: [[0.08, 0.17], [0.28, 0.37]] },
  setDown: { file: "wood_set.mp3", at: [[0, 0.3]] },
  cloth1: { file: "cloth1.mp3", at: [[0, 0.63]] },
  cloth2: { file: "cloth2.mp3", at: [[0, 0.39]] },
  cloth3: { file: "cloth3.mp3", at: [[0, 0.5]] },
  cloth4: { file: "cloth4.mp3", at: [[0, 0.42]] },
  snow0: { file: "step_snow0.mp3", at: [[0, 0.4]] },
  snow1: { file: "step_snow1.mp3", at: [[0, 0.4]] },
  snow2: { file: "step_snow2.mp3", at: [[0, 0.4]] },
  snow3: { file: "step_snow3.mp3", at: [[0, 0.4]] },
  snow4: { file: "step_snow4.mp3", at: [[0, 0.4]] },
  uiClick: { file: "ui_click.mp3", at: [[0, 0.2]] },
  uiDone: { file: "ui_done.mp3", at: [[0, 0.6]] },
} satisfies Record<string, { file: string; at: number[][] }>;
type ClipName = keyof typeof CLIPS;
/** Beds keep their own start. Everything else is trimmed to its attack so timing stays exact. */
const BEDS: ClipName[] = ["chatter", "wind", "birds", "steps", "rain"];
/** These run round and round, so their end is laid over their start. */
const LOOPS: ClipName[] = ["chatter", "wind", "birds", "rain"];
const CLOTH = ["cloth1", "cloth2", "cloth3", "cloth4"] as const;
const SNOW = ["snow0", "snow1", "snow2", "snow3", "snow4"] as const;

const CALIBRE_CLIP: Record<Calibre, ClipName> = { ".223": "rifleFar", ".308": "r308", "9mm": "pistol9", "12ga": "shotgun", ".22lr": "r22" };

const files = new Map<string, Promise<ArrayBuffer | null>>();
function fetchFile(file: string): Promise<ArrayBuffer | null> {
  let got = files.get(file);
  if (!got) {
    got = fetch(`./__cursor/assets/range/snd/${file}`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
    files.set(file, got);
  }
  return got;
}

interface PlayOptions {
  /** Hands out the volume, for a sound that changes while it runs. */
  hold?: (gain: GainNode) => void;
  when: number;
  gain: number;
  pan?: number;
  rate?: number;
  lowpassHz?: number;
  highpassHz?: number;
  loop?: boolean;
  /** Send to the room or field reflections, 0 to 1. */
  tail?: number;
  /** A short hard click on top of the recording, and a push near 60 Hz under it, both as a share of `gain`. */
  click?: number;
  bass?: number;
  /** Comes from beside the shooter, where a wall may stand between. */
  beside?: boolean;
  /** Not in the world: buttons of a page. */
  flat?: boolean;
}

/** The limiter lets the first millisecond through. This bends anything over 0.8 so that it never reaches full scale. */
function softCeiling(ac: BaseAudioContext, from: AudioNode): AudioNode {
  const RANGE = 4;
  const curve = new Float32Array(8193);
  for (let i = 0; i < curve.length; i++) {
    const x = ((i / (curve.length - 1)) * 2 - 1) * RANGE;
    const over = Math.abs(x) - 0.8;
    curve[i] = over <= 0 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh(over / 0.18));
  }
  const down = ac.createGain();
  down.gain.value = 1 / RANGE;
  const shaper = ac.createWaveShaper();
  shaper.curve = curve;
  from.connect(down).connect(shaper);
  return shaper;
}

/** No two hits sound the same: up to 5 % in pitch and 2 dB in loudness, either way. */
export function vary(random: () => number = Math.random): { rate: number; gain: number } {
  return { rate: 0.95 + random() * 0.1, gain: dbToGain(random() * 4 - 2) };
}

/** Another take than the last one of this recording, as long as there is another. */
export function nextTake(count: number, last: number | undefined, random: () => number = Math.random): number {
  if (count < 2 || last === undefined) return Math.floor(random() * count);
  return (last + 1 + Math.floor(random() * (count - 1))) % count;
}

/** What gets through a wall, and how long the ear takes to notice that one has come between. */
export const WALL_HZ = 800;
const WALL_S = 0.2;

/** Recordings that may sound at once. */
export const MAX_VOICES = 32;

/** The whole mix on one context, so a test can render it offline and measure it. */
export class RangeMix {
  private clips = new Map<ClipName, AudioBuffer[]>();
  private guns: GainNode;
  private gunComp: DynamicsCompressorNode;
  private gunEar: BiquadFilterNode;
  private room: GainNode;
  private roomEar: BiquadFilterNode;
  private tail: ConvolverNode;
  private master: GainNode;
  private parts: Record<AudioPart, GainNode>;
  private squeeze: DynamicsCompressorNode;
  private tailKind = "";
  private last = new Map<ClipName, number>();
  private walls: Record<"others" | "ambience", BiquadFilterNode>;

  constructor(readonly ac: BaseAudioContext) {
    this.guns = ac.createGain();
    this.gunComp = ac.createDynamicsCompressor();
    this.gunEar = ac.createBiquadFilter();
    this.gunEar.type = "lowpass";
    this.room = ac.createGain();
    this.roomEar = ac.createBiquadFilter();
    this.roomEar.type = "lowpass";
    this.tail = ac.createConvolver();
    this.master = ac.createGain();
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.12;
    this.squeeze = ac.createDynamicsCompressor();
    this.squeeze.knee.value = 6;
    this.squeeze.attack.value = 0.003;
    this.squeeze.release.value = 0.25;
    const part = (to: AudioNode) => {
      const node = ac.createGain();
      node.connect(to);
      return node;
    };
    this.parts = { own: part(this.guns), others: part(this.guns), impacts: part(this.room), ambience: part(this.room), tools: part(this.room), ui: part(this.room) };
    const wall = (to: AudioNode) => {
      const node = ac.createBiquadFilter();
      node.type = "lowpass";
      node.frequency.value = 20000;
      node.connect(to);
      return node;
    };
    this.walls = { others: wall(this.parts.others), ambience: wall(this.parts.ambience) };
    this.tail.connect(this.guns);
    this.guns.connect(this.gunComp).connect(this.gunEar).connect(this.master);
    this.room.connect(this.roomEar).connect(this.master);
    this.master.connect(this.squeeze).connect(limiter);
    softCeiling(ac, limiter).connect(ac.destination);
  }

  async load(): Promise<void> {
    await Promise.all(
      (Object.keys(CLIPS) as ClipName[]).map(async (name) => {
        const raw = await fetchFile(CLIPS[name].file);
        if (!raw) return;
        const whole = await this.ac.decodeAudioData(raw.slice(0)).catch(() => null);
        if (whole) this.clips.set(name, CLIPS[name].at.map(([from, to]) => this.cut(whole, from, to, !BEDS.includes(name), LOOPS.includes(name))));
      }),
    );
  }

  /** Mono slice at full scale with a faded end. */
  private cut(whole: AudioBuffer, fromS: number, toS: number, trim: boolean, loop: boolean): AudioBuffer {
    const sr = whole.sampleRate;
    let from = Math.floor(fromS * sr);
    const to = Math.min(whole.length, Math.floor(toS * sr));
    const mono = new Float32Array(Math.max(1, to - from));
    for (let c = 0; c < whole.numberOfChannels; c++) {
      const data = whole.getChannelData(c);
      for (let i = 0; i < mono.length; i++) mono[i] += data[from + i] / whole.numberOfChannels;
    }
    let peak = 1e-4;
    for (const v of mono) peak = Math.max(peak, Math.abs(v));
    let start = 0;
    if (trim) {
      while (start < mono.length && Math.abs(mono[start]) < peak * 0.2) start++;
      start = Math.max(0, start - Math.floor(sr * 0.002));
    }
    from = start;
    const lap = loop ? Math.min(Math.floor(mono.length / 4), Math.floor(sr * 0.6)) : 0;
    const length = mono.length - from - lap;
    const buffer = this.ac.createBuffer(1, length, sr);
    const out = buffer.getChannelData(0);
    const fade = Math.min(length / 3, sr * (trim ? 0.12 : 0.02));
    if (lap) {
      // Equal power: the last bit of the take fades out under the first bit of it.
      for (let i = 0; i < length; i++) out[i] = mono[i] / peak;
      for (let i = 0; i < lap; i++) out[i] = (mono[i] * Math.sqrt(i / lap) + mono[length + i] * Math.sqrt(1 - i / lap)) / peak;
      return buffer;
    }
    for (let i = 0; i < length; i++) out[i] = (mono[from + i] / peak) * Math.min(1, (length - i) / fade);
    return buffer;
  }

  setScene(scene: AudioScene): void {
    const { ac } = this;
    const at = ac.currentTime;
    const set = (param: AudioParam, value: number) => param.setTargetAtTime(value, at, 0.02);
    if (at === 0) {
      for (const [p, v] of this.sceneValues(scene)) p.value = v;
    } else for (const [p, v] of this.sceneValues(scene)) set(p, v);
    for (const { frequency } of Object.values(this.walls)) {
      const to = scene.walled ? WALL_HZ : 20000;
      if (at === 0) frequency.value = to;
      else {
        frequency.cancelScheduledValues(at);
        frequency.setValueAtTime(Math.max(1, frequency.value), at);
        frequency.exponentialRampToValueAtTime(to, at + WALL_S);
      }
    }
    const kind = scene.tunnel ? "tunnel" : scene.indoor ? "roof" : scene.weather === "snow" ? "snow" : "open";
    if (kind !== this.tailKind) {
      this.tailKind = kind;
      this.tail.buffer = this.reflections(kind);
    }
  }

  private sceneValues(scene: AudioScene): [AudioParam, number][] {
    // Passive muffs dull everything alike. Electronic ones clamp the shots and lift quiet speech.
    const ear = {
      off: { threshold: 0, ratio: 1, gunHz: 20000, guns: 1, roomHz: 20000, room: 1 },
      passive: { threshold: 0, ratio: 1, gunHz: 750, guns: 0.3, roomHz: 650, room: 0.35 },
      electronic: { threshold: -34, ratio: 5, gunHz: 5200, guns: 0.5, roomHz: 9000, room: 2.4 },
    }[scene.earPro];
    return [
      [this.gunComp.threshold, ear.threshold],
      [this.gunComp.ratio, ear.ratio],
      [this.gunComp.attack, 0.002],
      [this.gunComp.release, 0.2],
      [this.gunEar.frequency, ear.gunHz],
      [this.guns.gain, ear.guns],
      [this.roomEar.frequency, ear.roomHz],
      [this.room.gain, ear.room],
      [this.master.gain, scene.volume * (scene.night ? 0.65 : 1)],
      [this.squeeze.threshold, scene.night ? -30 : 0],
      [this.squeeze.ratio, scene.night ? 2.5 : 1],
      ...(Object.keys(this.parts) as AudioPart[]).map((k): [AudioParam, number] => [this.parts[k].gain, scene.levels?.[k] ?? 1]),
    ];
  }

  /** Reflection pattern of the place. The recordings carry their own near field, so this is only the return. */
  private reflections(place: "tunnel" | "roof" | "open" | "snow"): AudioBuffer {
    const { ac } = this;
    const kind = place === "snow" ? "open" : place;
    // Fresh snow takes most of what would come back.
    const kept = place === "snow" ? 0.35 : 1;
    const seconds = kind === "open" ? 2.4 : kind === "roof" ? 0.8 : 1.8;
    const length = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(2, length, ac.sampleRate);
    // Tree lines and berms answer late and soft. Roof, posts and back wall answer at once and hard.
    const returns = kind === "open" ? [[0.34, 0.5], [0.61, 0.36], [0.95, 0.26], [1.4, 0.14]] : [[0.012, 0.9], [0.021, 0.7], [0.034, 0.55], [0.058, 0.4], [0.09, 0.3]];
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      let low = 0;
      for (let i = 0; i < length; i++) {
        const t = i / ac.sampleRate;
        let level = kind === "open" ? 0.05 * Math.exp(-t * 2.2) : 0.35 * Math.exp(-t * (kind === "roof" ? 9 : 3));
        for (const [when, size] of returns) if (t > when) level += size * Math.exp(-(t - when) * (kind === "open" ? 14 : 45)) * (kind === "open" ? 0.4 : 1);
        const smooth = kind === "open" ? 0.12 : 0.5;
        low += smooth * (Math.random() * 2 - 1 - low);
        data[i] = low * level * kept;
      }
    }
    return buffer;
  }

  /** Sounds playing now, oldest first. */
  private voices: AudioBufferSourceNode[] = [];

  /** Too many at once turn to mud and cost a weak machine its breath: the oldest short one goes. */
  private admit(src: AudioBufferSourceNode): void {
    this.voices.push(src);
    src.onended = () => (this.voices = this.voices.filter((v) => v !== src));
    if (this.voices.length <= MAX_VOICES) return;
    const old = this.voices.findIndex((v) => !v.loop);
    if (old >= 0 && this.voices[old] !== src) this.voices.splice(old, 1)[0].stop();
  }

  play(name: ClipName, part: AudioPart, o: PlayOptions): AudioBufferSourceNode | null {
    const takes = this.clips.get(name);
    if (!takes?.length) return null;
    const { ac } = this;
    const pick = nextTake(takes.length, this.last.get(name));
    this.last.set(name, pick);
    const change = o.loop ? { rate: 1, gain: 1 } : vary();
    const src = ac.createBufferSource();
    src.buffer = takes[pick];
    src.loop = Boolean(o.loop);
    src.playbackRate.value = (o.rate ?? 1) * change.rate;
    const gain = ac.createGain();
    gain.gain.value = o.gain * change.gain;
    o.hold?.(gain);
    let node: AudioNode = src;
    for (const [type, hz] of [["lowpass", o.lowpassHz], ["highpass", o.highpassHz]] as const) {
      if (!hz) continue;
      const filter = ac.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = Math.min(hz, 20000);
      node = node.connect(filter);
    }
    const pan = o.flat ? ac.createGain() : placed(ac, o.pan ?? 0);
    const out = o.beside && (part === "others" || part === "ambience") ? this.walls[part] : this.parts[part];
    node.connect(gain).connect(pan).connect(out);
    if (o.click) this.click(o.when, o.click, gain, o.lowpassHz);
    if (o.bass) this.push(o.when, o.bass, change.rate, gain);
    if (o.tail) {
      const send = ac.createGain();
      send.gain.value = o.tail * this.parts[part].gain.value;
      pan.connect(send).connect(this.tail);
    }
    src.start(o.when);
    this.admit(src);
    return src;
  }

  private snapNoise: AudioBuffer | null = null;
  /** Six thousandths of a second of noise: the hard edge of a hit. */
  private click(when: number, level: number, to: AudioNode, lowpassHz = 20000): void {
    const { ac } = this;
    if (!this.snapNoise) {
      const n = Math.floor(ac.sampleRate * 0.006);
      this.snapNoise = ac.createBuffer(1, n, ac.sampleRate);
      const data = this.snapNoise.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    }
    const src = ac.createBufferSource();
    src.buffer = this.snapNoise;
    const dull = ac.createBiquadFilter();
    dull.type = "lowpass";
    dull.frequency.value = Math.min(20000, lowpassHz);
    const gain = ac.createGain();
    gain.gain.value = level;
    src.connect(dull).connect(gain).connect(to);
    src.start(when);
  }

  /** A push of air that falls to about 60 Hz and is gone in a fifth of a second. */
  private push(when: number, level: number, rate: number, to: AudioNode): void {
    const { ac } = this;
    const tone = ac.createOscillator();
    tone.frequency.setValueAtTime(95 * rate, when);
    tone.frequency.exponentialRampToValueAtTime(58 * rate, when + 0.05);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.2);
    tone.connect(gain).connect(to);
    tone.start(when);
    tone.stop(when + 0.21);
  }

  /** The zoom ring, the headphone check, the hammer on nothing: tiny ticks made here, each from its own side. */
  tick(freq: number, seconds: number, peak: number, pan: number, when: number): void {
    const { ac } = this;
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * seconds), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / data.length);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 2.5;
    const gain = ac.createGain();
    gain.gain.value = peak * this.parts.tools.gain.value;
    src.connect(filter).connect(gain).connect(placed(ac, pan)).connect(this.master);
    src.start(when);
  }

  /** The shot timer, on the bench to the right. */
  beep(when: number): void {
    const { ac } = this;
    const tone = ac.createOscillator();
    tone.type = "square";
    tone.frequency.value = 2600;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.07, when);
    gain.gain.setValueAtTime(0.07, when + 0.28);
    gain.gain.linearRampToValueAtTime(0, when + 0.3);
    tone.connect(gain).connect(placed(ac, 0.25)).connect(this.master);
    tone.start(when);
    tone.stop(when + 0.3);
  }

  shot(shot: ShotSound, t: number): void {
    const supersonic = shot.muzzleVelocityMps > shot.speedOfSoundMps;
    const crack = dbToGain(CRACK_DB - UNSUPPRESSED_DB);
    const blast = blastGain(shot.suppressed, shot.blastDb);
    const rim = shot.caliber === ".22 LR";
    const big = !rim && shot.caliber !== undefined && !shot.caliber.startsWith(".223");
    // There is no recording of the magnums. The .308 played a little slower stands in for them.
    const heavy = shot.caliber === ".50 BMG" ? 0.78 : shot.caliber === ".338 Lapua" || shot.caliber === ".300 Win Mag" ? 0.9 : 1;
    if (shot.suppressed) {
      // A dull low thump from the can. What stings is the bullet's own crack, thin and high.
      this.play("suppressed", "own", { when: t, gain: blast * 1.4, rate: heavy, lowpassHz: 1500, tail: 0.25, click: 0.12, bass: 0.5 });
      if (supersonic) this.play("crack", "own", { when: t + 0.004, gain: crack, rate: 1.25, highpassHz: 1300, tail: 0.5 });
    } else {
      const wide = shot.caliber === ".45 ACP" ? 0.86 : shot.caliber === ".40 S&W" || shot.caliber === "10mm Auto" ? 0.93 : 1;
      this.play(rim ? "r22" : shot.pistol ? "pistol9" : big ? "r308" : "rifle", "own", { when: t, gain: rim ? 0.2 : blast * (shot.pistol ? 0.75 : 1), rate: shot.pistol ? wide : heavy, tail: 0.5, click: 0.25, bass: rim ? 0.15 : shot.pistol ? 0.35 : 0.6 });
      if (supersonic) this.play("crack", "own", { when: t + 0.004, gain: crack, rate: 1.25, highpassHz: 1300, tail: 0.3 });
    }
    // The action works at the same level either way, so a can lets the shooter hear it.
    const eject = shot.manualAction ? 1.15 : 0;
    if (shot.manualAction) this.play("charge", "own", { when: t + 0.7, gain: dbToGain(-24), pan: 0.15 });
    else this.play("bolt", "own", { when: t + 0.045, gain: dbToGain(-27), pan: 0.15 });
    this.play("brass", "own", { when: t + eject + 0.42 + Math.random() * 0.12, gain: dbToGain(-29), pan: 0.55 });
    const slap = scene.indoor || scene.tunnel ? null : bermEcho(shot.distanceM, shot.speedOfSoundMps);
    if (slap) this.play("rifleFar", "own", { when: t + slap.delayS, gain: blast * slap.gain, lowpassHz: 900 });
    if (shot.impact !== "none") this.impact(t + impactDelayS(shot.timeOfFlightS, shot.distanceM, shot.speedOfSoundMps), shot.impact, shot.distanceM, shot.plateM);
  }

  thud(distanceM: number): void {
    this.play("dirt", "impacts", { when: this.ac.currentTime + distanceM / 340, gain: 0.7 / (1 + distanceM / 120), rate: 0.62, lowpassHz: 520, click: 0.1, bass: 0.7, tail: 0.2 });
  }

  impact(when: number, kind: ImpactKind, distanceM: number, plateM?: number): void {
    const far = 1 / (1 + distanceM / 90);
    const lowpassHz = 16000 / (1 + distanceM / 160);
    if (kind === "steel") {
      this.play("plate", "impacts", { when, gain: 0.32 * far, lowpassHz, click: 0.5, bass: 0.35, tail: 0.3 });
      this.play("ping", "impacts", { when, gain: 0.3 * far, rate: plateRate(plateM), lowpassHz, tail: 0.2 });
      // The plate swings back on its chains a moment later.
      this.play("chain", "impacts", { when: when + 0.28, gain: 0.1 * far, lowpassHz });
    } else if (kind === "paper") this.play("paper", "impacts", { when, gain: 0.16 * far, lowpassHz, click: 0.4, bass: 0.25, tail: 0.15 });
    else if (kind === "dirt") this.play("dirt", "impacts", { when, gain: 0.3 * far, lowpassHz: Math.min(lowpassHz, 2400), click: 0.15, bass: 0.6, tail: 0.25 });
  }

  neighbour(shot: NeighbourShot, t: number): void {
    this.play(CALIBRE_CLIP[shot.calibre], "others", {
      when: t + shot.distanceM / 343,
      gain: neighbourGain(shot.calibre, shot.distanceM),
      pan: shot.x / Math.max(4, shot.distanceM * 0.8),
      lowpassHz: 15000 / (1 + shot.distanceM / 14),
      tail: 0.5,
      beside: true,
      click: 0.15,
      bass: 0.4,
    });
  }

  windVoice: GainNode | null = null;

  /** Field crickets, made here: three short pulses near 4.6 kHz about twice a second, from two places in the grass. */
  private crickets(when: number, level: number): AudioBufferSourceNode[] {
    const { ac } = this;
    const seconds = 4;
    return ([[-0.8, 4620, 0.5, 0.05], [0.65, 4380, 0.8, 0.21]] as const).map(([pan, hz, every, first]) => {
      const buffer = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
      const out = buffer.getChannelData(0);
      for (let chirp = first; chirp < seconds - 0.1; chirp += every) for (let p = 0; p < 3; p++) {
        const from = Math.floor((chirp + p * 0.026) * ac.sampleRate);
        const len = Math.floor(0.017 * ac.sampleRate);
        for (let i = 0; i < len; i++) out[from + i] += Math.sin((i / ac.sampleRate) * hz * 2 * Math.PI) * Math.sin((i / len) * Math.PI) ** 2;
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const gain = ac.createGain();
      gain.gain.value = level;
      src.connect(gain).connect(placed(ac, pan)).connect(this.parts.ambience);
      src.start(when);
      return src;
    });
  }

  bed(scene: AudioScene): AudioBufferSourceNode[] {
    const t = this.ac.currentTime;
    const wet = scene.weather === "rain" && !scene.tunnel;
    const air = scene.ambience ?? { birds: 0.8, birdRate: 1, wind: 1, windHz: 2200, insects: 0 };
    const beds = [
      this.play("wind", "ambience", { when: t, gain: windGain(scene), loop: true, lowpassHz: air.windHz, hold: (g) => (this.windVoice = g) }),
      wet ? this.play("rain", "ambience", { when: t, gain: scene.indoor ? 0.16 : 0.11, loop: true, lowpassHz: scene.indoor ? 5200 : 9000 }) : null,
      scene.tunnel || wet || scene.weather === "snow" || !air.birds ? null : this.play("birds", "ambience", { when: t, gain: 0.034 * air.birds, loop: true, pan: -0.3, rate: air.birdRate }),
      ...(scene.tunnel || !air.insects ? [] : this.crickets(t, 0.012 * air.insects)),
      // People further down the line. The low-pass keeps it a murmur: no word can be made out.
      this.play("chatter", "ambience", { when: t, gain: 0.075, loop: true, pan: 0.35, lowpassHz: 900, beside: true }),
    ];
    return beds.filter((b) => b !== null);
  }
}

let live: { ac: AudioContext; mix: RangeMix; ready: Promise<void> } | null = null;
const windGain = (at: Pick<AudioScene, "windMps" | "ambience">) => (0.05 + Math.min(0.12, at.windMps * 0.018)) * (at.ambience?.wind ?? 1);
/** The wind at the player's ear, heard as it rises and falls. */
export function windHeard(mps: number): void {
  if (beds && live?.mix.windVoice) live.mix.windVoice.gain.setTargetAtTime(windGain({ ...scene, windMps: mps }), live.mix.ac.currentTime, 0.6);
}

let scene: AudioScene = { indoor: true, tunnel: false, earPro: "off", windMps: 1.5, volume: 0.8 };
let beds: AudioBufferSourceNode[] | null = null;
let lifeTimer = 0;
let onNeighbour: ((shot: NeighbourShot) => void) | null = null;
let line: Pick<NeighbourShot, "calibre" | "x">[] = [
  { calibre: ".308", x: -6.4 },
  { calibre: "9mm", x: -3.2 },
  { calibre: ".22lr", x: 3.2 },
  { calibre: "12ga", x: 6.4 },
];

function audio(): typeof live {
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!live) {
    const ac = new Ctor();
    const mix = new RangeMix(ac);
    live = { ac, mix, ready: mix.load() };
    mix.setScene(scene);
    void live.ready.then(() => {
      if (beds) startBeds();
    });
  }
  if (live.ac.state === "suspended") void live.ac.resume();
  return live;
}

/** Download early so the first shot already has its sound. Needs no user gesture. */
export function preloadAudio(): void {
  for (const { file } of Object.values(CLIPS)) void fetchFile(file);
}

export function setAudioScene(next: AudioScene): void {
  const turned = scene.weather !== next.weather || scene.tunnel !== next.tunnel || JSON.stringify(scene.ambience) !== JSON.stringify(next.ambience);
  scene = next;
  live?.mix.setScene(scene);
  // Rain starts and birds stop with the weather.
  if (turned && beds) startBeds();
}

export function unlockAudio(): void {
  if (!audio() || beds) return;
  startBeds();
  scheduleNeighbour(3500);
  scheduleSteps();
}

function startBeds(): void {
  beds?.forEach((bed) => bed.stop());
  beds = live?.mix.bed(scene) ?? [];
}

/** Out of sight, out of hearing: the whole mix rests while the window is hidden. */
export function pauseAudio(hidden: boolean): void {
  if (!live) return;
  void (hidden ? live.ac.suspend() : live.ac.resume());
}

/** The range falls silent when the player leaves it. */
export function leaveRange(): void {
  if (!beds) return;
  beds.forEach((bed) => bed.stop());
  beds = null;
  window.clearTimeout(lifeTimer);
  window.clearTimeout(stepTimer);
}

/** Who shoots on the lanes beside the player. The 3D line passes its own shooters here. */
export function setFiringLine(shooters: Pick<NeighbourShot, "calibre" | "x">[], heard: (shot: NeighbourShot) => void): void {
  line = shooters;
  onNeighbour = heard;
}

/** In an online match the people beside you are the other players: nobody fires but them. */
let lineTaken = false;
let lineAt = 0;
export function takeLine(on: boolean): void {
  lineTaken = on;
}
/** Another player's shot, heard from the lane beside. Ten at once sound like a few, so nobody drowns the rest. */
export function lineShot(seat: number): void {
  if (!live || !beds || document.hidden || !line.length || performance.now() - lineAt < 120) return;
  lineAt = performance.now();
  const pick = line[seat % line.length];
  const shot: NeighbourShot = { ...pick, distanceM: Math.hypot(pick.x, 0.6) };
  live.mix.neighbour(shot, live.ac.currentTime);
  onNeighbour?.(shot);
}

function scheduleNeighbour(inMs = 2500 + Math.random() * 9000): void {
  lifeTimer = window.setTimeout(() => {
    if (!beds) return;
    if (live && !document.hidden && !lineTaken) {
      const far = Math.random() < 0.3 || !line.length;
      const pick = line[Math.floor(Math.random() * line.length)];
      const calibres: Calibre[] = [".223", ".308", "9mm", "12ga", ".22lr"];
      const shot: NeighbourShot = far
        ? { calibre: calibres[Math.floor(Math.random() * 5)], x: (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 60), distanceM: 45 + Math.random() * 90 }
        : { ...pick, distanceM: Math.hypot(pick.x, 0.6) };
      live.mix.neighbour(shot, live.ac.currentTime);
      if (!far) onNeighbour?.(shot);
    }
    // Shooters work in strings: sometimes a quick follow-up, sometimes a long pause.
    scheduleNeighbour(Math.random() < 0.35 ? 1100 + Math.random() * 1200 : undefined);
  }, inMs);
}

let stepTimer = 0;
function scheduleSteps(): void {
  stepTimer = window.setTimeout(() => {
    if (!beds) return;
    if (live && !document.hidden) {
      const pan = Math.random() < 0.5 ? -0.6 : 0.6;
      const now = live.ac.currentTime;
      if (scene.weather === "snow") {
        for (let i = 0; i < 12; i++) live.mix.play(SNOW[(i * 2) % 5], "ambience", { when: now + i * 0.58 + Math.random() * 0.03, gain: 0.08, pan: pan * (1 - i / 14) });
      } else live.mix.play("steps", "ambience", { when: now, gain: 0.07, pan, beside: true })?.stop(now + 7.6);
    }
    scheduleSteps();
  }, 14000 + Math.random() * 26000);
}

/** Told about sounds that carry a message, so they can be written as well. */
export type SoundNote = "signal" | "steel" | "thud" | "empty";
let told: (note: SoundNote) => void = () => {};
export function onSoundNote(hear: (note: SoundNote) => void): void {
  told = hear;
}

export function playShot(shot: ShotSound): void {
  if (shot.impact === "steel") window.setTimeout(() => told("steel"), (shot.timeOfFlightS + shot.distanceM / shot.speedOfSoundMps) * 1000);
  const a = audio();
  if (!a) return;
  unlockAudio();
  a.mix.shot(shot, a.ac.currentTime);
}

/** The bullet has just been seen to land. Its sound still has to come back. */
export function playImpact(kind: ImpactKind, distanceM: number, speedOfSoundMps: number, plateM?: number): void {
  const back = distanceM / speedOfSoundMps;
  if (kind === "steel") window.setTimeout(() => told("steel"), back * 1000);
  const a = audio();
  a?.mix.impact(a.ac.currentTime + back, kind, distanceM, plateM);
}

/** The same shot with bare ears, passive muffs and electronic muffs, one after the other. */
export function compareEars(): void {
  const a = audio();
  if (!a) return;
  const own = scene;
  void a.ready.then(() => (["off", "passive", "electronic"] as const).forEach((earPro, i) => {
    window.setTimeout(() => {
      a.mix.setScene({ ...own, earPro });
      a.mix.shot({ suppressed: false, distanceM: 100, timeOfFlightS: 0.12, speedOfSoundMps: 343, muzzleVelocityMps: 940, impact: "none" }, a.ac.currentTime + 0.15);
    }, i * 2600);
  }));
  void a.ready.then(() => window.setTimeout(() => a.mix.setScene(scene), 3 * 2600));
}

function tick(freq: number, seconds: number, peak: number, pan: number, after = 0): void {
  const a = audio();
  a?.mix.tick(freq, seconds, peak, pan, a.ac.currentTime + after);
}

/** A bullet into a body: the dull slap that comes back a moment later. */
export function playThud(distanceM: number): void {
  told("thud");
  audio()?.mix.thud(distanceM);
}

function hand(name: ClipName, gain: number, pan: number, after = 0, rate = 1): void {
  const a = audio();
  a?.mix.play(name, "tools", { when: a.ac.currentTime + after, gain, pan, rate });
}

/** Clothes and sling as the shooter gets down, kneels or stands up. The rifle comes off the wood, or back onto it. */
export function playMove(from: string, to: string): void {
  if (from === to) return;
  if (from === "bench" || to === "bench") hand("setDown", 0.14, 0.1, to === "bench" ? 0.75 : 0);
  for (let i = 0; i < 3; i++) hand(CLOTH[(i + from.length) % 4], 0.16 - i * 0.03, i % 2 ? 0.2 : -0.2, 0.05 + i * 0.27);
}

/** A button on a page. Quieter than anything on the range. */
export function playPress(): void {
  const a = audio();
  a?.mix.play("uiClick", "ui", { when: a.ac.currentTime, gain: 0.1, flat: true });
}

/** A lesson or a stage is through. */
export function playDone(): void {
  const a = audio();
  a?.mix.play("uiDone", "ui", { when: a.ac.currentTime, gain: 0.16, flat: true });
}

/** Turret detents: one sound per click, at the pace of a turning hand. A long turn is cut to what the ear can follow. */
export function playClick(clicks = 1): void {
  for (let i = 0; i < Math.min(24, Math.max(1, Math.round(clicks))); i++) hand("detent", 0.22, 0.3, i * 0.045, 0.98 + (i % 3) * 0.02);
  if (navigator.vibrate) navigator.vibrate(8);
}

/** The shot timer. */
export function playSignal(): void {
  told("signal");
  const a = audio();
  a?.mix.beep(a.ac.currentTime);
}

/** Hammer on an empty chamber. */
export function playDryFire(): void {
  told("empty");
  tick(1250, 0.045, 0.5, 0.05);
}

export function playMagRing(): void {
  tick(700, 0.05, 0.12, -0.2);
}

export function playMagRelease(): void {
  const a = audio();
  a?.mix.play("magOut", "tools", { when: a.ac.currentTime, gain: 0.16, pan: -0.3 });
}

export function playMagInsert(): void {
  const a = audio();
  if (!a) return;
  a.mix.play("magIn", "tools", { when: a.ac.currentTime, gain: 0.2, pan: -0.25 });
  a.mix.play("charge", "tools", { when: a.ac.currentTime + 0.75, gain: 0.2, pan: 0.1 });
}

/** One tick on the left, on the right or in the middle, to check headphones. */
export function playSide(pan: -1 | 0 | 1): void {
  for (let i = 0; i < 3; i++) tick(1500, 0.05, 0.6, pan, i * 0.22);
}

/** One bare shot, then one through the can, as the mix is set now. */
export function playSample(): void {
  const a = audio();
  if (!a) return;
  void a.ready.then(() => {
    for (const suppressed of [false, true])
      a.mix.shot({ suppressed, distanceM: 100, timeOfFlightS: 0.12, speedOfSoundMps: 343, muzzleVelocityMps: 940, impact: "paper" }, a.ac.currentTime + (suppressed ? 2.6 : 0.2));
  });
}
