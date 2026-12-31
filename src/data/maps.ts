/**
 * Range maps. The renderer reads this table; a new range is a new row
 * plus a builder branch, not a rewrite of the bench.
 */

import { VALLEY_TARGETS } from "./valley";

export type MapId =
  | "club"
  | "texas"
  | "valley"
  | "wyoming"
  | "appalachia"
  | "arizona"
  | "snow"
  | "tunnel"
  | "owner";

export type MapStatus = "open" | "planned";

export interface RangeMap {
  id: MapId;
  status: MapStatus;
  name: { tr: string; en: string };
  place: { tr: string; en: string };
  blurb: { tr: string; en: string };
  /** Distances this range actually offers, metres. */
  distancesM: number[];
  sky: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  sun: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  exposure: number;
  ground: "club-grass" | "dry-grass";
  coveredLine: boolean;
  defaultWindMps: number;
  defaultWindClock: number;
  /** 0–1. How much the wind differs between bench, half way and target, and over time. The wind card shows it. */
  gust: number;
  heatHaze: number;
  altitudeM: number;
  /** Morning, midday, evening. */
  temperatureC: [number, number, number];
  humidity: number;
  latitudeDeg: number;
  /** Direction of fire, clockwise from north. */
  headingDeg: number;
}

export const RANGE_MAPS: RangeMap[] = [
  {
    id: "club",
    status: "open",
    name: { tr: "Kulüp poligonu", en: "Club range" },
    place: { tr: "Kapalı atış hattı · 25–300 m", en: "Covered firing line · 25–300 m" },
    blurb: {
      tr: "Ahşap tezgâhlar, numaralı hatlar, kâğıt ve çelik. Varsayılan poligon.",
      en: "Wooden benches, numbered lanes, paper and steel. The default range.",
    },
    distancesM: [25, 50, 100, 200, 300],
    sky: "#b7c6c8",
    fog: "#afbfca",
    fogNear: 140,
    fogFar: 720,
    sun: "#fff1d2",
    sunIntensity: 1.72,
    sunPosition: [-42, 38, 24],
    hemiSky: "#f4f0e4",
    hemiGround: "#6d5a3c",
    exposure: 1.05,
    ground: "club-grass",
    coveredLine: true,
    defaultWindMps: 1.5,
    defaultWindClock: 3,
    gust: 0.25,
    heatHaze: 0,
    altitudeM: 160,
    temperatureC: [9, 22, 16],
    humidity: 0.55,
    latitudeDeg: 50,
    headingDeg: 40,
  },
  {
    id: "texas",
    status: "open",
    name: { tr: "Teksas çiftlik hattı", en: "Texas ranch range" },
    place: { tr: "Açık hat · 50–2000 m · sıcak, kuru, rüzgârlı", en: "Open line · 50–2000 m · hot, dry, gusty" },
    blurb: {
      tr: "Toz, soluk ot, sert öğle ışığı. Rüzgâr kulüpten daha canlı.",
      en: "Dust, pale grass, hard noon light. The wind is livelier than the club.",
    },
    distancesM: [50, 100, 200, 300, 400, 600, 800, 1000, 1200, 1500, 1800, 2000],
    sky: "#8eb4d4",
    fog: "#a8bccd",
    fogNear: 90,
    fogFar: 820,
    sun: "#fff4dc",
    sunIntensity: 1.92,
    sunPosition: [-52, 38, 22],
    hemiSky: "#dceaf4",
    hemiGround: "#4d5a32",
    exposure: 1.0,
    ground: "dry-grass",
    coveredLine: false,
    defaultWindMps: 5,
    defaultWindClock: 3,
    gust: 0.7,
    heatHaze: 0.55,
    altitudeM: 620,
    temperatureC: [14, 31, 25],
    humidity: 0.35,
    latitudeDeg: 31,
    headingDeg: 310,
  },
  {
    id: "valley",
    status: "open",
    name: { tr: "Açık vadi", en: "Open valley" },
    place: { tr: "4 × 4 km açık arazi · 130–3000 m · dört atış yeri", en: "4 × 4 km of open land · 130–3000 m · four firing positions" },
    blurb: {
      tr: "Sırt, orman, nehir, çiftlik ve harabe. Atış yerini sen seçersin, hedefleri arazide sen bulursun.",
      en: "Ridges, woods, a river, a farm and ruins. You pick the firing position and find the targets on the land.",
    },
    distancesM: [...new Set(VALLEY_TARGETS.map((t) => Math.round(t.rangeM)))].sort((a, b) => a - b),
    sky: "#a9c0d2",
    fog: "#a8bccd",
    fogNear: 500,
    fogFar: 5200,
    sun: "#fff1d2",
    sunIntensity: 1.78,
    sunPosition: [-46, 38, 30],
    hemiSky: "#e4edf0",
    hemiGround: "#5a5a38",
    exposure: 1.0,
    ground: "club-grass",
    coveredLine: false,
    defaultWindMps: 3,
    defaultWindClock: 9,
    gust: 0.55,
    heatHaze: 0.3,
    altitudeM: 480,
    temperatureC: [8, 21, 15],
    humidity: 0.55,
    latitudeDeg: 41,
    headingDeg: 0,
  },
  {
    id: "wyoming",
    status: "planned",
    name: { tr: "Wyoming yüksek ova", en: "Wyoming high plains" },
    place: { tr: "Uzun mesafe · sert yan rüzgâr", en: "Long range · strong crosswind" },
    blurb: { tr: "Sonra.", en: "Later." },
    distancesM: [100, 200, 300, 500],
    sky: "#c5d0c4",
    fog: "#c5d0c4",
    fogNear: 80,
    fogFar: 500,
    sun: "#fff1d2",
    sunIntensity: 1.4,
    sunPosition: [-40, 55, 20],
    hemiSky: "#f2efe4",
    hemiGround: "#6a5a3a",
    exposure: 1,
    ground: "dry-grass",
    coveredLine: false,
    defaultWindMps: 7,
    defaultWindClock: 3,
    gust: 0.5,
    heatHaze: 0.1,
    altitudeM: 1850,
    temperatureC: [4, 19, 11],
    humidity: 0.3,
    latitudeDeg: 42,
    headingDeg: 275,
  },
  {
    id: "appalachia",
    status: "planned",
    name: { tr: "Apalaş vadisi", en: "Appalachian hardwood valley" },
    place: { tr: "Dönen rüzgâr · gölge", en: "Swirling wind · shade" },
    blurb: { tr: "Sonra.", en: "Later." },
    distancesM: [50, 100, 200],
    sky: "#c5d0c4",
    fog: "#c5d0c4",
    fogNear: 40,
    fogFar: 260,
    sun: "#fff1d2",
    sunIntensity: 1.1,
    sunPosition: [-30, 40, 10],
    hemiSky: "#e7efe4",
    hemiGround: "#3d4f38",
    exposure: 1,
    ground: "club-grass",
    coveredLine: false,
    defaultWindMps: 3,
    defaultWindClock: 4,
    gust: 0.8,
    heatHaze: 0,
    altitudeM: 520,
    temperatureC: [8, 21, 15],
    humidity: 0.7,
    latitudeDeg: 37,
    headingDeg: 120,
  },
  {
    id: "arizona",
    status: "planned",
    name: { tr: "Arizona çölü", en: "Arizona desert" },
    place: { tr: "Isı pususu · sert ışık", en: "Heat haze · bright light" },
    blurb: { tr: "Sonra.", en: "Later." },
    distancesM: [100, 200, 300],
    sky: "#e7d3a4",
    fog: "#e7d3a4",
    fogNear: 30,
    fogFar: 300,
    sun: "#ffe7b0",
    sunIntensity: 2,
    sunPosition: [-10, 80, 8],
    hemiSky: "#f6e7c4",
    hemiGround: "#a56a32",
    exposure: 1.15,
    ground: "dry-grass",
    coveredLine: false,
    defaultWindMps: 3,
    defaultWindClock: 2,
    gust: 0.4,
    heatHaze: 0.8,
    altitudeM: 780,
    temperatureC: [22, 39, 33],
    humidity: 0.12,
    latitudeDeg: 33,
    headingDeg: 200,
  },
  {
    id: "snow",
    status: "planned",
    name: { tr: "Karlı dağ hattı", en: "Snowy mountain range" },
    place: { tr: "Soğuk · ince hava · az ışık", en: "Cold · thin air · low light" },
    blurb: { tr: "Sonra.", en: "Later." },
    distancesM: [50, 100, 200, 300],
    sky: "#d5dde4",
    fog: "#d5dde4",
    fogNear: 30,
    fogFar: 280,
    sun: "#e7eef4",
    sunIntensity: 0.8,
    sunPosition: [-20, 28, 16],
    hemiSky: "#eef3f6",
    hemiGround: "#8a9094",
    exposure: 0.95,
    ground: "club-grass",
    coveredLine: true,
    defaultWindMps: 4,
    defaultWindClock: 9,
    gust: 0.45,
    heatHaze: 0,
    altitudeM: 1650,
    temperatureC: [-14, -5, -9],
    humidity: 0.6,
    latitudeDeg: 48,
    headingDeg: 15,
  },
  {
    id: "tunnel",
    status: "planned",
    name: { tr: "Kapalı 100 m tünel", en: "Indoor 100 m tunnel" },
    place: { tr: "İsteğe bağlı kapalı hat", en: "Optional indoor line" },
    blurb: { tr: "Sonra.", en: "Later." },
    distancesM: [25, 50, 100],
    sky: "#2a2a28",
    fog: "#2a2a28",
    fogNear: 20,
    fogFar: 140,
    sun: "#f2efe4",
    sunIntensity: 0.4,
    sunPosition: [0, 8, 4],
    hemiSky: "#d9d3c4",
    hemiGround: "#3a3834",
    exposure: 1,
    ground: "club-grass",
    coveredLine: true,
    defaultWindMps: 0,
    defaultWindClock: 3,
    gust: 0,
    heatHaze: 0,
    altitudeM: 100,
    temperatureC: [18, 18, 18],
    humidity: 0.4,
    latitudeDeg: 50,
    headingDeg: 90,
  },
  {
    id: "owner",
    status: "planned",
    name: { tr: "Kendi poligonun", en: "Your own range" },
    place: { tr: "Fotoğraf gelince", en: "When photos arrive" },
    blurb: {
      tr: "Gerçek poligonunun fotoğrafları gelince bu satır açılır. Şimdilik yer tutucu.",
      en: "This row opens when photos of the real range arrive. Placeholder for now.",
    },
    distancesM: [50, 100, 200],
    sky: "#c5d0c4",
    fog: "#c5d0c4",
    fogNear: 40,
    fogFar: 260,
    sun: "#fff1d2",
    sunIntensity: 1.2,
    sunPosition: [-30, 50, 16],
    hemiSky: "#f2efe4",
    hemiGround: "#6a5a3a",
    exposure: 1,
    ground: "club-grass",
    coveredLine: false,
    defaultWindMps: 2,
    defaultWindClock: 3,
    gust: 0.3,
    heatHaze: 0,
    altitudeM: 160,
    temperatureC: [9, 22, 16],
    humidity: 0.55,
    latitudeDeg: 50,
    headingDeg: 0,
  },
];

export function mapById(id: string | undefined): RangeMap {
  return RANGE_MAPS.find((m) => m.id === id && m.status === "open") ?? RANGE_MAPS[0];
}

export function openMaps(): RangeMap[] {
  return RANGE_MAPS.filter((m) => m.status === "open");
}
