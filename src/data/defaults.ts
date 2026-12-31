import type { AmmoSpec, RifleProfile, RifleSpec, ScopeSpec } from "./schema";

const SRC = { source: "Owner rifle and typical 16 in factory velocities", date: "2026-12-30" };

/** Catalogue stubs so later brand databases slot in without a rewrite. */
export const AMMO_CATALOG: AmmoSpec[] = [
  {
    id: "sts-223-55",
    name: "STS .223 Rem FMJ-BT 55 gr",
    caliber: ".223 Rem / 5.56",
    bulletWeightGr: 55,
    diameterIn: 0.224,
    muzzleVelocityMps: 940,
    bc: 0.243,
    dragModel: "G1",
    source: { source: "Owner STS box label: .223 Rem, FMJ-BT, 55 gr (3.56 g), BC 0.243 G1. Maker table: 16 in / 40.5 cm barrel, 20 °C, 1013 hPa, 50% RH, 100 m zero, 7.0 cm sight height, muzzle velocity 940 m/s.", date: "2026-12-30" },
  },
  {
    id: "federal-ae223",
    name: "Federal American Eagle .223 55 gr FMJ",
    caliber: ".223 Rem / 5.56",
    bulletWeightGr: 55,
    diameterIn: 0.224,
    muzzleVelocityMps: 987.6,
    bc: 0.269,
    dragModel: "G1",
    source: { source: "federalpremium.com AE223: 55 gr FMJ, 3240 fps, BC .269. Federal does not name the test barrel on that page, so a 16 in Saint will usually read slower on a chronograph.", date: "2026-12-30" },
  },
  {
    id: "223-62-fmj",
    name: ".223 / 5.56 62 gr FMJ",
    caliber: ".223 Rem / 5.56",
    bulletWeightGr: 62,
    diameterIn: 0.224,
    muzzleVelocityMps: 890, // ~2920 fps from a 16 in barrel
    bc: 0.304,
    dragModel: "G1",
    source: { source: "Typical 16 in 62 gr FMJ, ~2920 fps, G1 ~0.304", date: "2026-12-30" },
    unverified: ["muzzleVelocityMps", "bc"],
  },
  {
    id: "223-77-otm",
    name: ".223 / 5.56 77 gr OTM",
    caliber: ".223 Rem / 5.56",
    bulletWeightGr: 77,
    diameterIn: 0.224,
    muzzleVelocityMps: 807.7, // ~2650 fps from a 16 in barrel
    bc: 0.19,
    dragModel: "G7",
    source: { source: "Typical 16 in 77 gr match, ~2650 fps, G7 ~0.190", date: "2026-12-30" },
    unverified: ["muzzleVelocityMps", "bc"],
  },
  {
    id: "match-308-175",
    name: ".308 Win 175 gr match",
    caliber: ".308 Win",
    bulletWeightGr: 175,
    diameterIn: 0.308,
    muzzleVelocityMps: 790,
    bc: 0.243,
    dragModel: "G7",
    source: { source: "Typical published match load, G7 near Sierra 175. Velocity is approximate.", date: "2026-12-30" },
    unverified: ["muzzleVelocityMps", "bc"],
  },
  {
    id: "sierra-175-g1",
    name: "Sierra 175 gr MatchKing, G1",
    caliber: ".308 Win",
    bulletWeightGr: 175,
    diameterIn: 0.308,
    muzzleVelocityMps: 807.7,
    bc: 0.505,
    dragModel: "G1",
    source: { source: "sierrabullets.com catalog: 175 gr HPBT MatchKing #2275, G1 BC .505. 2650 fps is Sierra .308 load data from a 24 in test barrel, not a factory-ammo velocity.", date: "2026-12-30" },
  },
  {
    id: "hornady-65-140",
    name: "Hornady 6.5 Creedmoor 140 gr ELD Match",
    caliber: "6.5 Creedmoor",
    bulletWeightGr: 140,
    diameterIn: 0.264,
    muzzleVelocityMps: 826.0,
    bc: 0.326,
    dragModel: "G7",
    source: { source: "hornady.com 6.5 Creedmoor 140 gr ELD Match: 2710 fps from a 24 in test barrel, G1 0.646, G7 0.326.", date: "2026-12-30" },
  },
  {
    id: "hornady-300-200",
    name: "Hornady .300 Win Mag 200 gr ELD-X",
    caliber: ".300 Win Mag",
    bulletWeightGr: 200,
    diameterIn: 0.308,
    muzzleVelocityMps: 871.7,
    bc: 0.301,
    dragModel: "G7",
    source: { source: "hornady.com 300 Win Mag 200 gr ELD-X Precision Hunter: 2860 fps from a 24 in test barrel, G1 0.597, G7 0.301. A 30 in barrel will usually read faster.", date: "2026-12-30" },
  },
  {
    id: "lapua-338-250",
    name: "Lapua .338 Lapua Magnum 250 gr Scenar",
    caliber: ".338 Lapua",
    bulletWeightGr: 250,
    diameterIn: 0.338,
    muzzleVelocityMps: 905,
    bc: 0.322,
    dragModel: "G7",
    source: { source: "Lapua 2026 catalog, 4318017: 250 gr Scenar, 905 m/s, G1 0.648, G7 0.322. The tactical catalog trajectory table uses a 27 in test barrel and lists 890 m/s in one metric table and 2920 fps in the imperial table. This row uses the catalog line 905 m/s.", date: "2026-12-30" },
  },
  {
    id: "hornady-50-750",
    name: "Hornady .50 BMG 750 gr A-Tip Match",
    caliber: ".50 BMG",
    bulletWeightGr: 750,
    diameterIn: 0.51,
    muzzleVelocityMps: 858.0,
    bc: 1.05,
    dragModel: "G1",
    source: { source: "hornady.com 50 BMG 750 gr A-Tip Match: 2815 fps from a 36 in test barrel, G1 1.050. A shorter barrel will usually read slower.", date: "2026-12-30" },
  },
  {
    id: "cci-22-sv",
    name: "CCI Standard Velocity .22 LR 40 gr",
    caliber: ".22 LR",
    bulletWeightGr: 40,
    diameterIn: 0.223,
    muzzleVelocityMps: 326.1,
    bc: 0.12,
    dragModel: "G1",
    source: { source: "cci-ammunition.com Standard Velocity .22 LR: 40 gr, 1070 fps, BC .120. CCI does not label the BC as G1 or G7; this row models it as G1.", date: "2026-12-30" },
  },
  {
    id: "m855-556-62",
    name: "5.56 NATO M855 62 gr",
    caliber: ".223 Rem / 5.56",
    bulletWeightGr: 62,
    diameterIn: 0.224,
    muzzleVelocityMps: 920.5,
    bc: 0.304,
    dragModel: "G1",
    source: { source: "Federal XM855 green tip: 62 gr, 3020 fps, retailer page. The BC was not found on a maker page; .304 G1 is the usual figure.", date: "2026-12-31" },
    unverified: ["bc"],
  },
  {
    id: "federal-gm223m3-77",
    name: "Federal Gold Medal .223 77 gr Sierra MatchKing",
    caliber: ".223 Rem / 5.56",
    bulletWeightGr: 77,
    diameterIn: 0.224,
    muzzleVelocityMps: 829.1,
    bc: 0.188,
    dragModel: "G7",
    source: { source: "federalpremium.com GM223M3: 77 gr Sierra MatchKing, 2720 fps, G1 .372, G7 .188.", date: "2026-12-31" },
  },
  {
    id: "hornady-223-73",
    name: "Hornady .223 73 gr ELD Match",
    caliber: ".223 Rem / 5.56",
    bulletWeightGr: 73,
    diameterIn: 0.224,
    muzzleVelocityMps: 850.4,
    bc: 0.2,
    dragModel: "G7",
    source: { source: "hornady.com 223 Rem 73 gr ELD Match: 2790 fps from a 24 in test barrel, G1 .398, G7 .200.", date: "2026-12-31" },
  },
  {
    id: "federal-gm308m-168",
    name: "Federal Gold Medal .308 168 gr Sierra MatchKing",
    caliber: ".308 Win",
    bulletWeightGr: 168,
    diameterIn: 0.308,
    muzzleVelocityMps: 807.7,
    bc: 0.224,
    dragModel: "G7",
    source: { source: "federalpremium.com GM308M: 168 gr Sierra MatchKing, 2650 fps, G1 .462, G7 .224.", date: "2026-12-31" },
  },
  {
    id: "federal-gm308m2-175",
    name: "Federal Gold Medal .308 175 gr Sierra MatchKing",
    caliber: ".308 Win",
    bulletWeightGr: 175,
    diameterIn: 0.308,
    muzzleVelocityMps: 792.5,
    bc: 0.25,
    dragModel: "G7",
    source: { source: "federalpremium.com GM308M2: 175 gr Sierra MatchKing, 2600 fps, G1 .505, G7 .250.", date: "2026-12-31" },
  },
  {
    id: "berger-300-215",
    name: "Berger .300 Win Mag 215 gr Hybrid Target",
    caliber: ".300 Win Mag",
    bulletWeightGr: 215,
    diameterIn: 0.308,
    muzzleVelocityMps: 879.7,
    bc: 0.354,
    dragModel: "G7",
    source: { source: "bergerbullets.com 300 Winchester Magnum 215 gr Hybrid Target: 2886 fps, G1 .691, G7 .354.", date: "2026-12-31" },
  },
  {
    id: "berger-338-300",
    name: "Berger .338 Lapua Magnum 300 gr Lapua Scenar",
    caliber: ".338 Lapua",
    bulletWeightGr: 300,
    diameterIn: 0.338,
    muzzleVelocityMps: 826.0,
    bc: 0.368,
    dragModel: "G7",
    source: { source: "bergerbullets.com 338 Lapua Magnum 300 gr Lapua Scenar: 2710 fps, G1 .736, G7 .368.", date: "2026-12-31" },
  },
  {
    id: "hornady-50-750-amax",
    name: "Hornady .50 BMG 750 gr A-MAX",
    caliber: ".50 BMG",
    bulletWeightGr: 750,
    diameterIn: 0.51,
    muzzleVelocityMps: 859.5,
    bc: 1.05,
    dragModel: "G1",
    source: { source: "Hornady 8270, dealer page: 750 gr A-MAX, 2820 fps from a 36 in test barrel, G1 1.050. Hornady now sells the A-Tip in its place.", date: "2026-12-31" },
  },
];

