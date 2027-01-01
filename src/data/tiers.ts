/**
 * What is free, what would be paid, and what it would cost. The one place for all of it; game and server both read this file.
 * The prices are a guess that waits for the owner. Nothing is locked while SELLING is false.
 */
export const SELLING = false;

export type Feature = "first-kit" | "academy" | "two-ranges" | "practice" | "online" | "all-gear" | "all-maps" | "hunting" | "stages" | "looks";
type Words = { tr: string; en: string };

export const FEATURES: Record<Feature, { name: Words; tier: "free" | "pro" | "pack" }> = {
  academy: { name: { tr: "Akademinin tamamı", en: "The whole Academy" }, tier: "free" },
  "first-kit": { name: { tr: "Varsayılan tüfek, dürbün ve fişek", en: "The default rifle, scope and load" }, tier: "free" },
  "two-ranges": { name: { tr: "Kulüp poligonu ve geniş ova", en: "The club range and the open plain" }, tier: "free" },
  practice: { name: { tr: "Serbest atış, defter, kart ve çalışma ölçümleri", en: "Free shooting, logbook, card and practice figures" }, tier: "free" },
  online: { name: { tr: "Çevrimiçi maçlar ve günün sıralaması", en: "Online matches and the day's table" }, tier: "free" },
  "all-gear": { name: { tr: "Bütün tüfek, dürbün ve fişekler", en: "Every rifle, scope and load" }, tier: "pro" },
  "all-maps": { name: { tr: "Bütün haritalar", en: "Every map" }, tier: "pro" },
  hunting: { name: { tr: "Av", en: "Hunting" }, tier: "pro" },
  stages: { name: { tr: "Etaplar", en: "Stages" }, tier: "pro" },
  looks: { name: { tr: "Kundak renklerinin hepsi, başarı beklemeden", en: "Every stock colour without waiting for achievements" }, tier: "pack" },
};

export interface Item { id: string; name: Words; gives: "pro" | "looks"; cents: number; months: number | null }
/** Prices in euro cents, tax inside. `months` null: paid once, kept for good. */
export const ITEMS: Item[] = [
  { id: "pro-month", name: { tr: "Pro, aylık", en: "Pro, monthly" }, gives: "pro", cents: 599, months: 1 },
  { id: "pro-year", name: { tr: "Pro, yıllık", en: "Pro, yearly" }, gives: "pro", cents: 4900, months: 12 },
  { id: "pro-once", name: { tr: "Pro, bir kez öde", en: "Pro, pay once" }, gives: "pro", cents: 8900, months: null },
  { id: "pack-looks", name: { tr: "Kundak renkleri", en: "Stock colours" }, gives: "looks", cents: 299, months: null },
];
export const itemById = (id: unknown): Item | null => ITEMS.find((i) => i.id === id) ?? null;

/** Club licence: how many teachers and students one licence seats. A year, and a price to talk about. */
export const CLUB = { teachers: 2, students: 30, days: 365, cents: 39000 };

/** A failed renewal keeps the doors open this long. */
export const GRACE_DAYS = 14;
/** Refunds without a question. */
export const REFUND_DAYS = 14;
/** How long the signed note works with no connection. */
export const OFFLINE_DAYS = 14;
/** No trial is offered now. With a number here, a new account has Pro for that many days and then goes on free with everything it did. */
export const TRIAL_DAYS = 0;

/** Standard VAT where it is known, in percent. Elsewhere the receipt says that the tax is not worked out. To be checked by an accountant. */
export const TAX: Record<string, number> = { UA: 20, TR: 20, DE: 19, FR: 20, PL: 23, IT: 22, ES: 21, RO: 21, CZ: 21 };
/** The tax that sits inside a price. */
export const taxIn = (cents: number, country: string | null): number | null => (country && TAX[country] ? Math.round(cents - cents / (1 + TAX[country] / 100)) : null);

export interface Rights { pro: boolean; looks: boolean }
export const mayUse = (f: Feature, r: Rights): boolean => !SELLING || FEATURES[f].tier === "free" || (FEATURES[f].tier === "pro" ? r.pro : r.looks);
