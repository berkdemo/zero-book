/** What a build starts with. The owner's own build is Turkish and metric, with the owner's rifle on the bench.
 *  VITE_PUBLIC=1: for everybody, so the first visit ends with a choice of rifle. VITE_MARKET=us: English, yards and inches. */
import type { Language, SavedState } from "./schema";

export interface Market { public: boolean; language: Language; units: SavedState["units"] }

export function marketOf(env: { VITE_PUBLIC?: unknown; VITE_MARKET?: unknown }): Market {
  const us = env.VITE_MARKET === "us";
  return { public: Boolean(env.VITE_PUBLIC) || us, language: us ? "en" : "tr", units: us ? "us" : "metric" };
}

export const MARKET = marketOf(import.meta.env as Record<string, unknown>);
