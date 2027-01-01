import { expect, it } from "vitest";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { rifleFirst } from "./loadOrder";

const rig = (patience?: number) => {
  const asked: string[] = [];
  const give = new Map<string, () => void>();
  const loader = rifleFirst({ loadAsync: (url: string) => (asked.push(url), new Promise<GLTF>((done) => give.set(url, () => done({} as GLTF)))) }, patience);
  return { asked, give, loader };
};

it("asks for the rifle before a car that was asked for earlier", async () => {
  const { asked, give, loader } = rig();
  void loader.loadAsync("props/suv.glb");
  const rifle = loader.loadAsync("models/carbine.glb");
  await Promise.resolve();
  expect(asked).toEqual(["models/carbine.glb"]);
  give.get("models/carbine.glb")!();
  await rifle;
  await new Promise((r) => setTimeout(r));
  expect(asked).toEqual(["models/carbine.glb", "props/suv.glb"]);
});

it("does not wait for ever", async () => {
  const { asked, loader } = rig(10);
  void loader.loadAsync("props/suv.glb");
  await new Promise((r) => setTimeout(r, 30));
  expect(asked).toEqual(["props/suv.glb"]);
});
