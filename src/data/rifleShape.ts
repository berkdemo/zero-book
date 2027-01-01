/**
 * A rifle as a few plain solids, to compare two of them at one scale. Barrel and overall length are the maker's figures.
 * Everything between is drawn by the kind of rifle it is and measured from nothing. Metres; muzzle at x 0, butt toward +x,
 * y up from the bore.
 */
import type { SurfaceId } from "./surfaces";

export interface ShapeInput {
  barrelIn: number;
  oalIn?: number;
  action?: string;
  stock?: string;
}

export interface Solid {
  part: "barrel" | "receiver" | "handguard" | "stock" | "grip" | "magazine" | "rail";
  surface: SurfaceId;
  /** From muzzle to butt, and low to high. */
  x: [number, number];
  y: [number, number];
  wide: number;
  /** Round along x instead of a box. */
  round?: boolean;
}

export interface RifleShape {
  solids: Solid[];
  barrelM: number;
  /** Null when no maker's figure is known. The stock is then drawn at a usual length. */
  lengthM: number | null;
  drawnM: number;
}

const INCH = 0.0254;

export function rifleShape(r: ShapeInput): RifleShape {
  const barrelM = r.barrelIn * INCH;
  const lengthM = r.oalIn ? r.oalIn * INCH : null;
  const stock = r.stock ?? "";
  const bullpup = stock === "bullpup";
  const semi = r.action === "semi";
  const drawnM = lengthM ?? barrelM + (bullpup ? 0.28 : semi ? 0.5 : 0.52);
  const shoulder: SurfaceId = stock === "wood" || stock === "laminate" ? "wood" : "polymer";
  const breech = barrelM;
  const solids: Solid[] = [{ part: "barrel", surface: "phosphate", x: [0, breech], y: [-0.009, 0.009], wide: 0.018, round: true }];
  if (bullpup) {
    // The action sits behind the grip, inside the stock.
    const grip = Math.max(0.3, drawnM - 0.43);
    solids.push(
      { part: "receiver", surface: "polymer", x: [grip - 0.2, drawnM], y: [-0.075, 0.03], wide: 0.048 },
      { part: "grip", surface: "polymer", x: [grip, grip + 0.045], y: [-0.17, -0.07], wide: 0.034 },
      { part: "magazine", surface: "anodized", x: [grip + 0.16, grip + 0.225], y: [-0.19, -0.07], wide: 0.026 },
    );
  } else {
    const back = breech + (semi ? 0.19 : 0.21);
    const line = semi ? 0.012 : -0.01;
    solids.push(
      { part: "receiver", surface: "anodized", x: [breech - 0.01, back], y: semi ? [-0.055, 0.03] : [-0.018, 0.02], wide: semi ? 0.032 : 0.034 },
      { part: "handguard", surface: semi ? "anodized" : shoulder, x: [breech - (semi ? Math.min(0.33, barrelM - 0.06) : Math.min(0.3, barrelM * 0.5)), semi ? breech : back], y: semi ? [-0.026, 0.026] : [-0.052, -0.012], wide: 0.046 },
      { part: "stock", surface: shoulder, x: [back, drawnM - 0.02], y: semi ? [-0.03, line] : [-0.062, line], wide: 0.038 },
      { part: "stock", surface: "rubber", x: [drawnM - 0.02, drawnM], y: [-0.115, line], wide: 0.036 },
      { part: "stock", surface: shoulder, x: [drawnM - 0.16, drawnM - 0.02], y: [-0.105, line - 0.005], wide: 0.034 },
    );
    if (semi || stock.includes("chassis")) solids.push({ part: "grip", surface: "polymer", x: [back - 0.045, back - 0.005], y: [-0.155, -0.05], wide: 0.03 });
    solids.push({ part: "magazine", surface: "anodized", x: [breech + 0.03, breech + 0.095], y: semi ? [-0.2, -0.05] : [-0.085, -0.04], wide: 0.025 });
  }
  if (!stock.match(/wood|laminate/)) {
    const receiver = solids.find((s) => s.part === "receiver")!;
    solids.push({ part: "rail", surface: "anodized", x: receiver.x, y: [receiver.y[1], receiver.y[1] + 0.008], wide: 0.021 });
  }
  return { solids, barrelM, lengthM, drawnM };
}
