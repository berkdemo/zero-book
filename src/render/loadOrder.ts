/** What the player holds comes over the line first. The target is drawn by the game itself and needs no file. */
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const FIRST = /\/(carbine|shooter)\.glb$/;
/** A rifle that does not come must not hold back the range. */
const PATIENCE_MS = 4000;

/** Sends the rifle and the player's hands ahead. Everything else asked of this loader starts when the rifle is there. */
export function rifleFirst<T extends Pick<GLTFLoader, "loadAsync">>(loader: T, patienceMs = PATIENCE_MS): T {
  const plain = loader.loadAsync.bind(loader);
  let open = () => {};
  const gate = new Promise<void>((done) => (open = done));
  let waiting = false;
  loader.loadAsync = (url, onProgress) => {
    if (!waiting) {
      waiting = true;
      setTimeout(open, patienceMs);
    }
    if (!FIRST.test(url)) return gate.then(() => plain(url, onProgress));
    const got = plain(url, onProgress);
    if (url.includes("carbine")) got.then(open, open);
    return got;
  };
  return loader;
}
