import { afterEach, expect, it } from "vitest";
import { LOCALES, loc, setLocale, setPseudo, singular } from "./locale";

afterEach(() => setLocale(null));
it("every file holds the same lines, none empty", () => {
  const keys = Object.keys(LOCALES.uk.words).sort();
  for (const { words } of Object.values(LOCALES)) {
    expect(Object.keys(words).sort()).toEqual(keys);
    expect(Object.values(words).every((w) => w.trim())).toBe(true);
  }
});
it("falls back to English", () => {
  setLocale("uk");
  expect(loc("Range")).toBe("Стрільбище");
  expect(loc("Not there")).toBe("Not there");
  setLocale("xx");
  expect(loc("Range")).toBe("Range");
});
it("counts one as one, and nothing else", () => {
  expect(singular("1 shots, 21 shots, 0.1 clicks and 1 clicks")).toBe("1 shot, 21 shots, 0.1 clicks and 1 click");
  expect(singular("Best of 3/1 rounds, 1 roundsman")).toBe("Best of 3/1 rounds, 1 roundsman");
});
it("can make every line a third longer", () => {
  setPseudo(true);
  const long = loc("Settings and more");
  setPseudo(false);
  expect(long.length).toBeGreaterThanOrEqual(Math.floor("Settings and more".length * 1.35));
  expect(loc("Settings and more")).toBe("Settings and more");
});
