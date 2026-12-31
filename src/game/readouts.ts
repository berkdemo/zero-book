/** How air and speed are written. Everything is kept in °C, m/s and hPa; only the words on screen change. */
import { num } from "./hitReport";

export interface Readouts {
  temp: "C" | "F";
  wind: "mps" | "kmh" | "mph";
  pressure: "hPa" | "mmHg" | "inHg";
  bullet: "mps" | "fps";
}

export const PRESETS: Record<"metric" | "us", Readouts> = {
  metric: { temp: "C", wind: "mps", pressure: "hPa", bullet: "mps" },
  us: { temp: "F", wind: "mph", pressure: "inHg", bullet: "fps" },
};

const WIND = { mps: [1, "m/s"], kmh: [3.6, "km/h"], mph: [2.236936, "mph"] } as const;
const PRESSURE = { hPa: [1, "hPa", 0], mmHg: [0.750062, "mmHg", 0], inHg: [0.02953, "inHg", 2] } as const;
type Lang = "tr" | "en";

let now: Readouts = PRESETS.metric;
export function setReadouts(r: Readouts): void {
  now = r;
}

/** Keeps what is known and fills the rest from the preset, so an old or spoiled save still reads right. */
export function readoutsFrom(raw: unknown, units: "metric" | "us"): Readouts {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Readouts>;
  const base = PRESETS[units];
  return {
    temp: r.temp === "C" || r.temp === "F" ? r.temp : base.temp,
    wind: typeof r.wind === "string" && Object.hasOwn(WIND, r.wind) ? r.wind : base.wind,
    pressure: typeof r.pressure === "string" && Object.hasOwn(PRESSURE, r.pressure) ? r.pressure : base.pressure,
    bullet: r.bullet === "mps" || r.bullet === "fps" ? r.bullet : base.bullet,
  };
}

export const tempText = (c: number): string => `${Math.round(now.temp === "F" ? c * 1.8 + 32 : c)} °${now.temp}`;
export const windUnit = (): string => WIND[now.wind][1];
/** Tenths are only worth showing in the large unit. */
export const windNumber = (mps: number, lang: Lang): string => num(mps * WIND[now.wind][0], now.wind === "mps" ? 1 : 0, lang);
export const windText = (mps: number, lang: Lang): string => `${windNumber(mps, lang)} ${windUnit()}`;
export const pressureText = (hPa: number, lang: Lang): string => {
  const [k, unit, digits] = PRESSURE[now.pressure];
  return `${num(hPa * k, digits, lang)} ${unit}`;
};
export const bulletText = (mps: number): string => (now.bullet === "fps" ? `${Math.round(mps * 3.28084)} fps` : `${Math.round(mps)} m/s`);
