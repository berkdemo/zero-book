import { describe, expect, it } from "vitest";
import { BUILDS, trace, type Build, type Species } from "./anatomy";
import { Animal } from "./body";
import { Hunt } from "./stalk";
import { notices, strongest, WOUNDS } from "./senses";

const line = (b: Build, y: number, z: number) => trace(b, 0, [3, y, z], [-3, y, z]);

describe("animals", () => {
  for (const s of Object.keys(BUILDS) as Species[]) {
    it(`${s} is a closed skin with the organs inside it`, () => {
      const a = new Animal(s);
      expect(a.mesh.geometry.attributes.position.count).toBeGreaterThan(2500);
      expect(a.mesh.geometry.attributes.position.count).toBeLessThan(40000);
      const mid = (zone: string) => a.build.organs.find((o) => o.zone === zone)!;
      for (const zone of ["heart", "lungs", "liver", "gut", "neck", "brain"]) {
        const o = mid(zone);
        const hit = line(a.build, (o.a[1] + o.b[1]) / 2, (o.a[2] + o.b[2]) / 2);
        expect(hit?.zone, zone).toBe(zone);
        // In on one side, out on the other.
        expect(hit!.enter[0]).toBeGreaterThan(0);
        expect(hit!.exit[0]).toBeLessThan(0);
      }
      expect(line(a.build, a.build.tall * 2.2, 0)).toBeNull();
      expect(line(a.build, a.build.tall * 0.12, a.build.tall * 0.4)?.zone ?? "leg").toBe("leg");
    });
  }
});

describe("a hunt", () => {
  const flat = { height: () => 0, wood: () => 0, blocked: () => false };
  const start = () => new Hunt({ species: "roe", land: flat, me: { x: 0, z: 0 }, it: { x: 0, z: -150 }, wind: { x: 3, z: 0 }, seed: 4 });
  const wait = (h: Hunt, s: number, speed = 0) => {
    for (let t = 0; t < s; t += 0.1) h.tick(0.1, { x: 0, z: 0, speed, stance: "prone" });
  };
  /** A flat shot from the side of the animal, at this height and place along the body. */
  const shoot = (h: Hunt, y: number, z: number) => {
    const { x, z: oz, heading } = h.it;
    const [s, c] = [Math.sin(heading), Math.cos(heading)];
    const at = (side: number): [number, number, number] => [x + side * c + z * s, y, oz - side * s + z * c];
    return h.fire(at(60), at(-2));
  };

  it("leaves a quiet animal in peace and frightens it with noise", () => {
    const quiet = start();
    wait(quiet, 20);
    expect(quiet.state).toBe("calm");
    const loud = new Hunt({ species: "roe", land: flat, me: { x: 0, z: 0 }, it: { x: 0, z: -60 }, wind: { x: 3, z: 0 }, seed: 4 });
    wait(loud, 8, 5);
    expect(loud.state).toBe("fled");
    expect(loud.gave).toBe("sound");
  });

  it("runs a short way on a lung hit, dies, and leaves blood to follow", () => {
    const h = start();
    expect(shoot(h, 0.55, 0.15)?.zone).toBe("lungs");
    wait(h, 40);
    expect(h.state).toBe("dead");
    expect(h.trail.length).toBeGreaterThan(20);
    expect(h.trail.at(-1)!.kind).toBe("bright");
  });

  it("beds down with a liver hit, gets up again if pushed, and dies if given time", () => {
    const h = start();
    h.wound({ zone: "liver", enter: [0.1, 0.5, 0], exit: [-0.1, 0.5, 0] });
    wait(h, 60);
    expect(h.state).toBe("bedded");
    h.pass(1800);
    expect(h.state).toBe("dead");
    const pushed = start();
    pushed.wound({ zone: "liver", enter: [0.1, 0.5, 0], exit: [-0.1, 0.5, 0] });
    wait(pushed, 60);
    pushed.tick(0.1, { x: pushed.it.x + 10, z: pushed.it.z, speed: 1, stance: "stand" });
    expect(pushed.state).toBe("wounded");
  });

  it("runs from a miss", () => {
    const h = start();
    expect(shoot(h, 3, 0)).toBeNull();
    h.tick(0.1, { x: 0, z: 0, speed: 0, stance: "prone" });
    expect(h.state).toBe("fled");
  });
});

describe("senses", () => {
  const deer = { x: 0, z: -100, heading: 0, grazing: false };
  const me = { x: 0, z: 0, speed: 0, stance: "prone" as const, cover: 0 };

  it("smells the shooter only when the wind goes from the shooter to it", () => {
    expect(notices(me, deer, { x: 0, z: -3 }).scent).toBeGreaterThan(0.2);
    expect(notices(me, deer, { x: 0, z: 3 }).scent).toBe(0);
    expect(notices(me, deer, { x: 3, z: 0 }).scent).toBe(0);
  });

  it("sees a standing walker, not a man lying still behind cover", () => {
    const walk = notices({ ...me, stance: "stand", speed: 1.5 }, deer, { x: 0, z: 3 });
    expect(walk.sight).toBeGreaterThan(0.2);
    expect(strongest(walk)).toBe("sight");
    expect(notices(me, deer, { x: 0, z: 3 }).sight).toBeLessThan(0.05);
  });

  it("hears running far away and crawling hardly at all", () => {
    expect(notices({ ...me, speed: 5 }, deer, { x: 0, z: 3 }).sound).toBeGreaterThan(0.2);
    expect(notices({ ...me, speed: 0.5 }, deer, { x: 0, z: 3 }).sound).toBe(0);
  });

  it("drops at once for the spine, runs far for the gut", () => {
    expect(WOUNDS.spine.runM).toBe(0);
    expect(WOUNDS.gut.runM).toBeGreaterThan(WOUNDS.lungs.runM * 2);
  });
});
