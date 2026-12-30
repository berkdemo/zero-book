/**
 * Range audio, synthesised in the browser. No downloaded samples.
 * Timing uses the shot's time of flight and the local speed of sound.
 */

export type EarPro = "off" | "passive" | "electronic";
export type ImpactKind = "paper" | "steel" | "dirt" | "none";

export interface AudioScene {
  indoor: boolean;
  tunnel: boolean;
  earPro: EarPro;
  windMps: number;
}

export interface ShotSound {
  suppressed: boolean;
  distanceM: number;
  timeOfFlightS: number;
  speedOfSoundMps: number;
  muzzleVelocityMps: number;
  impact: ImpactKind;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let earFilter: BiquadFilterNode | null = null;
let wet: GainNode | null = null;
let dry: GainNode | null = null;
let convolver: ConvolverNode | null = null;
let ambienceOn = false;
let scene: AudioScene = { indoor: true, tunnel: false, earPro: "off", windMps: 1.5 };
let birdTimer = 0;
let distantTimer = 0;

export function impactDelayS(timeOfFlightS: number, distanceM: number, speedOfSoundMps: number): number {
  return Math.max(0, timeOfFlightS + distanceM / Math.max(speedOfSoundMps, 280));
}

function audio(): AudioContext | null {
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor();
    buildGraph(ctx);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function buildGraph(ac: AudioContext): void {
  master = ac.createGain();
  master.gain.value = 0.9;
  earFilter = ac.createBiquadFilter();
  earFilter.type = "lowpass";
  earFilter.frequency.value = 18000;
  dry = ac.createGain();
  wet = ac.createGain();
  convolver = ac.createConvolver();
  dry.gain.value = 1;
  wet.gain.value = 0.18;
  earFilter.connect(dry);
  earFilter.connect(convolver);
  convolver.connect(wet);
  dry.connect(master);
  wet.connect(master);
  master.connect(ac.destination);
  applyScene(ac);
}

function impulse(ac: AudioContext, seconds: number, decay: number): AudioBuffer {
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(2, length, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
    }
  }
  return buffer;
}

function applyScene(ac: AudioContext): void {
  if (!earFilter || !wet || !convolver || !master) return;
  if (scene.earPro === "off") {
    earFilter.frequency.value = 18000;
    master.gain.value = 0.9;
  } else if (scene.earPro === "passive") {
    earFilter.frequency.value = 900;
    master.gain.value = 0.38;
  } else {
    earFilter.frequency.value = 1400;
    master.gain.value = 0.48;
  }
  const tail = scene.tunnel ? 1.6 : scene.indoor ? 0.55 : 0.28;
  convolver.buffer = impulse(ac, tail, scene.tunnel ? 1.4 : 2.6);
  wet.gain.value = scene.tunnel ? 0.55 : scene.indoor ? 0.28 : 0.12;
}

export function setAudioScene(next: AudioScene): void {
  scene = next;
  const ac = audio();
  if (ac) applyScene(ac);
}

export function unlockAudio(): void {
  const ac = audio();
  if (!ac || ambienceOn) return;
  ambienceOn = true;
  startAmbience(ac);
}

function out(): AudioNode | null {
  return earFilter;
}

function noiseBuffer(ac: AudioContext, seconds: number, colour: "white" | "brown"): AudioBuffer {
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (colour === "brown") {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else data[i] = white;
  }
  return buffer;
}

function playNoise(
  ac: AudioContext,
  when: number,
  seconds: number,
  peak: number,
  filterType: BiquadFilterType,
  freq: number,
  pan: number,
  q = 0.8,
): void {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, seconds, "white");
  const filter = ac.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ac.createGain();
  const panner = ac.createStereoPanner();
  panner.pan.value = Math.max(-1, Math.min(1, pan));
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(panner);
  const dest = out();
  if (dest) panner.connect(dest);
  src.start(when);
  src.stop(when + seconds + 0.02);
}

function playTone(
  ac: AudioContext,
  when: number,
  freq: number,
  seconds: number,
  peak: number,
  pan: number,
  type: OscillatorType = "sine",
): void {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const panner = ac.createStereoPanner();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.62), when + seconds);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
  panner.pan.value = pan;
  osc.connect(gain);
  gain.connect(panner);
  const dest = out();
  if (dest) panner.connect(dest);
  osc.start(when);
  osc.stop(when + seconds + 0.02);
}

function distanceGain(distanceM: number): number {
  return Math.max(0.08, 1 / (1 + distanceM / 80));
}

export function playShot(shot: ShotSound): void {
  const ac = audio();
  if (!ac) return;
  unlockAudio();
  const t = ac.currentTime;
  const blast = shot.suppressed ? 0.22 : 0.55;
  const crack = shot.muzzleVelocityMps > shot.speedOfSoundMps ? (shot.suppressed ? 0.34 : 0.28) : 0.04;
  playNoise(ac, t, shot.suppressed ? 0.09 : 0.16, blast, "lowpass", shot.suppressed ? 900 : 1800, 0, 0.7);
  playNoise(ac, t, 0.045, crack, "highpass", 2400, 0.05, 0.6);
  playTone(ac, t, shot.suppressed ? 140 : 90, shot.suppressed ? 0.08 : 0.14, shot.suppressed ? 0.12 : 0.22, 0, "sine");
  if (shot.muzzleVelocityMps > shot.speedOfSoundMps) {
    const snapAt = t + Math.min(0.08, shot.distanceM / Math.max(shot.speedOfSoundMps, 280) * 0.15);
    playNoise(ac, snapAt, 0.03, 0.16 * distanceGain(shot.distanceM), "bandpass", 3200, 0.2, 2.2);
  }
  playBolt(ac, t + 0.055);
  playBrass(ac, t + 0.12);
  if (shot.impact !== "none") {
    const delay = impactDelayS(shot.timeOfFlightS, shot.distanceM, shot.speedOfSoundMps);
    playImpact(ac, t + delay, shot.impact, shot.distanceM);
  }
}

