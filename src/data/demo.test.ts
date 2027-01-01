import { expect, it } from "vitest";
import { DEMO, demoLessons, demoRanges, demoStages } from "./demo";
import { LESSONS } from "./lessons";
import { openMaps } from "./maps";
import { STAGES } from "./stages";

it("leaves the full game whole", () => {
  expect(DEMO).toBe(false);
  expect(demoLessons(LESSONS)).toBe(LESSONS);
});

it("keeps the first lessons, two stages and two ranges that exist", () => {
  expect(demoLessons(LESSONS, true).map((l) => l.number)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  expect(demoStages(STAGES, true)).toHaveLength(2);
  expect(demoRanges(openMaps(), true).map((m) => m.id)).toEqual(["club", "anatolia"]);
});
