import { ICAO_SEA_LEVEL, type Atmosphere } from "../ballistics/atmosphere";

/**
 * Atmosphere for the solver. Phase 2 can replace `manualAtmosphere`
 * with a live reading for the shooter’s location. The solver does not change.
 */
export interface WeatherProvider {
  id: string;
  read(): Promise<Atmosphere>;
}

export const manualAtmosphere: WeatherProvider = {
  id: "manual-icao",
  async read() {
    return ICAO_SEA_LEVEL;
  },
};
