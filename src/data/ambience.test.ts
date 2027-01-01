import { expect, it } from "vitest";
import { ambienceOf } from "./ambience";
import { openMaps } from "./maps";

it("gives every outdoor range its own sound in the morning, at noon and at dusk", () => {
  const all = new Set<string>();
  for (const { id } of openMaps().filter((m) => m.id !== "tunnel")) {
    const day = (["morning", "midday", "evening"] as const).map((h) => JSON.stringify(ambienceOf(id, h, "clear", 20)));
    expect(new Set(day).size, id).toBe(3);
    all.add(day.join());
  }
  expect(all.size).toBe(openMaps().length - 1);
});

it("quiets the birds in rain and at night, and the crickets in the cold", () => {
  expect(ambienceOf("club", "morning", "rain", 15).birds).toBe(0);
  expect(ambienceOf("club", "night", "clear", 15).birds).toBe(0);
  expect(ambienceOf("texas", "evening", "clear", 24).insects).toBeGreaterThan(0.5);
  expect(ambienceOf("texas", "evening", "clear", 4).insects).toBe(0);
});
