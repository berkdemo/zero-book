import { impactFromZero, type ZeroedShot } from "../ballistics/solver";
import { clickSizeM } from "../ballistics/units";
import type { RifleProfile } from "../data/schema";
import { loadFromProfile } from "../game/rifle";

export interface DopeRow {
  rangeM: number;
  dropM: number;
  elevClicks: number;
  wind10Clicks: number;
}

/** Corrections from the saved zero, for a card taped to the cap or the wrist. */
export function buildDopeCard(profile: RifleProfile, zeroM: number, ranges = [50, 100, 200, 300], windMps = 4.5, air: Pick<ZeroedShot, "atmosphere" | "zeroAtmosphere"> = {}): DopeRow[] {
  const load = loadFromProfile(profile);
  const sight = profile.sightHeightIn * 0.0254;
  return ranges.map((rangeM) => {
    const hit = impactFromZero({ load, sightHeightM: sight, zeroRangeM: zeroM, ...air }, rangeM);
    const wind = impactFromZero(
      { load, sightHeightM: sight, zeroRangeM: zeroM, ...air, windMps: { x: 0, y: 0, z: -windMps } },
      rangeM,
    );
    const size = clickSizeM(profile.unit, profile.clickValue, rangeM);
    return {
      rangeM,
      dropM: hit.yM,
      elevClicks: size > 0 ? Math.round(-hit.yM / size) : 0,
      wind10Clicks: size > 0 ? Math.round(-wind.zM / size) : 0,
    };
  });
}
