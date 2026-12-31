/** Digital night vision and thermal devices, with their published figures. Null means no figure was found. */
export interface NightDevice {
  id: string;
  name: string;
  kind: "digital" | "thermal";
  sensor: [number, number];
  /** Pixel pitch and focal length: together they give the size of one pixel at a distance. */
  pitchUm: number | null;
  focalMm: number;
  /** Magnification with every sensor pixel in use, and with full digital zoom. */
  mag: [number, number];
  /** Range at which a standing person is noticed, metres, as published. */
  detectM: number | null;
  hz: number | null;
  unverified?: ("detectM" | "hz" | "pitchUm")[];
}

export const NIGHT_DEVICES: NightDevice[] = [
  { id: "digex-c50", name: "Pulsar Digex C50", kind: "digital", sensor: [1928, 1088], pitchUm: null, focalMm: 50, mag: [3.5, 14], detectM: 550, hz: null },
  { id: "thermion-xp50", name: "Pulsar Thermion 2 LRF XP50 Pro", kind: "thermal", sensor: [640, 480], pitchUm: 17, focalMm: 50, mag: [2, 16], detectM: 1800, hz: 50, unverified: ["detectM"] },
  { id: "thor4-640", name: "ATN ThOR 4 640 1.5-15x", kind: "thermal", sensor: [640, 480], pitchUm: null, focalMm: 25, mag: [1.5, 15], detectM: 1050, hz: 60, unverified: ["detectM", "hz"] },
  { id: "tube-th50", name: "InfiRay Tube TH50 V2", kind: "thermal", sensor: [640, 512], pitchUm: 12, focalMm: 50, mag: [3.5, 14], detectM: 2600, hz: null, unverified: ["detectM", "pitchUm"] },
  { id: "stellar-sq50", name: "Hikmicro Stellar SQ50 2.0", kind: "thermal", sensor: [640, 512], pitchUm: 12, focalMm: 50, mag: [3.3, 26.4], detectM: 2600, hz: 50 },
];

/** Streamlight ProTac Rail Mount HL-X on high. */
export const WEAPON_LIGHT = { id: "protac-hlx", name: "Streamlight ProTac Rail Mount HL-X", lumens: 1000, candela: 50000 };

export const nightDevice = (id: string): NightDevice | null => NIGHT_DEVICES.find((d) => d.id === id) ?? null;
