import { describe, expect, it } from "vitest";
import { fits } from "./compat";
import { AMMO_CATALOG } from "./defaults";
import { GEAR, GEAR_SOURCES, LEVELS, defaultLoadout, profileFromLoadout, reachM } from "./gear";
import { RETICLES, SCALE_CROSS, publishedReticle, type Mark } from "./reticles";
import { reticleId } from "../render/reticleArt";

const MODEL = ["sightHeightIn", "trackingError", "velocityDeltaMps", "poiShiftMoa", "heightIn"];
const parts = [...GEAR.rifles, ...GEAR.scopes, ...GEAR.suppressors, ...GEAR.lasers, ...GEAR.mounts, ...GEAR.supports, ...GEAR.adapters, ...GEAR.muzzles, ...GEAR.threads, ...GEAR.stocks, ...GEAR.slings, ...GEAR.instruments];

describe("catalogue", () => {
  it("has at least fifty rifles in every class the brief lists", () => {
    expect(GEAR.rifles.length).toBeGreaterThanOrEqual(50);
    for (const cal of [".223 Rem / 5.56", ".308 Win", "6.5 Creedmoor", ".300 Win Mag", ".338 Lapua", ".50 BMG", ".22 LR"]) {
      expect(GEAR.rifles.some((r) => r.caliber === cal), cal).toBe(true);
    }
  });

  it("has fifteen sourced rifles in each class and forty factory loads", () => {
    const count: Record<string, number> = {};
    for (const r of GEAR.rifles) if (r.stock !== "bullpup" || r.category === "bmg50") count[r.category === "spr" ? "carbine" : r.category!] = (count[r.category === "spr" ? "carbine" : r.category!] ?? 0) + 1;
    for (const c of ["carbine", "battle", "hunting", "precision", "magnum", "lapua338", "bmg50", "rimfire"]) expect(count[c], c).toBeGreaterThanOrEqual(15);
    const factory = AMMO_CATALOG.filter((a) => !a.unverified?.length && ["maker", "site"].includes(GEAR_SOURCES[a.id].kind));
    expect(factory.length).toBeGreaterThanOrEqual(40);
    for (const r of GEAR.rifles) expect(factory.some((a) => a.caliber === r.caliber), r.id).toBe(true);
  });

  it("uses the G7 figure wherever the maker prints both", () => {
    const both = AMMO_CATALOG.filter((a) => a.bcAlt);
    expect(both.length).toBeGreaterThan(5);
    for (const a of both) {
      expect([a.dragModel, a.bcAlt!.dragModel], a.id).toEqual(["G7", "G1"]);
      expect(a.bcAlt!.bc / a.bc, a.id).toBeGreaterThan(1.9);
      expect(a.bcAlt!.bc / a.bc, a.id).toBeLessThan(2.1);
    }
  });

  it("gives every part and load a source entry", () => {
    for (const { id } of [...parts, ...LEVELS, ...AMMO_CATALOG]) {
      const src = GEAR_SOURCES[id];
      expect(src, id).toBeDefined();
      if (src.kind === "none" || src.kind === "owner") continue;
      expect(src.url, id).toMatch(/^https:\/\//);
    }
  });

  it("never calls a part verified while one of its figures is not", () => {
    for (const row of parts) {
      const open = (row.unverified ?? []).filter((f) => !MODEL.includes(f));
      if (row.verified) expect(open, row.id).toEqual([]);
      else expect(row.unverified?.length, row.id).toBeGreaterThan(0);
    }
  });

  it("has unique ids and loads that match the calibre of the rifle", () => {
    const ids = [...parts, ...AMMO_CATALOG].map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const rifle of GEAR.rifles) expect(AMMO_CATALOG.find((a) => a.id === rifle.ammoId)?.caliber, rifle.id).toBe(rifle.caliber);
  });

  it("carries the ten loads of the brief at their published speed", () => {
    const speeds: Record<string, number> = {
      "sts-223-55": 940, "m855-556-62": 920.5, "hornady-223-73": 850.4, "federal-gm308m-168": 807.7, "federal-gm308m2-175": 792.5, "berger-300-215": 879.7, "berger-338-300": 826, "hornady-50-750-amax": 859.5,
    };
    for (const [id, mps] of Object.entries(speeds)) expect(AMMO_CATALOG.find((a) => a.id === id)?.muzzleVelocityMps, id).toBeCloseTo(mps, 0);
    expect(AMMO_CATALOG.some((a) => a.caliber === "6.5 Creedmoor" && a.bulletWeightGr === 140)).toBe(true);
    expect(AMMO_CATALOG.some((a) => a.caliber === ".22 LR" && a.bulletWeightGr === 40)).toBe(true);
  });

  it("warns before the bullet goes subsonic", () => {
    const own = profileFromLoadout({ ...defaultLoadout(), suppressorId: null });
    const { transonicM, subsonicM } = reachM(own);
    expect(transonicM!).toBeGreaterThan(300);
    expect(transonicM!).toBeLessThan(subsonicM!);
    const amax = GEAR.rifles.find((r) => r.caliber === ".50 BMG")!;
    expect(reachM(profileFromLoadout({ ...defaultLoadout(), rifleId: amax.id, ammoId: amax.ammoId, suppressorId: null })).transonicM!).toBeGreaterThan(1500);
  });

  it("builds a sane profile from every rifle, scope and suppressor", () => {
    const load = defaultLoadout();
    const all = [
      ...GEAR.rifles.map((r) => ({ ...load, rifleId: r.id, ammoId: r.ammoId })),
      ...GEAR.scopes.map((s) => ({ ...load, scopeId: s.id })),
      ...GEAR.suppressors.map((s) => ({ ...load, suppressorId: s.id })),
    ];
    for (const one of all) {
      const p = profileFromLoadout(one);
      for (const v of [p.muzzleVelocityMps, p.bc, p.clickValue, p.moaPerRev, p.swayFactor, p.kickFactor, p.blastDb, p.weightKg]) expect(v).toBeGreaterThan(0);
    }
  });
});