function playBolt(ac: AudioContext, when: number): void {
  playNoise(ac, when, 0.035, 0.08, "bandpass", 1800, 0.15, 1.4);
  playNoise(ac, when + 0.07, 0.04, 0.1, "bandpass", 900, 0.1, 1.1);
  playTone(ac, when + 0.07, 220, 0.05, 0.04, 0.1, "triangle");
}

function playBrass(ac: AudioContext, when: number): void {
  for (let i = 0; i < 3; i++) {
    const at = when + i * 0.045 + Math.random() * 0.02;
    playTone(ac, at, 2400 + Math.random() * 1800, 0.08, 0.035, 0.55, "sine");
    playNoise(ac, at, 0.03, 0.02, "highpass", 4000, 0.5, 0.7);
  }
}

function playImpact(ac: AudioContext, when: number, kind: ImpactKind, distanceM: number): void {
  const g = distanceGain(distanceM);
  if (kind === "steel") {
    playTone(ac, when, 1680, 0.55, 0.2 * g, 0, "sine");
    playTone(ac, when, 2460, 0.32, 0.08 * g, 0.05, "triangle");
    return;
  }
  if (kind === "paper") {
    playNoise(ac, when, 0.07, 0.14 * g, "bandpass", 1500, 0, 1.1);
    return;
  }
  playNoise(ac, when, 0.12, 0.1 * g, "lowpass", 500, 0, 0.7);
}

export function playClick(): void {
  const ac = audio();
  if (!ac) return;
  unlockAudio();
  const t = ac.currentTime;
  playNoise(ac, t, 0.018, 0.07, "bandpass", 2100, 0.35, 3);
  playTone(ac, t, 980, 0.025, 0.03, 0.35, "square");
  if (navigator.vibrate) navigator.vibrate(8);
}

export function playMagRing(): void {
  const ac = audio();
  if (!ac) return;
  playNoise(ac, ac.currentTime, 0.05, 0.025, "bandpass", 700, -0.2, 0.8);
}

export function playMagInsert(): void {
  const ac = audio();
  if (!ac) return;
  unlockAudio();
  const t = ac.currentTime;
  playNoise(ac, t, 0.06, 0.08, "bandpass", 600, -0.3, 1);
  playTone(ac, t + 0.05, 180, 0.04, 0.05, -0.3, "triangle");
}

export function playMagRelease(): void {
  const ac = audio();
  if (!ac) return;
  playNoise(ac, ac.currentTime, 0.05, 0.06, "highpass", 1200, -0.35, 0.8);
}

export function playPaperHit(): void {
  const ac = audio();
  if (!ac) return;
  playImpact(ac, ac.currentTime, "paper", 25);
}

export function playSteelHit(distanceM: number, timeOfFlightS = 0, speedOfSoundMps = 343): void {
  const ac = audio();
  if (!ac) return;
  playImpact(ac, ac.currentTime + impactDelayS(timeOfFlightS, distanceM, speedOfSoundMps), "steel", distanceM);
}

export function playMissDust(): void {
  const ac = audio();
  if (!ac) return;
  playImpact(ac, ac.currentTime + 0.05, "dirt", 50);
}

function startAmbience(ac: AudioContext): void {
  const wind = ac.createBufferSource();
  wind.buffer = noiseBuffer(ac, 2.5, "brown");
  wind.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = scene.indoor ? 420 : 700;
  const gain = ac.createGain();
  gain.gain.value = scene.tunnel ? 0.015 : 0.03 + Math.min(0.04, scene.windMps * 0.008);
  wind.connect(filter);
  filter.connect(gain);
  const dest = out();
  if (dest) gain.connect(dest);
  wind.start();
  scheduleLife(ac);
}

function scheduleLife(ac: AudioContext): void {
  window.clearTimeout(birdTimer);
  window.clearTimeout(distantTimer);
  birdTimer = window.setTimeout(() => {
    bird(ac);
    scheduleLife(ac);
  }, 2800 + Math.random() * 4200);
  distantTimer = window.setTimeout(() => {
    distantShot(ac);
  }, 7000 + Math.random() * 9000);
}

function bird(ac: AudioContext): void {
  if (scene.tunnel) return;
  const t = ac.currentTime;
  const base = 1800 + Math.random() * 1400;
  playTone(ac, t, base, 0.09, 0.02, -0.6 + Math.random() * 1.2, "sine");
  playTone(ac, t + 0.12, base * 1.15, 0.07, 0.015, -0.4, "sine");
}

function distantShot(ac: AudioContext): void {
  const t = ac.currentTime;
  const pan = -0.7 + Math.random() * 1.4;
  playNoise(ac, t, 0.18, scene.tunnel ? 0.04 : 0.05, "lowpass", scene.tunnel ? 400 : 700, pan, 0.6);
}
