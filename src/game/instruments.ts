import type { Atmosphere } from "../ballistics/atmosphere";

export type TimeOfDay = "morning" | "midday" | "evening";
export type InstrumentTier = "cheap" | "good";

export function atmosphereFor(time: TimeOfDay): Atmosphere {
  const temperatureC = time === "morning" ? 8 : time === "evening" ? 18 : 31;
  return { temperatureC, pressureHpa: 1013.25, humidity: 0.35, altitudeM: 0 };
}

export function mirageMoa(time: TimeOfDay): number {
  return time === "midday" ? 0.18 : time === "evening" ? 0.06 : 0.03;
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
