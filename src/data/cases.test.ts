import { describe, expect, it } from "vitest";
import { REAL_CASES, caseLessonMissing } from "./cases";
import { LESSONS } from "./lessons";

describe("real cases pipeline", () => {
  it("points every weekly case at a lesson that exists", () => {
    expect(REAL_CASES.length).toBeGreaterThan(0);
    expect(caseLessonMissing()).toEqual([]);
    expect(REAL_CASES.some((item) => item.lessonId === "turret-turns")).toBe(true);
  });

  it("keeps the new pain-point lessons in the academy list", () => {
    const ids = LESSONS.map((lesson) => lesson.id);
    for (const id of ["turret-dir", "zero-stop", "witness", "cold-confirm", "travel", "focal-plane"]) {
      expect(ids).toContain(id);
    }
  });
});
