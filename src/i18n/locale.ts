/**
 * Languages beyond Turkish and English. The game writes English, and each piece of text is looked up here by its English words.
 * What a file does not hold yet stays English. `npx vitest run locale` checks the files.
 */
import { MARKET } from "../data/market";
import de from "./locales/de.json";
import es from "./locales/es.json";
import pl from "./locales/pl.json";
import uk from "./locales/uk.json";

export type Locale = "uk" | "pl" | "de" | "es";
export const LOCALES: Record<Locale, { name: string; words: Record<string, string> }> = {
  uk: { name: "Українська", words: uk },
  pl: { name: "Polski", words: pl },
  de: { name: "Deutsch", words: de },
  es: { name: "Español", words: es },
};

/** Only a finished language may be chosen. None of the four is: a page half in English helps nobody. An old save keeps its choice. */
export const offered = (chosen: Locale | null): [Locale, (typeof LOCALES)[Locale]][] => (Object.entries(LOCALES) as [Locale, (typeof LOCALES)[Locale]][]).filter(([id]) => FINISHED.has(id) || id === chosen);
const FINISHED = new Set<Locale>();

let words: Record<string, string> | null = null;

export function setLocale(id: string | null): void {
  words = id && id in LOCALES ? LOCALES[id as Locale].words : null;
}

/** Text a third longer than the real one, to see which boxes burst. Opened with `?pseudo` in the address. */
let pseudo = false;
export function setPseudo(on: boolean): void {
  pseudo = on;
}
const longer = (s: string) => (/\p{L}{2}/u.test(s) ? s + "~".repeat(Math.ceil(s.length * 0.35)).replace(/.{8}/g, "~~~~~~~ ") : s);

/** The lines are written with British spelling. The US build shows American. */
const AMERICAN: [RegExp, string][] = [[/\b([Cc])entre/g, "$1enter"], [/\b([Mm])etre/g, "$1eter"], [/\b([Cc])alibre/g, "$1aliber"], [/\b([Cc])olour/g, "$1olor"], [/\b([Gg])rey/g, "$1ray"], [/\b([Ll])icence/g, "$1icense"], [/\b([Nn])eighbour/g, "$1eighbor"]];
export const american = (s: string): string => AMERICAN.reduce((t, [a, b]) => t.replace(a, b), s);
const spell = MARKET.units === "us" ? american : (s: string) => s;

/** "1 shots" is written nowhere: whatever number a line was given, one is one. Turkish keeps the singular after every number. */
export const singular = (s: string): string => s.replace(/(?<![\d.,:/−-])1 (shot|round|click|group|day|player|hit|lesson|point|hour|minute|distance)s\b/g, "1 $1");

export function loc(english: string): string {
  const said = words?.[english] ?? spell(singular(english));
  return pseudo ? longer(said) : said;
}
