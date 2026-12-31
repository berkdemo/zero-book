import { setDecimalMark } from "../ballistics/units";
import { loc } from "./locale";
import type { Language } from "../data/schema";
import { en, type CopyKey } from "./en";
import { tr } from "./tr";

let lang: Language = "tr";

export function setLanguage(next: Language): void {
  setDecimalMark(next === "tr" ? "," : ".");
  lang = next;
}

export function getLanguage(): Language {
  return lang;
}

export function t(key: CopyKey): string {
  return lang === "tr" ? tr[key] : loc(en[key]);
}

export type { CopyKey };
