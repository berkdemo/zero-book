/**
 * Languages beyond Turkish and English. The game writes English, and each piece of text is looked up here by its English words.
 * What a file does not hold yet stays English. `npx vitest run locale` checks the files.
 */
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

let words: Record<string, string> | null = null;

export function setLocale(id: string | null): void {
  words = id && id in LOCALES ? LOCALES[id as Locale].words : null;
}

export function loc(english: string): string {
  return words?.[english] ?? english;
}
