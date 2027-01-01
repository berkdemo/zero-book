import { describe, expect, it } from "vitest";
import { back, board, FRESH_BETA, leave, readBeta, visit, type BetaFile } from "./beta";
import { diagnosis, scrub } from "./diagnostics";

describe("the tester's file", () => {
  it("counts nothing until the player joins", () => {
    const b = readBeta(undefined);
    visit(b, "2027-01-01");
    leave(b);
    expect(b).toEqual(FRESH_BETA);
  });
  it("tells a clean visit from one that went down", () => {
    const b = { ...readBeta({ on: true }), notes: [] };
    visit(b, "2027-01-01");
    leave(b);
    back(b);
    leave(b);
    visit(b, "2027-01-01");
    visit(b, "2027-01-02");
    leave(b);
    expect([b.visits, b.clean, b.days.length]).toEqual([3, 2, 2]);
  });
  it("adds the files up, with filters", () => {
    const one: BetaFile = { kind: "zero-book-beta", build: "0.1.0", device: "Apple M1", skill: "beginner", firstLesson: true, minutes: 40, visits: 2, clean: 2, days: 2, notes: [{ at: "", stars: 5, words: "", about: "" }, { at: "", stars: null, words: "x", about: "" }] };
    const two: BetaFile = { ...one, device: "Intel", skill: "senior", firstLesson: false, visits: 2, clean: 1, days: 1, minutes: 20, notes: [{ at: "", stars: 4, words: "", about: "" }] };
    expect(board([one, two])).toEqual({ testers: 2, firstLesson: 0.5, minutesPerVisit: 15, crashFree: 0.75, cameBack: 0.5, stars: 4.5, ratings: 2 });
    expect(board([one, two], { device: "apple" }).testers).toBe(1);
    expect(board([], {}).stars).toBeNull();
  });
});

describe("the support text", () => {
  it("names no person", () => {
    const said = scrub("at /Users/ayse/Desktop/x.js C:\\Users\\Ali Can\\y mail a.b@c.com https://x.org/a?token=12 abcdefghijklmnopqrstuvwxyz0123456789");
    expect(said).not.toMatch(/ayse|Ali|a\.b@|token|0123456789/);
  });
  it("keeps what an address holds out of it", () => {
    const text = diagnosis({ build: "0.1.0", page: "workbook/my-secret", language: "tr", browser: "x", screen: "1x1", gpu: "", preset: "low", online: true, worker: "none", saveKb: 1, rounds: 2, lessons: 3, access: [], errors: [] });
    expect(text).not.toContain("my-secret");
    expect(text).toContain("errors: none");
  });
});
