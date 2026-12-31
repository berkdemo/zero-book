/** What the animal notices, and what a hit does to it. */
import type { Zone } from "./anatomy";

export type Stance = "stand" | "kneel" | "prone";
export type Give = "scent" | "sight" | "sound";

export interface Noticed {
  scent: number;
  sight: number;
  sound: number;
}

/** Positions on the ground, metres. The wind vector points where the air goes. */
export function notices(
  me: { x: number; z: number; speed: number; stance: Stance; cover: number },
  it: { x: number; z: number; heading: number; grazing: boolean },
  wind: { x: number; z: number },
  dark = 0,
): Noticed {
  const dx = it.x - me.x;
  const dz = it.z - me.z;
  const d = Math.max(1, Math.hypot(dx, dz));
  const blow = Math.hypot(wind.x, wind.z);
  // Scent goes with the wind in a cone. In still air it creeps out a little on all sides.
  const along = blow > 0.3 ? (dx * wind.x + dz * wind.z) / (d * blow) : 0;
  const scent = (along > 0.8 ? ((along - 0.8) / 0.2) * 0.5 * Math.exp(-d / 260) : 0) + (d < 35 ? 0.25 * (1 - d / 35) : 0);
  // It sees movement almost all the way round, with a blind strip behind.
  const facing = (-dx * Math.sin(it.heading) - dz * Math.cos(it.heading)) / d;
  const shape = { stand: 1, kneel: 0.5, prone: 0.18 }[me.stance];
  const range = 320 * shape * (1 - 0.8 * dark) * (0.35 + Math.min(1, me.speed / 2) * 0.65);
  const sight = facing > -0.75 && d < range ? (1 - d / range) * 0.55 * (1 - me.cover) * (it.grazing ? 0.45 : 1) : 0;
  const loud = me.speed < 0.1 ? 0 : me.speed < 0.8 ? 12 : me.speed < 2 ? 45 : 150;
  const sound = d < loud ? (1 - d / loud) * 0.9 : 0;
  return { scent, sight, sound };
}

export const strongest = (n: Noticed): Give => (n.scent >= n.sight && n.scent >= n.sound ? "scent" : n.sight >= n.sound ? "sight" : "sound");

export interface Wound {
  /** How far it runs if left alone, metres, and seconds until it is dead. */
  runM: number;
  deadS: number;
  blood: "bright" | "dark" | "gut" | "thin";
  /** Metres between drops on the trail. */
  gapM: number;
  clean: boolean;
}

export const WOUNDS: Record<Zone, Wound> = {
  brain: { runM: 0, deadS: 0, blood: "bright", gapM: 1, clean: true },
  spine: { runM: 0, deadS: 4, blood: "bright", gapM: 1, clean: true },
  neck: { runM: 0, deadS: 5, blood: "bright", gapM: 0.6, clean: true },
  heart: { runM: 60, deadS: 7, blood: "bright", gapM: 0.8, clean: true },
  lungs: { runM: 90, deadS: 12, blood: "bright", gapM: 1.1, clean: true },
  shoulder: { runM: 180, deadS: 90, blood: "bright", gapM: 2.6, clean: false },
  liver: { runM: 170, deadS: 1500, blood: "dark", gapM: 2.8, clean: false },
  gut: { runM: 260, deadS: 14000, blood: "gut", gapM: 6, clean: false },
  leg: { runM: 380, deadS: 40000, blood: "thin", gapM: 4.5, clean: false },
  muscle: { runM: 320, deadS: 30000, blood: "thin", gapM: 5, clean: false },
};

export const BLOOD: Record<Wound["blood"], string> = { bright: "#5e100d", dark: "#30090a", gut: "#3a2c12", thin: "#4f100d" };
