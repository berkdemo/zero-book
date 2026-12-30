import { impactFromZero } from "../src/ballistics/solver";
import { defaultProfile } from "../src/data/defaults";
import { inchesToMeters } from "../src/ballistics/units";

const p = defaultProfile();
const load = { muzzleVelocityMps: p.muzzleVelocityMps, bc: p.bc, dragModel: p.dragModel };
const sight = inchesToMeters(p.sightHeightIn);
console.log(p.name, p.bulletWeightGr, p.muzzleVelocityMps, p.bc, p.dragModel, p.sightHeightIn);
for (const zero of [50, 100]) {
  for (const r of [25, 50, 100, 200, 300]) {
    const hit = impactFromZero({ load, sightHeightM: sight, zeroRangeM: zero }, r);
    console.log(`zero ${zero} m at ${r} m: ${(hit.yM * 100).toFixed(1)} cm`);
  }
}
