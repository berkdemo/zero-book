import { afterEach, expect, it } from "vitest";
import { LOCALES, loc, setLocale } from "./locale";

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
