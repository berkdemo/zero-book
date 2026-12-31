// The whole trade in one sitting: a lesson, a group, the turret turned by what the group says, the zero written down.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, done } = await open("lesson/confirm", { save: { mapId: "club" } });
  await still();
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")));
  const press = (name) => page.evaluate((n) => [...document.querySelectorAll("button")].find((b) => b.offsetParent && b.textContent.trim().endsWith(n))?.click(), name);
  const last = async () => JSON.parse(await page.evaluate(() => window.__zbShot()));
  /** Middle of five shots, measured from where the reticle stood, so the hold does not matter. */
  let newest;
  const group = async () => {
    const seen = [];
    for (let i = 0; i < 9 && seen.length < 5; i++) {
      await shoot(500);
      const s = await last();
      if (s && s.seed !== newest) {
        seen.push(s);
        newest = s.seed;
      }
    }
    return { n: seen.length, yM: seen.reduce((a, s) => a + s.hit.yM - s.aimM.yM, 0) / seen.length };
  };
  const before = await group();
  check("five shots make a group", before.n === 5, before);
  // Ten clicks up are 5 MOA: 14.5 cm at 100 m.
  const plus = page.locator("button", { hasText: /^\+$/ }).first();
  for (let i = 0; i < 10; i++) await plus.evaluate((b) => {
    b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
    b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
  });
  const after = await group();
  check("ten clicks up lift the group by 14.5 cm", Math.abs(after.yM - before.yM - 0.1454) < 0.02, [before, after]);
  await page.keyboard.press("KeyJ");
  await page.waitForTimeout(400);
  await press("Bu sıfırı kaydet");
  await page.waitForTimeout(400);
  const { dope } = await save();
  check("the zero is in the book, with rifle, load and distance", dope.length === 1 && dope[0].zeroDistanceM === 100 && dope[0].confirmed && /55 gr/.test(dope[0].ammo), dope);
  const again = await group();
  check("the caps read nothing and the rifle shoots where it was set", (await page.evaluate(() => [...document.body.innerText.matchAll(/(-?\d+) tık · /g)].map((m) => m[0]).join())).startsWith("0 tık"), "dial");
  check("the new zero holds", Math.abs(again.yM) < 0.03, again);
  await done();
});
