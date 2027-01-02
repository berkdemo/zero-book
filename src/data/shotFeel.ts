/**
 * Every number behind how a shot feels, in one place. The F4 panel changes them while the game runs.
 * None of them reaches the solver: they decide how a result is shown, never what it is.
 */

export const SHOT_FEEL = {
  /** Seconds the slowed flight takes at least, and the recoil that runs before it starts. */
  minVisualFlight: 0.9,
  presenterDelay: 0.15,
  /** Top of the slowed jump for the default kit on the bench. Spring and damping are critical together. */
  recoilPeakMoa: 15,
  recoilStiffness: 196,
  eyeShadowMax: 0.2,
  eyeShadowS: 0.28,
  /** Free practice up to here counts as zeroing and plays slowed. */
  trainingUpToM: 300,

  /** Share of the glass's diameter, and share of the halo. */
  haloRatio: 0.042,
  coreRatio: 0.36,
  /** Length of the tail as a share of the flight. */
  tail: 0.13,
  pathLingerS: 4,
  /** The words beside the mark of a hit stay this long. The ring stays until the next shot. */
  hitWordsS: 6,

  paperRippleS: 0.2,
  highlightS: 1.5,

  cardDelayS: 0.25,
  cardAutoCloseS: 6,
  shotsBeforeCorrection: 3,
  zeroToleranceMoa: 1,
  /** A group this tight is worth moving. */
  tightGroupMoa: 2.5,

  replayS: 2.5,

  /** Shooter and target stand still at a hit, in pictures at 60 a second: paper, a plate, a centre hit or an animal. */
  stopLight: 2,
  stopNormal: 4,
  stopHeavy: 6,
  /** The struck thing trembles by this many pixels meanwhile. */
  tremblePx: 2,
  /** What a knock and a blast add to the shake, how fast it dies down, and its largest turn in degrees. */
  knockTrauma: 0.3,
  blastTrauma: 0.8,
  traumaPerS: 1,
  shakeDeg: 1.6,
  /** Lens of a moving camera: standing still, at full speed, and how long it takes to get there. */
  lensStillDeg: 50,
  lensFastDeg: 75,
  lensS: 0.4,
};

export type ShotFeel = typeof SHOT_FEEL;

/** Ends and step of each slider in the panel. */
export const FEEL_RANGE: Record<keyof ShotFeel, [low: number, high: number, step: number]> = {
  minVisualFlight: [0.2, 3, 0.05],
  presenterDelay: [0, 0.5, 0.01],
  recoilPeakMoa: [0, 60, 1],
  recoilStiffness: [40, 500, 5],
  eyeShadowMax: [0, 0.4, 0.01],
  eyeShadowS: [0, 0.6, 0.02],
  trainingUpToM: [0, 1000, 50],
  haloRatio: [0.01, 0.1, 0.002],
  coreRatio: [0.1, 0.8, 0.02],
  tail: [0, 0.6, 0.01],
  pathLingerS: [0, 8, 0.1],
  hitWordsS: [1, 20, 0.5],
  paperRippleS: [0, 1, 0.02],
  highlightS: [0, 6, 0.1],
  cardDelayS: [0, 1, 0.05],
  cardAutoCloseS: [2, 20, 1],
  shotsBeforeCorrection: [1, 5, 1],
  zeroToleranceMoa: [0.25, 3, 0.25],
  tightGroupMoa: [1, 6, 0.25],
  replayS: [1, 10, 0.5],
  stopLight: [0, 10, 1],
  stopNormal: [0, 10, 1],
  stopHeavy: [0, 12, 1],
  tremblePx: [0, 6, 0.5],
  knockTrauma: [0, 1, 0.05],
  blastTrauma: [0, 1, 0.05],
  traumaPerS: [0.5, 4, 0.1],
  shakeDeg: [0, 5, 0.1],
  lensStillDeg: [35, 60, 1],
  lensFastDeg: [50, 90, 1],
  lensS: [0.1, 1.5, 0.05],
};

/** Halo and core of the bullet, linear light. */
export const TRACER_INK = {
  red: { halo: [0.95, 0.012, 0.004], core: [6, 5.2, 4.6] },
  green: { halo: [0.01, 0.55, 0.03], core: [4.6, 6, 4.6] },
  yellow: { halo: [0.95, 0.5, 0], core: [6, 6, 4.4] },
} as const satisfies Record<string, { halo: [number, number, number]; core: [number, number, number] }>;
export type TracerInk = keyof typeof TRACER_INK;

/** Takes over saved values that still fit. */
export function applyFeel(saved: unknown): void {
  if (!saved || typeof saved !== "object") return;
  for (const key of Object.keys(FEEL_RANGE) as (keyof ShotFeel)[]) {
    const v = (saved as Record<string, unknown>)[key];
    const [low, high] = FEEL_RANGE[key];
    if (typeof v === "number" && v >= low && v <= high) SHOT_FEEL[key] = v;
  }
}
