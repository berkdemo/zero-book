/** Names without brands, for a public build before the licences are settled. Figures stay as published. */
interface Row { brand?: string; name: string; source?: string }

/** Two parts with one description are told apart by a letter. */
export function plainRows<T extends Row>(rows: T[], describe: (row: T) => string): void {
  const names = rows.map(describe);
  const seen = new Map<string, number>();
  rows.forEach((row, i) => {
    const n = seen.get(names[i]) ?? 0;
    seen.set(names[i], n + 1);
    const twins = names.filter((x) => x === names[i]).length > 1;
    if ("brand" in row) row.brand = "";
    row.name = twins ? `${names[i]} ${n < 26 ? String.fromCharCode(65 + n) : n + 1}` : names[i];
    if ("source" in row) row.source = "";
  });
}

type Any = Record<string, never> & Row;
/** `gear` holds the catalogue lists, `ammo` the loads. Both are changed in place. */
export function plainNames(gear: object, ammo: object[], levels: object[]): void {
  const g = gear as Record<string, Any[]>;
  const inch = (r: Any, k: string) => `${Number(r[k])} in`;
  plainRows(g.rifles, (r) => `${r.caliber} ${r.action ?? "semi"} ${inch(r, "barrelIn")}`);
  plainRows(g.scopes, (r) => {
    const lens = r.name.match(/x(\d{2})\b/)?.[1];
    return `${r.magMin}-${r.magMax}${lens ? `x${lens}` : "x"} ${r.focalPlane} ${r.unit}`;
  });
  plainRows(g.suppressors, (r) => `${Math.round(Number(r.lengthCm ?? Number(r.lengthIn) * 2.54))} cm`);
  plainRows(g.lasers, () => "Laser");
  plainRows(g.supports, (r) => `${r.kind} ${r.minHeightIn}-${r.maxHeightIn} in`);
  plainRows(g.adapters, (r) => `${r.attach} adapter`);
  plainRows(g.muzzles, (r) => `Muzzle brake ${(r.threads as unknown as string[])[0]}`);
  plainRows(g.threads, () => "Thread adapter");
  plainRows(g.stocks, (r) => `${r.kind} ${r.cheekIn} in`);
  plainRows(g.slings, (r) => `${r.attach} sling`);
  plainRows(g.instruments, (r) => `${r.kind} instrument`);
  plainRows(ammo as Any[], (r) => `${r.caliber} ${r.bulletWeightGr} gr`);
  plainRows(levels as Any[], (r) => `Level, ${r.tube} tube`);
}

/** Brand words in the lessons and hints, and what stands in for them. Longest first. Used by the build, see vite.config.ts. */
export const PLAIN_WORDS: [string, string][] = [
  ["AFTactical S44", "22 cm"], ["SIG Whiskey3", "2-7x32"], ["SIG Sauer", ""], ["Whiskey3", "2-7x32"], ["Springfield Armory", ""], ["Springfield Saint", "AR-15"], ["Magpul MAG933", "bipod"], ["Magpul", ""], ["STS", "55 gr"], ["S44", "22 cm"],
];
export const plainText = (code: string): string => PLAIN_WORDS.reduce((s, [brand, plain]) => s.replace(new RegExp(`(?<![\\w-])${brand}(?![\\w-])`, "g"), plain), code);
