/**
 * Wind over the lane. One base wind, felt a little differently near the bench, half way and at the target,
 * and moving slowly with time. The same seed and time always give the same wind.
 */
import { windComponents, type WindState } from "./wind";

export type WindZones = [near: WindState, mid: WindState, far: WindState];

const wave = (seed: number, t: number) =>
  (Math.sin(t * 0.21 + seed * 12.9898) + 0.6 * Math.sin(t * 0.47 + seed * 78.233) + 0.4 * Math.sin(t * 0.09 + seed * 37.719)) / 2;

/** Metres between the middles of two zones. Real lanes differ; the eye only needs to see that a gust takes some seconds to pass. */
const ZONE_M = 33;

/** Seconds after the bench at which a gust reaches a zone. A headwind comes to the target first, so the number is negative. */
export function gustDelayS(base: WindState, zone: number): number {
  const { headMps } = windComponents(base);
  return Math.max(-20, Math.min(20, (-zone * ZONE_M * Math.sign(headMps)) / Math.max(1.5, Math.abs(headMps)))) * Math.min(1, Math.abs(headMps) / 0.5);
}

/** @param gust 0 to 1. At 0 the wind is the same everywhere and never changes. */
export function windZones(base: WindState, gust: number, seed: number, timeS: number): WindZones {
  return [0, 1, 2].map((zone) => {
    const own = seed + zone * 3.7;
    // The same gust walks down the lane; a smaller part of the change belongs to the place alone.
    const gusting = 0.7 * wave(seed + 1.7, timeS - gustDelayS(base, zone)) + 0.3 * wave(own, timeS);
    // Grass and berms hold the wind back at the bench. Out in the open it runs a little stronger.
    const reach = 1 + gust * (zone - 0.6) * 0.18;
    const speedMps = Math.max(0, base.speedMps * reach * (1 + gust * 0.45 * gusting));
    const clock = (((base.clock + gust * 1.1 * wave(own + 9.1, timeS * 0.7)) % 12) + 12) % 12;
    return { speedMps, clock };
  }) as WindZones;
}

function blend(a: WindState, b: WindState, u: number): { x: number; y: number; z: number } {
  const p = windComponents(a);
  const q = windComponents(b);
  return { x: -(p.headMps + (q.headMps - p.headMps) * u), y: 0, z: p.crossMps + (q.crossMps - p.crossMps) * u };
}

/** Wind for the solver at any point of the flight. Each zone is a third of the lane and fades into the next. */
export function windAlong(zones: WindZones, rangeM: number): (xM: number) => { x: number; y: number; z: number } {
  return (xM) => {
    const at = Math.min(2, Math.max(0, (xM / rangeM) * 3 - 0.5));
    const i = Math.min(1, Math.floor(at));
    return blend(zones[i], zones[i + 1], at - i);
  };
}

/** Sideways push averaged over the three zones. Right is positive. */
export function meanCross(zones: WindZones): number {
  return zones.reduce((sum, z) => sum + windComponents(z).crossMps, 0) / 3;
}

/** One plain sentence for the wind card. */
export function windSentence(zones: WindZones, lang: "tr" | "en"): string {
  const tr = lang === "tr";
  const speed = zones.reduce((sum, z) => sum + z.speedMps, 0) / 3;
  const cross = meanCross(zones);
  if (speed < 0.4) return tr ? "Rüzgâr yok sayılır" : "Almost no wind";
  if (Math.abs(cross) < speed * 0.3) {
    const head = zones.reduce((sum, z) => sum + windComponents(z).headMps, 0) > 0;
    return tr ? `${head ? "Karşıdan" : "Arkadan"} esiyor, yana az iter` : `${head ? "Headwind" : "Tailwind"}, little push sideways`;
  }
  const size = Math.abs(cross) < 2 ? 0 : Math.abs(cross) < 4.5 ? 1 : 2;
  const way = cross > 0 ? (tr ? "sağa" : "right") : tr ? "sola" : "left";
  return tr
    ? `${["Hafif yandan itme", "Belirgin yandan itme", "Sert yandan itme"][size]}, ${way}`
    : `${["Light push", "Clear push", "Hard push"][size]} to the ${way}`;
}