describe("reticles", () => {
  const Y = (marks: Mark[]) => marks.flatMap((m) => (m.k === "dot" ? [Math.abs(m.x), m.y] : []));

  it("draws every scope's reticle, or says it has none", () => {
    for (const scope of GEAR.scopes) for (const name of scope.reticles ?? []) {
      const own = scope.id.includes("whiskey3");
      expect(own ? reticleId(name) : name === SCALE_CROSS || publishedReticle(name), `${scope.id} ${name}`).toBeTruthy();
      const art = publishedReticle(name);
      if (art) expect(art.unit, scope.id).toBe(scope.unit === "MRAD" ? "MRAD" : "MOA");
    }
  });

  it("holds the published subtensions", () => {
    const has = (name: string, test: (m: Mark) => boolean) => expect(RETICLES[name].marks.some(test), name).toBe(true);
    has("EBR-7C MRAD", (m) => m.k === "line" && m.x1 === 10.1 && m.w === 0.5);
    has("EBR-7C MOA", (m) => m.k === "line" && m.x1 === 32.5 && m.w === 2);
    has("V-Plex MOA", (m) => m.k === "line" && m.x1 === 2.85 && m.w === 0.8);
    has("Dead-Hold BDC MOA", (m) => m.k === "line" && m.y1 === 7.5);
    has("AR-BDC2 MOA", (m) => m.k === "arc" && Math.abs(m.r + m.w / 2 - 15.35 / 2) < 1e-9);
    has("VMR-2 MOA", (m) => m.k === "line" && m.x1 === 35 && m.w === 1.75);
    expect(Math.max(...Y(RETICLES["EBR-2C MOA"].marks))).toBe(36);
    expect(Math.max(...Y(RETICLES["MIL-XT"].marks))).toBe(10);
  });
});

describe("fit", () => {
  const state = (load: Parameters<typeof fits>[0], id: string) => fits(load).find((f) => f.id === id)?.state;

  it("passes the owner's kit", () => {
    expect(fits(defaultLoadout()).filter((f) => f.state === "no")).toEqual([]);
  });

  it("catches a wrong calibre, thread, and ring", () => {
    const own = defaultLoadout();
    const big = GEAR.rifles.find((r) => r.caliber === ".338 Lapua")!;
    expect(state({ ...own, rifleId: big.id }, "calibre")).toBe("no");
    const wide = GEAR.rifles.find((r) => r.thread === "5/8x24")!;
    const small = GEAR.suppressors.find((s) => s.thread?.toLowerCase().startsWith("1/2x28"));
    if (small) expect(state({ ...own, rifleId: wide.id, suppressorId: small.id }, "thread")).toBe("no");
    const thick = GEAR.scopes.find((s) => s.tubeMm === 34)!;
    expect(state({ ...own, scopeId: thick.id, levelId: LEVELS[0].id }, "level")).toBe("no");
  });
});

describe("handling", () => {
  it("leaves the owner's kit exactly as it was", () => {
    const p = profileFromLoadout(defaultLoadout());
    expect(p.swayFactor).toBeCloseTo(1, 2);
    expect(p.kickFactor).toBeCloseTo(1, 1);
    expect(p.blastDb).toBe(135);
  });

  it("makes a heavy rifle steadier, a magnum kick harder and a can quieter", () => {
    const own = defaultLoadout();
    const of = (caliber: string) => GEAR.rifles.find((r) => r.caliber === caliber)!;
    const kit = (caliber: string, suppressorId: string | null = null) => profileFromLoadout({ ...own, rifleId: of(caliber).id, ammoId: of(caliber).ammoId, suppressorId });
    expect(kit(".50 BMG").swayFactor).toBeLessThan(1);
    expect(kit(".300 Win Mag").kickFactor!).toBeGreaterThan(1.3);
    expect(kit(".22 LR").kickFactor!).toBeLessThan(0.7);
    expect(kit(".223 Rem / 5.56").blastDb! - profileFromLoadout(own).blastDb!).toBe(25);
  });
});
