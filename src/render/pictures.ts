/**
 * Photographed surfaces from the range folder. The web build loads the JPEG files as they come. The Mac app carries them
 * as KTX2 (scripts/pack-textures.mjs): they stay compressed on the graphics card, at a quarter of the memory.
 */
import * as THREE from "three";
import type { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

const packed = new Set<string>(typeof __KTX2__ === "undefined" ? [] : __KTX2__);
let loader: KTX2Loader | null = null;
const waiting: ((l: KTX2Loader) => void)[] = [];

/** The loader knows what the graphics card can read, so pictures wait for the renderer. */
export function packedWith(l: KTX2Loader): void {
  loader ??= l;
  for (const go of waiting.splice(0)) go(loader);
}

/** `name` is a file of `range/tex` without its ending. */
export function picture(name: string): THREE.Texture {
  if (!packed.has(name)) return new THREE.TextureLoader().load(`./__cursor/assets/range/tex/${name}.jpg`);
  const url = `./__cursor/assets/range/tex/${name}.ktx2`;
  const tex = new THREE.CompressedTexture([], 1, 1);
  const manager = THREE.DefaultLoadingManager;
  // Unpacking goes on after the file is in, so the loading screen counts that too.
  manager.itemStart(`${url}#unpack`);
  const end = () => manager.itemEnd(`${url}#unpack`);
  const go = (l: KTX2Loader) =>
    l.load(
      url,
      (got) => {
        tex.image = got.image;
        tex.mipmaps = got.mipmaps;
        tex.format = got.format;
        tex.type = got.type;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        end();
      },
      undefined,
      () => {
        manager.itemError(`${url}#unpack`);
        end();
      },
    );
  if (loader) go(loader);
  else waiting.push(go);
  return tex;
}
