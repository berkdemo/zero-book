import { describe, expect, it } from "vitest";
import { defaultLoadout, profileFromLoadout } from "../data/gear";
import { buildDopeCard } from "../dope/card";
import { atmosphereFor, instrumentError, mirageMoa, rangeReading, stationPressureHpa } from "./instruments";
import { applyDial, freshRifle, settleTurret, undoDial } from "./rifle";
import { beginPress, catchUp, freshShooter, HOLD_S, inRespiratoryPause, releasePress, shooterOffsetM, tickShooter, triggerJerkM } from "./shooter";
import { flagAngleDeg, holdMoa, windComponents, windValue } from "./wind";
import { formatLengthM, formatRangeM, setDecimalMark } from "../ballistics/units";
import { afterEach } from "vitest";

afterEach(() => setDecimalMark("."));

describe("the shooter", () => {
  it("a held breath steadies until the air runs out", () => {
    const s = freshShooter("prone");
    expect(inRespiratoryPause(s)).toBe(false);
    s.holding = true;
    tickShooter(s, 3, 0);
    expect(inRespiratoryPause(s)).toBe(true);
    const calm = s.exertion;
    tickShooter(s, HOLD_S, 0);
    expect(inRespiratoryPause(s)).toBe(false);
    expect(s.exertion).toBeGreaterThan(calm);
    s.holding = false;
    tickShooter(s, 10, 60000);
    expect(s.holdS).toBe(0);
    expect(s.exertion).toBeLessThan(calm + 0.8);
  });
  it("a slow computer does not turn a good press into a slap", () => {
    const s = freshShooter("bench");
    s.holding = true;
    beginPress(s);
    // Two pictures in half a second, each counted as a twentieth.
    tickShooter(s, 0.05, 0);
    tickShooter(s, 0.05, 250);
    catchUp(s, 0.52);
    expect(releasePress(s, 1000).quality).toBeGreaterThan(0.9);
  });
  it("a slow press is better than a slap, and both fire", () => {
    const press = (seconds: number) => {
      const s = freshShooter("bench");
      s.holding = true;
      beginPress(s);
      tickShooter(s, seconds, 0);
      return releasePress(s, 1000);
    };
    const [slow, slap] = [press(0.52), press(0.05)];
    expect([slow.broke, slap.broke]).toEqual([true, true]);
    expect(slow.quality).toBeGreaterThan(0.9);
    expect(slap.quality).toBeLessThan(0.4);
    const mean = (q: number) => Math.hypot(...Object.values(triggerJerkM(100, q, () => 0.2)).slice(0, 2));
    expect(mean(slap.quality)).toBeGreaterThan(mean(slow.quality) * 4);
  });
  it("standing spreads wider than the bench, and support narrows it", () => {
    const size = (pos: "bench" | "standing", support = 1) => shooterOffsetM(freshShooter(pos), 100, 1, support, () => 0.3).explainMoa;
    expect(size("standing")).toBeGreaterThan(size("bench") * 2);
    expect(size("standing", 0.5)).toBeLessThan(size("standing"));
  });
});

it("the wind splits by the clock", () => {
  const at = (clock: number) => { const w = windComponents({ speedMps: 4, clock }); return [w.headMps, w.crossMps].map((v) => Math.round(v * 100) / 100 + 0); };
  expect([at(12), at(3), at(6), at(9)]).toEqual([[4, 0], [0, -4], [-4, 0], [0, 4]]);
  expect([12, 6, 3, 9, 1, 11].map(windValue)).toEqual(["none", "none", "full", "full", "half", "half"]);
  expect([flagAngleDeg(0), flagAngleDeg(2), flagAngleDeg(20)]).toEqual([0, 30, 90]);
  expect(holdMoa(0.0290888, 100)).toBeCloseTo(1, 3);
  expect(holdMoa(1, 0)).toBe(0);
});

it("instruments stay inside the error they admit to", () => {
  expect(stationPressureHpa(0)).toBeCloseTo(1013.25, 1);
  expect(stationPressureHpa(1500)).toBeLessThan(850);
  for (let m = 25; m <= 2000; m += 37) {
    const [good, cheap] = [rangeReading(m, "good"), rangeReading(m, "cheap")];
    expect(Math.abs(good.shownM - m)).toBeLessThanOrEqual(good.bandM + 0.5);
    expect(good.bandM).toBeLessThan(cheap.bandM);
    expect(instrumentError(m, "good", "range")).toBe(instrumentError(m, "good", "range"));
  }
  expect(Math.abs(instrumentError(4, "cheap", "wind") - 4)).toBeLessThanOrEqual(0.8);
  const map = { altitudeM: 160, temperatureC: [10, 20, 16] as [number, number, number], humidity: 0.5 };
  expect((["morning", "midday", "evening", "night"] as const).map((t) => atmosphereFor(map, t).temperatureC)).toEqual([10, 20, 16, 11]);
  expect(atmosphereFor(map, "midday", { temperatureC: -5 }).temperatureC).toBe(-5);
  expect(mirageMoa("midday")).toBeGreaterThan(mirageMoa("morning"));
});

describe("the turret in the hand", () => {
  const rifle = () => freshRifle(profileFromLoadout(defaultLoadout()), 100);
  it("undoes the last dial, shows slack on a change of way, and stops at its travel", () => {
    const r = rifle();
    applyDial(r, 6, -2);
    applyDial(r, -4, 0);
    expect(r.elevBacklashMoa).toBeLessThan(0);
    settleTurret(r);
    expect([r.elevBacklashMoa, r.windBacklashMoa]).toEqual([0, 0]);
    undoDial(r);
    expect([r.elevClicks, r.windClicks]).toEqual([6, -2]);
    if (r.profile.travelMoa) {
      applyDial(r, 99999, -99999);
      expect(r.elevClicks * r.profile.clickValue).toBeLessThanOrEqual(r.profile.travelMoa / 2 + (r.profile.baseCantMoa ?? 0) + 0.5);
      expect(-r.windClicks * r.profile.clickValue).toBeLessThanOrEqual(r.profile.travelMoa / 2 + 0.5);
    }
  });
  it("the card to print dials what the table of the maker says", () => {
    const card = buildDopeCard(profileFromLoadout(defaultLoadout()), 100, [100, 200, 300]);
    expect(card[0].elevClicks).toBe(0);
    for (const row of card.slice(1)) {
      const clickM = (row.rangeM * Math.tan((0.5 / 60) * (Math.PI / 180)));
      expect(row.elevClicks).toBe(Math.round(-row.dropM / clickM));
    }
    expect(card[2].elevClicks).toBeGreaterThan(card[1].elevClicks);
  });
});

it("writes lengths in both systems", () => {
  expect([formatRangeM(100, "metric"), formatRangeM(91.44, "us")]).toEqual(["100 m", "100 yd"]);
  expect(formatLengthM(-0.0001, "metric")).toBe("0.0 cm");
  setDecimalMark(",");
  expect([formatLengthM(0.0254, "us"), formatLengthM(0.0254, "metric", 2)]).toEqual(["1,0 in", "2,54 cm"]);
});
