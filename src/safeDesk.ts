/** The gun safe: saved kits standing in a rack, each with the parts it carries. */
import * as THREE from "three";
import { btn, el, text } from "./dom";
import type { GearLoadout } from "./data/gear";
import { partName } from "./game/kits";
import { PART, type KitHost } from "./kitDesk";
import { canvasPdf, saveFile } from "./dope/picturePdf";
import { paintKitSheet } from "./dope/kitSheet";
import { buildKit, dropKit, type KitModel } from "./render/kitModel";
import { studioLights } from "./render/studio";

const STEP_M = 0.24;
const MOST = 12;

interface Rack {
  show: (chosen: number) => void;
  stop: () => void;
}

function rack(canvas: HTMLCanvasElement, loads: GearLoadout[], pick: (i: number) => void): Rack {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#15130f");
  studioLights(scene);
  const key = new THREE.SpotLight("#ffe9c4", 26, 6, 0.9, 0.6);
  key.position.set(0.4, 2.3, 1.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const wide = Math.max(4, loads.length) * STEP_M + 0.24;
  const steel = new THREE.MeshStandardMaterial({ color: "#3b4038", roughness: 0.62, metalness: 0.35 });
  const felt = new THREE.MeshStandardMaterial({ color: "#3a2a1d", roughness: 1 });
  const slab = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  const tall = 1.62;
  slab(wide, tall, 0.02, 0, tall / 2, -0.2, felt);
  for (const side of [-1, 1]) slab(0.03, tall, 0.46, (side * wide) / 2, tall / 2, 0.02, steel);
  slab(wide, 0.04, 0.46, 0, -0.02, 0.02, steel);
  slab(wide, 0.03, 0.46, 0, tall, 0.02, steel);
  slab(wide - 0.03, 0.05, 0.05, 0, 0.84, -0.14, felt);
  const models: KitModel[] = [];
  const stands = loads.map((load, i) => {
    const model = buildKit({ ...load, bipodId: null });
    models.push(model);
    // Butt down, muzzle up, scope to the front, leaning a little on the bar.
    model.root.rotation.x = Math.PI / 2;
    const stand = new THREE.Group();
    stand.add(model.root);
    const box = new THREE.Box3().setFromObject(stand);
    model.root.position.y -= box.min.y;
    stand.position.set((i - (loads.length - 1) / 2) * STEP_M, 0.002, -0.04);
    stand.rotation.x = -0.045;
    stand.userData.index = i;
    scene.add(stand);
    return stand;
  });
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 20);
  let chosen = 0;
  const draw = () => {
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 460;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const away = Math.max(tall / 2 + 0.1, (wide / 2 + 0.1) / camera.aspect) / Math.tan((camera.fov / 2) * (Math.PI / 180));
    camera.position.set(0, tall * 0.56, away + 0.2);
    camera.lookAt(0, tall / 2, 0);
    camera.updateProjectionMatrix();
    stands.forEach((s, i) => {
      s.position.z = i === chosen ? 0.1 : -0.04;
      s.rotation.y = i === chosen ? -1.25 : -0.8;
    });
    renderer.render(scene, camera);
  };
  const ray = new THREE.Raycaster();
  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    let hit: THREE.Object3D | null = ray.intersectObjects(stands, true)[0]?.object ?? null;
    while (hit && hit.userData.index === undefined) hit = hit.parent;
    if (hit) pick(hit.userData.index as number);
  });
  const resized = new ResizeObserver(draw);
  resized.observe(canvas);
  return {
    show(i) {
      chosen = i;
      draw();
    },
    stop() {
      resized.disconnect();
      models.forEach((m) => dropKit(m));
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

let open: Rack | null = null;
export function closeSafe(): void {
  open?.stop();
  open = null;
}

export function safePage(host: KitHost, go: (path: string) => void): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const page = el("main", "page safe-page");
  const now = { id: "now", name: say("Elindeki", "In your hands"), load: host.state.loadout };
  const kits = [now, ...host.state.kits].slice(0, MOST);
  const canvas = Object.assign(document.createElement("canvas"), { className: "safe-rack" });
  canvas.setAttribute("aria-hidden", "true");
  const facts = el("article", "card");
  facts.setAttribute("aria-live", "polite");
  const tags = el("div", "row safe-tags");
  tags.setAttribute("role", "group");
  tags.setAttribute("aria-label", say("Kasadaki takımlar", "Kits in the safe"));
  const pick = (i: number) => {
    const kit = kits[i];
    [...tags.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    const list = el("ul", "kit-log");
    for (const [key, name] of Object.entries(PART)) {
      const id = kit.load[key as keyof typeof PART];
      if (id) list.append(text("li", "", `${name[lang]}: ${partName(key as keyof typeof PART, id)}`));
    }
    const row = el("div", "row");
    if (kit !== now) row.append(btn(say("Bunu al", "Take this one"), () => {
      host.apply(structuredClone(kit.load));
      go("/rifle");
    }));
    row.append(btn(say("Kartını indir", "Download its card"), async () => {
      const words = Object.fromEntries(Object.entries(PART).map(([k, v]) => [k, v[lang]])) as Record<keyof typeof PART, string>;
      await document.fonts.load('600 28px "Source Sans 3"', "ğışŞ");
      saveFile(await canvasPdf(paintKitSheet(kit === now ? partName("rifleId", kit.load.rifleId) : kit.name, kit.load, words, lang)), "zero-book-kit.pdf");
    }, "quiet"));
    facts.replaceChildren(text("h2", "", kit.name), list, row);
    open?.show(i);
  };
  kits.forEach((kit, i) => tags.append(btn(kit.name, () => pick(i), "quiet")));
  page.append(
    text("h1", "", say("Silah dolabı", "Gun safe")),
    text("p", "muted", host.state.kits.length ? say("Bir tüfeğe ya da adına bas. Dolapta en çok on iki takım durur.", "Press a rifle or its name. The safe holds twelve kits at most.") : say("Kaydettiğin takımlar burada durur. Tüfek sayfasında bir takımı kaydet.", "The kits you save stand here. Save one on the gear page.")),
    canvas,
    tags,
    facts,
    btn(say("Tüfek sayfası", "Gear page"), () => go("/rifle"), "quiet"),
  );
  queueMicrotask(() => {
    if (!canvas.isConnected) return;
    closeSafe();
    try {
      open = rack(canvas, kits.map((k) => k.load), pick);
    } catch {
      // Without 3D the names and the lists still work.
      canvas.remove();
    }
    pick(0);
  });
  return page;
}
