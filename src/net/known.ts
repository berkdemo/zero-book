import { RANGE_MAPS } from "../data/maps";
import { isPack } from "../data/packs";
import { TARGETS } from "../data/targets";

export const MAPS_KNOWN: readonly string[] = RANGE_MAPS.filter((m) => m.status === "open" && !isPack(m.id)).map((m) => m.id);
export const TARGET_IDS: readonly string[] = TARGETS.map((t) => t.id);
