/** Checks on the catalogue itself. Used by the tests and the gear report. */
import { AMMO_CATALOG } from "./defaults";
import { GEAR, GEAR_SOURCES } from "./gear";

/** Two rows with the same maker and name. */
export function duplicates(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const shelves = { rifle: GEAR.rifles, scope: GEAR.scopes, can: GEAR.suppressors, laser: GEAR.lasers, mount: GEAR.mounts, support: GEAR.supports, ammo: AMMO_CATALOG.map((a) => ({ ...a, brand: "" })) };
  for (const [shelf, rows] of Object.entries(shelves))
    for (const r of rows) {
      const key = `${shelf} ${r.brand} ${r.name}`.toLowerCase().replace(/[^a-z0-9.]+/g, " ").trim();
      if (seen.has(key)) out.push(r.id);
      seen.add(key);
    }
  return out;
}

/** Parts whose source was last opened more than a year ago. */
export const stale = (now: Date, days = 366): string[] =>
  Object.entries(GEAR_SOURCES).filter(([, s]) => now.getTime() - Date.parse(`${s.checked}T00:00:00Z`) > days * 864e5).map(([id]) => id);