/** Box-table air for the owner's STS .223 FMJ-BT 55 gr label. */
export const STS_BOX_ATM = { temperatureC: 20, pressureHpa: 1013, humidity: 0.5, altitudeM: 0 };

export const STS_BOX_TABLE = {
  rangeM: [0, 50, 100, 150, 200, 250, 300, 350, 400],
  dropCm: [7.0, 1.9, 0, 1.8, 8.0, 19.3, 36.7, 61.2, 94.3],
  windCm: [0, 0.4, 1.6, 3.8, 7.1, 11.5, 17.2, 24.4, 33.4],
  energyJ: [1575, 1361, 1171, 1003, 855, 724, 610, 510, 426],
  velocityMps: [940, 874, 811, 750, 693, 637, 585, 535, 489],
};

export const SCOPE_CATALOG: ScopeSpec[] = [
  {
    id: "ar-1-6-moa",
    name: "AR 1–6×24 MOA",
    magMin: 1,
    magMax: 6,
    unit: "MOA",
    clickValue: 0.25,
    focalPlane: "SFP",
    parallaxMinYd: 50,
    source: { source: "Typical 1/4 MOA AR optic until the owner names his scope", date: "2026-12-30" },
  },
  {
    id: "club-5-25-moa",
    name: "Club 5–25×50 MOA",
    magMin: 5,
    magMax: 25,
    unit: "MOA",
    clickValue: 0.25,
    focalPlane: "FFP",
    parallaxMinYd: 25,
    source: { source: "Generic club precision scope", date: "2026-12-30" },
  },
];

