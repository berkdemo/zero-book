/** Five rounds in the magazine. Ammunition as such does not run out. */
export const MAGAZINE = 5;
export const RELOAD_S = 1.8;

export interface Magazine {
  rounds: number;
  /** Clock time in ms when the fresh magazine is in, or null. */
  readyAt: number | null;
}

export function freshMagazine(): Magazine {
  return { rounds: MAGAZINE, readyAt: null };
}

export function canFire(m: Magazine): boolean {
  return m.rounds > 0 && m.readyAt === null;
}

/** False when there is nothing to do: full, or already reloading. */
export function startReload(m: Magazine, now: number, seconds = RELOAD_S): boolean {
  if (m.readyAt !== null || m.rounds === MAGAZINE) return false;
  m.readyAt = now + seconds * 1000;
  tickMagazine(m, now);
  return true;
}

export function tickMagazine(m: Magazine, now: number): void {
  if (m.readyAt === null || now < m.readyAt) return;
  m.rounds = MAGAZINE;
  m.readyAt = null;
}
