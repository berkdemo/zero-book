/** Do the chosen parts fit each other? Only published facts are compared. A missing figure is said to be missing. */
import { AMMO_CATALOG } from "./defaults";
import { GEAR, LEVELS, type GearLoadout } from "./gear";

export interface Fit {
  id: "chamber" | "thread" | "calibre" | "tube" | "height" | "level";
  /** no: it will not fit. unknown: a maker does not publish the figure. */
  state: "ok" | "no" | "unknown";
  tr: string;
  en: string;
}

const norm = (thread: string) => thread.replace(/unef|\s/gi, "").toLowerCase();
/** Half the outside of an objective bell: the lens plus about 6 mm of housing. */
const bellRadiusIn = (mm: number) => (mm + 6) / 2 / 25.4;
/** Half a sporter barrel under the bell, approximate. */
const BARREL_RADIUS_IN = 0.35;

/** The two names are one size of case and two standards of pressure and throat. */
export const chambered = (name: string): "556" | "223" | null => (/5\.56/.test(name) && !/\.223/.test(name) ? "556" : /\.223/.test(name) ? "223" : null);

export function objectiveMm(name: string): number | null {
  const m = name.match(/x(\d{2})\b/);
  return m ? Number(m[1]) : null;
}

export function fits(load: GearLoadout): Fit[] {
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId) ?? GEAR.rifles[0];
  const scope = GEAR.scopes.find((s) => s.id === load.scopeId) ?? GEAR.scopes[0];
  const can = GEAR.suppressors.find((s) => s.id === load.suppressorId);
  const mount = GEAR.mounts.find((m) => m.id === load.mountId) ?? GEAR.mounts[0];
  const level = LEVELS.find((l) => l.id === load.levelId);
  const out: Fit[] = [];
  const ammo = AMMO_CATALOG.find((a) => a.id === load.ammoId);
  if (rifle.caliber === ".223 Rem / 5.56" && ammo && chambered(ammo.name) === "223") {
    out.push({ id: "chamber", state: "ok", tr: "5.56 yatağı .223 Rem fişeği de kabul eder. Tersi doğru değildir: .223 yazan bir namluya 5.56 NATO konmaz.", en: "A 5.56 chamber also takes .223 Rem. The reverse is not true: 5.56 NATO does not belong in a barrel marked .223." });
  }
  if (can) {
    out.push(
      can.calibers?.includes(rifle.caliber) || rifle.caliber === ".22 LR"
        ? { id: "calibre", state: "ok", tr: `Susturucu ${rifle.caliber} için uygun.`, en: `The suppressor takes ${rifle.caliber}.` }
        : { id: "calibre", state: "no", tr: `Bu susturucu ${rifle.caliber} için yapılmamış.`, en: `This suppressor is not made for ${rifle.caliber}.` },
    );
    if (!rifle.thread || !can.thread) {
      const who = !rifle.thread ? `${rifle.brand} ${rifle.name}` : `${can.brand} ${can.name}`;
      out.push({ id: "thread", state: "unknown", tr: `Namlu dişi bilinmiyor: ${who} için yayımlanmış değer bulunamadı.`, en: `Muzzle thread unknown: no published figure found for the ${who}.` });
    } else if (norm(rifle.thread) === norm(can.thread)) {
      out.push({ id: "thread", state: "ok", tr: `Namlu dişi uyuyor: ${rifle.thread}.`, en: `The muzzle thread matches: ${rifle.thread}.` });
    } else {
      out.push({ id: "thread", state: "no", tr: `Namlu dişi uymuyor: tüfek ${rifle.thread}, susturucu ${can.thread}. Bu iki ölçü için bir diş adaptörü gerekir.`, en: `The threads differ: rifle ${rifle.thread}, suppressor ${can.thread}. It takes a thread adapter between these two.` });
    }
  }
  if (scope.tubeMm && mount.tubeMm) {
    const mm = scope.tubeMm === 25.4 ? "25,4 mm (1 inç)" : `${scope.tubeMm} mm`;
    const ok = mount.tubeMm.includes(scope.tubeMm);
    out.push({ id: "tube", state: ok ? "ok" : "no", tr: ok ? `Halka çapı ${mm} olmalı.` : `Bu montajın ${mm} halkası yok.`, en: ok ? `Use ${mm.replace(",", ".").replace("inç", "inch")} rings.` : `This mount has no ${mm.replace(",", ".").replace("inç", "inch")} ring.` });
  }
  const lens = objectiveMm(scope.name);
  if (lens) {
    const gapCm = (mount.sightHeightIn - bellRadiusIn(lens) - BARREL_RADIUS_IN) * 2.54;
    const cm = Math.abs(gapCm).toFixed(1);
    out.push(
      gapCm > 0
        ? { id: "height", state: "ok", tr: `${lens} mm mercek namluya değmez, arada yaklaşık ${cm.replace(".", ",")} cm kalır.`, en: `The ${lens} mm lens clears the barrel by about ${cm} cm.` }
        : { id: "height", state: "no", tr: `${lens} mm mercek bu alçak montajda namluya dayanır. Yaklaşık ${cm.replace(".", ",")} cm daha yüksek halka gerekir.`, en: `The ${lens} mm lens touches the barrel on this low mount. It needs rings about ${cm} cm higher.` },
    );
  }
  if (level && scope.tubeMm) {
    const ok = scope.tubeMm === 25.4;
    out.push({ id: "level", state: ok ? "ok" : "no", tr: ok ? "Su terazisi dürbünün borusuna uyuyor." : `Su terazisi 1 inç boru için, bu dürbünün borusu ${scope.tubeMm} mm.`, en: ok ? "The bubble level fits the tube." : `The bubble level is for a 1 inch tube, this one is ${scope.tubeMm} mm.` });
  }
  return out;
}
