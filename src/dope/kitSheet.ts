/** A kit as a printed card. The picture is the game's own model, never a maker's photograph. */
import { AMMO_CATALOG } from "../data/defaults";
import { GEAR, profileFromLoadout, type GearLoadout } from "../data/gear";
import { num } from "../game/hitReport";
import { kitFigures, partName, type PartKey } from "../game/kits";
import { kitPicture } from "../render/studio";

/** @param words Names of the parts in the language of the page. */
export function paintKitSheet(name: string, load: GearLoadout, words: Record<PartKey, string>, lang: "tr" | "en"): HTMLCanvasElement {
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const [W, H] = [1500, 1050];
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d")!;
  const line = (text: string, x: number, y: number, size: number, weight = 400, align: CanvasTextAlign = "left", wide = W - 180) => {
    ctx.font = `${weight} ${size}px "Source Sans 3", sans-serif`;
    ctx.textAlign = align;
    ctx.fillText(text, x, y, wide);
  };
  ctx.fillStyle = "#f4efe3";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#1c1914";
  ctx.fillRect(90, 150, W - 180, 3);
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId) ?? GEAR.rifles[0];
  const profile = profileFromLoadout(load);
  const f = kitFigures(load);
  line(name, 90, 120, 58, 700);
  line(rifle.caliber, W - 90, 120, 40, 600, "right", 420);
  ctx.drawImage(kitPicture(load, 1320, 400), 90, 165);
  const ammo = AMMO_CATALOG.find((a) => a.id === load.ammoId);
  const left: [string, string][] = (["rifleId", "scopeId", "muzzleId", "suppressorId", "ammoId", "bipodId", "rearId", "stockId", "riserId"] as PartKey[]).filter((k) => load[k]).map((k) => [words[k], partName(k, load[k] ?? null)]);
  const right: [string, string][] = [
    [say("Namlu", "Barrel"), `${num(rifle.barrelIn * 2.54, 0, lang)} cm, 1:${rifle.twistIn}"`],
    [say("Ağırlık", "Weight"), `${num(f.weightKg, 2, lang)} kg`],
    [say("Boy", "Length"), f.lengthCm === null ? say("bilinmiyor", "unknown") : `${num(f.lengthCm, 0, lang)} cm`],
    [say("Büyütme", "Power"), f.mag],
    [say("Çıkış hızı", "Muzzle velocity"), `${Math.round(profile.muzzleVelocityMps)} m/s`],
    ["BC", ammo ? `${ammo.bc} ${ammo.dragModel}` : ""],
    [say("300 m düşüş", "Drop at 300 m"), `${num(Math.abs(f.dropCm[300]), 0, lang)} cm`],
  ];
  const rows = (list: [string, string][], x: number, wide: number) => list.slice(0, 8).forEach(([k, v], i) => {
    const y = 630 + i * 45;
    ctx.fillStyle = "#6b6252";
    line(k, x, y, 27, 400, "left", 190);
    ctx.fillStyle = "#1c1914";
    line(v, x + 200, y, 29, 600, "left", wide - 200);
  });
  rows(left, 90, 830);
  rows(right, 960, 450);
  ctx.fillStyle = "#6b6252";
  line(say("Resim oyunun kendi modelidir, dış hatlar yaklaşıktır. Düşüş 100 m sıfıra göre, standart havada.", "The picture is the game's own model and its outline is approximate. Drop is for a 100 m zero in standard air."), 90, H - 45, 23);
  return canvas;
}
