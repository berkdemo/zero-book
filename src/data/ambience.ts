/**
 * What the air of each range sounds like through the day, as plain data: how loud the birds are, how high they sing,
 * how the wind runs and whether insects are awake. The recordings are the same everywhere; the mix is the place.
 */
import type { MapId } from "./maps";

export type Hour = "morning" | "midday" | "evening" | "night";

export interface Ambience {
  /** Loudness of the birds, 1 is the meadow in the morning. 0: silent. */
  birds: number;
  /** Speed of the bird recording. Lower sounds like larger, farther birds. */
  birdRate: number;
  /** Loudness and brightness of the wind, against the usual. */
  wind: number;
  windHz: number;
  /** Crickets, 0 to 1. */
  insects: number;
}

/** [birds, bird rate, wind, its top frequency, insects] for morning, midday, evening, night. */
type Row = [number, number, number, number, number];
const TABLE: Partial<Record<MapId, [Row, Row, Row, Row]>> = {
  club: [[1, 1, 0.8, 1900, 0], [0.6, 0.97, 1, 2200, 0], [0.35, 0.9, 0.7, 1500, 0.35], [0, 1, 0.6, 1200, 0.5]],
  texas: [[0.8, 0.94, 0.9, 2300, 0], [0.25, 0.86, 1.15, 2600, 0.15], [0.4, 0.88, 0.8, 1900, 0.7], [0, 1, 0.7, 1500, 0.9]],
  valley: [[1.1, 1.02, 0.8, 1800, 0], [0.6, 0.96, 1, 2200, 0.1], [0.45, 0.9, 0.7, 1500, 0.4], [0, 1, 0.6, 1200, 0.5]],
  wyoming: [[0.55, 0.92, 1.1, 2600, 0], [0.2, 0.84, 1.35, 3000, 0.05], [0.25, 0.86, 1.05, 2300, 0.2], [0, 1, 0.9, 1800, 0.2]],
  appalachia: [[1.1, 1.05, 0.7, 1600, 0], [0.7, 1, 0.85, 1900, 0], [0.5, 0.92, 0.6, 1300, 0.15], [0, 1, 0.55, 1100, 0.15]],
  arizona: [[0.5, 0.9, 0.85, 2500, 0], [0.08, 0.82, 1.1, 3000, 0.45], [0.25, 0.85, 0.8, 2000, 0.8], [0, 1, 0.7, 1500, 0.9]],
  carpathia: [[1.2, 1.04, 0.85, 1700, 0], [0.75, 1, 1, 2000, 0], [0.5, 0.93, 0.75, 1400, 0.1], [0, 1, 0.7, 1200, 0.15]],
  anatolia: [[0.6, 0.93, 1, 2600, 0], [0.15, 0.85, 1.25, 3000, 0.4], [0.3, 0.87, 0.95, 2200, 0.65], [0, 1, 0.8, 1700, 0.7]],
  coast: [[0.5, 0.8, 1.35, 1300, 0], [0.35, 0.76, 1.5, 1500, 0], [0.25, 0.74, 1.3, 1100, 0.15], [0, 1, 1.2, 900, 0.25]],
  field: [[0.9, 0.97, 0.9, 2200, 0], [0.4, 0.9, 1.1, 2500, 0.15], [0.4, 0.88, 0.8, 1800, 0.55], [0, 1, 0.7, 1400, 0.7]],
  snow: [[0.25, 0.95, 0.9, 1400, 0], [0.15, 0.9, 1.05, 1700, 0], [0.06, 0.88, 0.8, 1200, 0], [0, 1, 0.8, 1000, 0]],
};
const HOURS: Hour[] = ["morning", "midday", "evening", "night"];
const PLAIN: Row = [0.6, 1, 1, 2200, 0];

export function ambienceOf(map: MapId, hour: Hour, weather: "clear" | "overcast" | "fog" | "rain" | "snow", temperatureC: number): Ambience {
  const [birds, birdRate, wind, windHz, insects] = TABLE[map]?.[HOURS.indexOf(hour)] ?? PLAIN;
  // Birds keep quiet in the rain and in falling snow. Mist muffles everything.
  const voice = weather === "rain" || weather === "snow" ? 0 : weather === "fog" ? 0.6 : 1;
  // Insects sing in warm, dry air only.
  const warm = weather === "rain" || weather === "snow" ? 0 : Math.min(1, Math.max(0, (temperatureC - 9) / 8));
  return { birds: birds * voice, birdRate, wind, windHz: weather === "fog" ? windHz * 0.8 : windHz, insects: insects * warm };
}
