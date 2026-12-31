import { describe, expect, it } from "vitest";
import { Playback, readMsg, readRecording, Recorder, weeklyEvent, weekOf, type Msg } from "./relay";

const scene: Msg = { k: "scene", mapId: "texas", valley: null, distanceM: 300, targetId: "mishen4", hour: "midday", weather: "clear", position: "bench", rifleId: "saint-223", ammoId: "sts-223-55", hidden: true };
const shot = (xM: number): Msg => ({ k: "shot", xM, yM: 0, aimX: 0, aimY: 0, timeS: 0.4 });

describe("messages between players", () => {
  it("lets good ones through unchanged", () => {
    const all: Msg[] = [scene, shot(0.1), { k: "wind", zones: [[2, 3], [3, 3.5], [4, 12.4]] }, { k: "aim", yaw: 0.01, pitch: 0 }, { k: "call", up: -1.5, right: 0.5 }, { k: "word", text: "ğüşöç" }, { k: "clear" }];
    for (const m of all) expect(readMsg(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });

  it("drops what makes no sense", () => {
    for (const bad of [null, 4, { k: "x" }, { ...scene, mapId: "moon" }, { ...scene, targetId: "<img>" }, { ...scene, distanceM: -1 }, { ...scene, mapId: "valley" }, { k: "shot", xM: 1e9 }, { k: "wind", zones: [[1, 2]] }, { k: "wind", zones: [[-1, 2], [1, 2], [1, 2]] }, { k: "word", text: "  " }]) expect(readMsg(bad)).toBeNull();
    expect((readMsg({ k: "word", text: "a".repeat(999) }) as { text: string }).text).toHaveLength(240);
  });
});

describe("a recording", () => {
  const rec = new Recorder();
  rec.add(scene, 5000);
  rec.add({ k: "aim", yaw: 0.1, pitch: 0 }, 5100);
  rec.add(shot(0.1), 6000);
  rec.add({ k: "aim", yaw: 0.2, pitch: 0 }, 6500);
  rec.add(shot(0.2), 9000);
  const kept = readRecording(rec.pack("Deneme", new Date("2026-12-31")))!;

  it("comes back whole from a file and plays in time", () => {
    expect(kept.title).toBe("Deneme");
    const p = new Playback(kept);
    expect(p.tick(0)).toEqual([scene]);
    expect(p.tick(1200).filter((m) => m.k === "shot")).toEqual([shot(0.1)]);
    p.speed = 4;
    expect(p.tick(1000).at(-1)).toEqual(shot(0.2));
    expect(p.ended).toBe(true);
  });

  it("jumps to a moment with everything that led to it", () => {
    const p = new Playback(kept);
    expect(p.seek(2000)).toEqual([{ k: "clear" }, scene, shot(0.1), { k: "aim", yaw: 0.2, pitch: 0 }]);
    expect(p.seek(500).some((m) => m.k === "shot")).toBe(false);
  });

  it("refuses broken files", () => {
    for (const bad of ["", "{}", '{"v":1,"events":[]}', '{"v":1,"events":[{"t":5,"m":{"k":"clear"}},{"t":1,"m":{"k":"clear"}}]}']) expect(readRecording(bad)).toBeNull();
  });
});

describe("the week's event", () => {
  it("follows ISO weeks", () => {
    expect(weekOf(new Date("2026-12-31"))).toEqual({ year: 2026, week: 53 });
    expect(weekOf(new Date("2027-01-04"))).toEqual({ year: 2027, week: 1 });
  });
  it("is the same all week and new the next", () => {
    const [a, b, c] = ["2027-01-04", "2027-01-10", "2027-01-11"].map((d) => weeklyEvent(new Date(d)));
    expect(a).toEqual(b);
    expect(c.spec.id).not.toBe(a.spec.id);
    expect(c.spec.seed).not.toBe(a.spec.seed);
  });
});
