/** What a player may need changed to be able to play: size, contrast, colour, motion, keys that stay down. Pure; the page applies it. */

export type Vision = "off" | "deutan" | "protan" | "tritan";

export interface Access {
  /** Interface size, 0.9 to 1.5. */
  scale: number;
  contrast: boolean;
  vision: Vision;
  /** Less movement: as the computer says, always or never. */
  calm: "system" | "on" | "off";
  /** How far the picture jumps with the shot, 0 to 1. */
  kick: number;
  /** Strength of the flash at a muzzle, 0 to 1. */
  flash: number;
  /** Shake of the picture after a blast, 0 to 1. */
  shake: number;
  /** Shooter and target stand still for a moment at a hit. */
  hitStop: boolean;
  mirage: boolean;
  /** Unsharp surroundings. */
  depth: boolean;
  /** Light spilling over from bright places. */
  glow: boolean;
  /** Results told to a screen reader. */
  speak: boolean;
  captionSize: "small" | "normal" | "large";
  /** One press holds, the next lets go. */
  breathToggle: boolean;
  fineToggle: boolean;
  /** One short press fires a steady shot. */
  easyTrigger: boolean;
  /** Stages without their clock. */
  untimed: boolean;
}

export const FRESH_ACCESS: Access = {
  scale: 1, contrast: false, vision: "off", calm: "system", kick: 1, flash: 1, shake: 1, hitStop: true, mirage: true, depth: true, glow: true,
  speak: false, captionSize: "normal", breathToggle: false, fineToggle: false, easyTrigger: false, untimed: false,
};

/** A save may hold anything. `colorblind` is the single switch of earlier versions. */
export function readAccess(saved: unknown, colorblind = false): Access {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...FRESH_ACCESS, ...(colorblind ? { vision: "deutan" } : {}) };
  const between = (key: "scale" | "kick" | "flash" | "shake", lo: number, hi: number) => {
    const v = s[key];
    if (typeof v === "number" && Number.isFinite(v)) out[key] = Math.min(hi, Math.max(lo, v));
  };
  between("scale", 0.9, 1.5);
  between("kick", 0, 1);
  between("flash", 0, 1);
  between("shake", 0, 1);
  const oneOf = (key: "vision" | "calm" | "captionSize", all: string[]) => {
    if (all.includes(s[key] as string)) out[key] = s[key];
  };
  oneOf("vision", ["off", "deutan", "protan", "tritan"]);
  oneOf("calm", ["system", "on", "off"]);
  oneOf("captionSize", ["small", "normal", "large"]);
  for (const key of Object.keys(FRESH_ACCESS) as (keyof Access)[]) if (typeof FRESH_ACCESS[key] === "boolean" && typeof s[key] === "boolean") out[key] = s[key];
  return out as unknown as Access;
}

export const calmNow = (a: Access, system: boolean): boolean => (a.calm === "system" ? system : a.calm === "on");

/** Help that changes what a result is worth. Written beside it. */
export function helpUsed(a: Access): ("trigger" | "clock")[] {
  return [...(a.easyTrigger ? ["trigger" as const] : []), ...(a.untimed ? ["clock" as const] : [])];
}

/** Hit, miss and the quieter third mark. Each pair stays apart for the eyes it is made for; a sign or a word always stands beside it. */
export const PALETTES: Record<Vision, { hit: string; miss: string; old: string }> = {
  off: { hit: "#2f6b45", miss: "#b4332a", old: "#a67c3d" },
  deutan: { hit: "#0b5fa5", miss: "#b34700", old: "#7a7a7a" },
  protan: { hit: "#0b4f95", miss: "#9c5a00", old: "#7a7a7a" },
  tritan: { hit: "#006d66", miss: "#b01030", old: "#7a7a7a" },
};

/** One colour for a group wherever it is drawn: the group of now, the one before it and the best one. */
export function groupInks(v: Vision): { now: string; before: string; best: string } {
  return { now: v === "off" ? "#1c1914" : PALETTES[v].hit, before: "#8a8174", best: PALETTES[v].old };
}

/** No more than three flashes in any second, whoever fires. */
export class FlashGate {
  private last = -Infinity;
  open(nowS: number): boolean {
    // The clock can start again with a new range.
    if (nowS >= this.last && nowS - this.last < 0.34) return false;
    this.last = nowS;
    return true;
  }
}
