/**
 * What things on the range are made of, as plain numbers for any engine: base colour in sRGB, roughness and metalness
 * 0 to 1. The shared parts below take their look from here, so steel is the same steel on a rack and on a rifle.
 * These are set by eye against photos, not measured.
 */
export interface Surface {
  color: string;
  roughness: number;
  metalness: number;
  /** 0 to 1: how far handling has rubbed it. Bare metal shows on the edges, hands leave it shiny. */
  wear: number;
  /** Photo texture under it; the base colour then tints the photo. Name without the ending, and repeats per metre. */
  photo?: string;
  perM?: number;
}

export const SURFACES = {
  /** Hard anodised aluminium: receivers, rings, scope tube. Even and slightly silky. */
  anodized: { color: "#1b1d1f", roughness: 0.44, metalness: 0.62, wear: 0.7 },
  /** Manganese phosphate on a steel barrel: dull, a little grey, drinks light. */
  phosphate: { color: "#232425", roughness: 0.72, metalness: 0.55, wear: 0.35 },
  /** Glass-filled nylon: grip, stock, handguard, magazine. */
  polymer: { color: "#1d1e1f", roughness: 0.78, metalness: 0.04, wear: 0.15 },
  /** Bare or blued steel on small controls: trigger, selector, bolt. */
  steel: { color: "#3b3d3f", roughness: 0.34, metalness: 0.9, wear: 0.9 },
  rubber: { color: "#101010", roughness: 0.95, metalness: 0, wear: 0 },
  /** Woven cloth of shooting bags, mats and cases. */
  fabric: { color: "#cbb892", roughness: 0.92, metalness: 0, wear: 0, photo: "hessian_230", perM: 11 },
  wood: { color: "#ffffff", roughness: 0.85, metalness: 0, wear: 0, photo: "wood_planks", perM: 1 },
} satisfies Record<string, Surface>;

export type SurfaceId = keyof typeof SURFACES;
