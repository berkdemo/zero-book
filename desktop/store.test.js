import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const store = createRequire(import.meta.url)("./store.cjs");
const place = () => join(mkdtempSync(join(tmpdir(), "zb-")), "deep/save.json");

it("reads the older copy when the save is damaged", () => {
  const file = place();
  store.write(file, '{"n":1}');
  store.write(file, '{"n":2}');
  expect(store.read(file)).toBe('{"n":2}');
  writeFileSync(file, '{"n":');
  expect(store.read(file)).toBe('{"n":1}');
});

it("never replaces a save with something that is not JSON", () => {
  const file = place();
  store.write(file, '{"n":1}');
  expect(() => store.write(file, "oops")).toThrow();
  expect(readFileSync(file, "utf8")).toBe('{"n":1}');
});

it("writes only the last save of a burst", () => {
  const file = place();
  const writer = store.lazyWriter(file, 5000);
  for (let n = 0; n < 50; n++) writer.save(`{"n":${n}}`);
  expect(store.read(file)).toBeNull();
  writer.flush();
  expect(store.read(file)).toBe('{"n":49}');
});
