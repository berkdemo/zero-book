import { describe, expect, it } from "vitest";
import sources from "../data/gear-sources.json";
import { ammoFor, DRILLS, PISTOL_AMMO, PISTOL_LESSONS, PISTOL_SIGHTS, pistolById, PISTOLS } from "../data/pistols";
import { betterDrill, diagnose, drillOver, dropM, flipRad, jerk, nextFear, recoilMps, resultOfDrill, scoreFace, type PistolShot } from "./pistol";

const shot = (x: number, y: number, face = 0, points: number | null = 5, atS = 1): PistolShot => ({ face, x, y, points, atS, pressed: 1 });
const g17 = pistolById("glock-17");
const [r115, , r147] = PISTOL_AMMO;

describe("pistol catalogue", () => {
  it("has at least twenty pistols, each with ammunition and a source", () => {
    expect(PISTOLS.length).toBeGreaterThanOrEqual(20);
    for (const p of PISTOLS) expect(ammoFor(p).length, p.id).toBeGreaterThan(0);
    const book = sources as Record<string, { url: string | null }>;
    for (const { id } of [...PISTOLS, ...PISTOL_AMMO, ...PISTOL_SIGHTS.filter((s) => s.dotMoa)]) expect(book[id]?.url, id).toMatch(/^https:/);
  });

  it("points every lesson at a drill", () => {
    expect(PISTOL_LESSONS).toHaveLength(10);
    for (const l of PISTOL_LESSONS) expect(DRILLS.some((d) => d.id === l.drill), l.id).toBe(true);
  });
});

describe("shooting a pistol", () => {
  it("kicks harder with a light pistol, a big load and a loose grip", () => {
    const p365 = pistolById("sig-p365");
    expect(recoilMps(p365, r115)).toBeGreaterThan(recoilMps(g17, r115));
    expect(recoilMps(pistolById("ruger-mark4"), PISTOL_AMMO.at(-1)!)).toBeLessThan(1);
    expect(flipRad(g17, r147, 0.2)).toBeGreaterThan(flipRad(g17, r147, 0.8));
  });

  it("throws a slapped trigger low left, mirrored for the left hand, and a clean press nowhere", () => {
    const j = jerk(g17, 0.1, "right");
    expect(j.x).toBeLessThan(0);
    expect(j.y).toBeLessThan(0);
    expect(jerk(g17, 0.1, "left").x).toBeCloseTo(-j.x);
    expect(Math.hypot(jerk(g17, 1, "right").x, jerk(g17, 1, "right").y)).toBe(0);
  });

  it("learns fear from recoil and loses it dry", () => {
    expect(nextFear(0.2, 4, 0.3, true)).toBeGreaterThan(0.2);
    expect(nextFear(0.2, 4, 0.3, false)).toBeLessThan(0.2);
  });

  it("drops little inside 25 m and clearly at 50", () => {
    expect(Math.abs(dropM(r115, 7, false))).toBeLessThan(0.02);
    expect(dropM(r115, 25, false)).toBeCloseTo(0, 3);
    expect(dropM(r115, 50, false)).toBeLessThan(-0.02);
  });

  it("scores rings, zones and plates", () => {
    const bull = DRILLS[1].faces[0];
    expect(scoreFace(bull, 0, 0)).toBe(10);
    expect(scoreFace(bull, 0.035, 0)).toBe(9);
    expect(scoreFace(bull, 0.4, 0)).toBeNull();
    const card = DRILLS[2].faces[0];
    expect([scoreFace(card, 0, 0), scoreFace(card, 0.12, 0), scoreFace(card, 0.2, 0), scoreFace(card, 0.22, 0.37)]).toEqual([5, 3, 1, null]);
  });

  it("ends steel on the stop plate and counts what is missing", () => {
    const five = DRILLS.find((d) => d.id === "five-to-go")!;
    const early = [shot(0, 0, 0), shot(0, 0, 4)];
    expect(drillOver(five, early)).toBe(true);
    expect(resultOfDrill(five, early).clean).toBe(false);
    const all = [0, 1, 2, 3, 4].map((f) => shot(0, 0, f, 5, f + 1));
    expect(resultOfDrill(five, all)).toMatchObject({ clean: true, timeS: 5, points: 25 });
    expect(betterDrill(five, resultOfDrill(five, all), resultOfDrill(five, early))).toBe(true);
  });

  it("reads the correction chart for either hand", () => {
    const at = (x: number, y: number) => [shot(x, y), shot(x + 0.01, y), shot(x, y + 0.01)];
    expect(diagnose(at(-0.08, -0.08), 10, "right")).toBe("jerk");
    expect(diagnose(at(0.08, -0.08), 10, "left")).toBe("jerk");
    expect(diagnose(at(0, -0.1), 10, "right")).toBe("flinch");
    expect(diagnose(at(0.08, 0.08), 10, "right")).toBe("heel");
    expect(diagnose(at(0, 0), 10, "right")).toBe("good");
    expect(diagnose([shot(0, 0)], 10, "right")).toBe("few");
  });
});
