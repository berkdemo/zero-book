/** The unpacker for packed pictures. It is large and most ranges never need it, so it comes with the first picture that does. */
import type * as THREE from "three";
import type { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

export type Unpacker = Pick<KTX2Loader, "load">;

export function unpacker(renderer: THREE.WebGLRenderer): Unpacker {
  let real: Promise<KTX2Loader> | null = null;
  const get = () => (real ??= import("three/examples/jsm/loaders/KTX2Loader.js").then((m) => new m.KTX2Loader().setTranscoderPath("./range/basis/").detectSupport(renderer)));
  return {
    load(url, onLoad, onProgress, onError) {
      get().then((l) => l.load(url, onLoad, onProgress, onError), (e) => {
        real = null;
        onError?.(e);
      });
    },
  } as Unpacker;
}