export const RIFLE_CATALOG: RifleSpec[] = [
  {
    id: "saint-223",
    name: "Springfield Armory Saint",
    caliber: ".223 Rem / 5.56",
    barrelIn: 16,
    twistIn: 8,
    sightHeightIn: 2.756,
    ammoId: "sts-223-55",
    scopeId: "ar-1-6-moa",
    source: SRC,
  },
  {
    id: "club-308-bolt",
    name: "Club .308 bolt rifle",
    caliber: ".308 Win",
    barrelIn: 24,
    twistIn: 10,
    sightHeightIn: 1.75,
    ammoId: "match-308-175",
    scopeId: "club-5-25-moa",
    source: { source: "Second selectable profile", date: "2026-12-30" },
  },
];

function profileFrom(rifleId: string, ammoId?: string): RifleProfile {
  const rifle = RIFLE_CATALOG.find((r) => r.id === rifleId) ?? RIFLE_CATALOG[0];
  const ammo = AMMO_CATALOG.find((a) => a.id === (ammoId ?? rifle.ammoId)) ?? AMMO_CATALOG[0];
  const scope = SCOPE_CATALOG.find((s) => s.id === rifle.scopeId) ?? SCOPE_CATALOG[0];
  return {
    id: rifle.id,
    name: rifle.name,
    caliber: rifle.caliber,
    ammoId: ammo.id,
    bulletWeightGr: ammo.bulletWeightGr,
    diameterIn: ammo.diameterIn,
    muzzleVelocityMps: ammo.muzzleVelocityMps,
    bc: ammo.bc,
    dragModel: ammo.dragModel,
    sightHeightIn: rifle.sightHeightIn,
    twistIn: rifle.twistIn,
    barrelIn: rifle.barrelIn,
    scopeName: scope.name,
    magMin: scope.magMin,
    magMax: scope.magMax,
    unit: scope.unit,
    clickValue: scope.clickValue,
    focalPlane: scope.focalPlane,
  };
}

/** Saint default is always the owner-confirmed 55 gr FMJ, not the 62 or 77 gr options. */
export function defaultProfile(): RifleProfile {
  return profileFrom("saint-223", "sts-223-55");
}

export function bolt308Profile(): RifleProfile {
  return profileFrom("club-308-bolt");
}

export function profileWithAmmo(profile: RifleProfile, ammoId: string): RifleProfile {
  const ammo = AMMO_CATALOG.find((a) => a.id === ammoId);
  if (!ammo) return profile;
  return {
    ...profile,
    ammoId: ammo.id,
    caliber: ammo.caliber,
    bulletWeightGr: ammo.bulletWeightGr,
    diameterIn: ammo.diameterIn,
    muzzleVelocityMps: ammo.muzzleVelocityMps,
    bc: ammo.bc,
    dragModel: ammo.dragModel,
  };
}

export function ammoForCaliber(caliber: string): AmmoSpec[] {
  return AMMO_CATALOG.filter((a) => a.caliber === caliber || caliber.startsWith(a.caliber.slice(0, 4)));
}
