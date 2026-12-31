import type { Atmosphere } from "../ballistics/atmosphere";
import type { RangeMap } from "../data/maps";

export type TimeOfDay = "morning" | "midday" | "evening" | "night";
export type InstrumentTier = "cheap" | "good";

/** What the player set by hand. Anything missing comes from the range and the time of day. */
export interface AirChoice {
  temperatureC?: number;
  altitudeM?: number;
}

/** Pressure at a height in the standard atmosphere, hPa. */
export function stationPressureHpa(altitudeM: number): number {
  return 1013.25 * (1 - 2.25577e-5 * altitudeM) ** 5.25588;
}

export function atmosphereFor(map: Pick<RangeMap, "altitudeM" | "temperatureC" | "humidity">, time: TimeOfDay, choice: AirChoice = {}): Atmosphere {
  const altitudeM = choice.altitudeM ?? map.altitudeM;
  const hour = time === "morning" || time === "night" ? 0 : time === "midday" ? 1 : 2;
  return { temperatureC: choice.temperatureC ?? map.temperatureC[hour] + (time === "night" ? 1 : 0), pressureHpa: stationPressureHpa(altitudeM), humidity: map.humidity, altitudeM };
}

export function mirageMoa(time: TimeOfDay): number {
  return time === "midday" ? 0.18 : time === "evening" ? 0.06 : time === "night" ? 0 : 0.03;
}

/** Stable instrument error. Cheap tools wander more than good ones. */
export function instrumentError(trueValue: number, tier: InstrumentTier, kind: "range" | "wind"): number {
  const band = tier === "cheap" ? (kind === "range" ? 0.04 : 0.8) : kind === "range" ? 0.008 : 0.2;
  const wobble = Math.sin(trueValue * 1.7 + (kind === "range" ? 0.4 : 1.1));
  return trueValue + wobble * band * (kind === "range" ? Math.max(trueValue, 25) : 1) * (kind === "range" ? 1 : 1);
}

export function rangeReading(trueM: number, tier: InstrumentTier): { shownM: number; bandM: number } {
  const bandM = tier === "cheap" ? Math.max(4, trueM * 0.035) : Math.max(1, trueM * 0.008);
  const shownM = Math.round(instrumentError(trueM, tier, "range"));
  return { shownM, bandM };
}

export function windReading(trueMps: number, tier: InstrumentTier): { shownMps: number; bandMps: number } {
  const bandMps = tier === "cheap" ? 0.8 : 0.2;
  const shown = instrumentError(trueMps, tier, "wind");
  return { shownMps: Math.max(0, Math.round(shown * 10) / 10), bandMps };
}
