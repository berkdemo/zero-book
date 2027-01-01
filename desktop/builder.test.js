import { createRequire } from "node:module";
import { afterEach, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const config = (env) => {
  for (const name of ["ZB_UPDATES", "ZB_STORE", "CSC_LINK", "CSC_NAME"]) vi.stubEnv(name, env[name] ?? "");
  delete require.cache[require.resolve("./builder.cjs")];
  return require("./builder.cjs");
};
afterEach(() => vi.unstubAllEnvs());

it("gives the app no update address unless the release is signed and asks for one", () => {
  expect(config({}).publish).toBeNull();
  expect(config({ ZB_UPDATES: "1" }).publish).toBeNull();
  expect(config({ CSC_NAME: "x" }).publish).toBeNull();
  expect(config({ ZB_UPDATES: "1", CSC_NAME: "x" }).publish).toMatchObject({ provider: "github" });
  expect(config({ ZB_UPDATES: "1", CSC_NAME: "x", ZB_STORE: "steam" }).publish).toBeNull();
});

it("signs ad hoc without a certificate, so the app still opens", () => {
  expect(config({}).mac).toMatchObject({ identity: "-", hardenedRuntime: false });
});
