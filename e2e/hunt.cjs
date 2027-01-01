// A whole hunt on the valley: start, look, shoot through the lungs, follow the blood, finish.
const { open, run } = require("./lib.cjs");
run(async () => {
  const kind = process.env.SPECIES || "Karaca";
  const { page, check, still, done } = await open("sandbox", { save: { mapId: "valley", valley: { stand: "grass", target: require("../src/data/valleyTargets.json").find((t) => t.stand === "grass").id }, quality: process.env.Q || "low", timeOfDay: process.env.TIME || "midday" } });
  await still();
  const shot = async (name) => {
    if (!process.env.OUT) return;
    await page.evaluate(() => window.__zb.draw());
    await page.screenshot({ path: `${process.env.OUT}/hunt-${name}.png` });
  };
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().endsWith("Harita")).click());
  await page.getByRole("button", { name: `Av: ${kind}` }).click();
  await page.waitForFunction(() => window.__hunt, null, { timeout: 12000 });
  check("hoof prints lead somewhere", await page.evaluate(() => window.__hunt.hunt.trail.length > 100));
  await page.waitForFunction(() => window.__zb.scouting, null, { timeout: 60000 });
  // Bring the animal into the open, side on, and look at it.
  await page.evaluate(() => {
    const { hunt, me } = window.__hunt;
    hunt.wind = { x: 0, z: 0.1 };
    const a = Math.atan2(hunt.it.x - me.x, hunt.it.z - me.z);
    const d = 90;
    me.x = hunt.it.x - Math.sin(a) * d;
    me.z = hunt.it.z - Math.cos(a) * d;
    hunt.it.heading = a + Math.PI / 2;
    hunt.it.graze = 0;
    hunt.tick = () => {};
    me.stance = "kneel";
  });
  await page.keyboard.press("KeyC");
  await page.waitForTimeout(1500);
  const aim = () => page.evaluate(() => {
    const { hunt, aim } = window.__hunt;
    const w = window.__zb;
    const it = hunt.it;
    const eye = w.scouting.at;
    // Just behind the front leg, a third of the way up.
    const tall = { roe: 0.68, stag: 1.19, boar: 0.8 }[hunt.species];
    const z = 0.15 * (tall / 0.68);
    const x = it.x + Math.sin(it.heading) * z;
    const zz = it.z + Math.cos(it.heading) * z;
    const y = hunt.land.height(it.x, it.z) + tall * 0.72;
    aim(Math.atan2(-(x - eye.x), -(zz - eye.z)), Math.atan2(y - eye.y, Math.hypot(x - eye.x, zz - eye.z)));
    window.__hunt.scope(true);
  });
  // The eye is still going down to the knee on a slow machine. Aim again until it stands still.
  const eye = () => page.evaluate(() => Object.values(window.__zb.scouting.at).slice(0, 3).join());
  for (let i = 0, was = ""; i < 40; i++) {
    await aim();
    await page.waitForTimeout(300);
    const now = await eye();
    if (now === was) break;
    was = now;
  }
  await shot("aim");
  await page.keyboard.press("Space");
  for (let i = 0; i < 60 && !(await page.evaluate(() => window.__hunt.hunt.hits.length)); i++) await page.waitForTimeout(110);
  await shot("hit");
  const hit = await page.evaluate(() => window.__hunt.hunt.hits.map((h) => h.zone));
  check("the shot goes through the chest", ["lungs", "heart"].includes(hit[0]), hit);
  await page.evaluate(() => {
    delete window.__hunt.hunt.tick;
    window.__hunt.scope(false);
  });
  await page.waitForFunction(() => window.__hunt.hunt.state === "dead" && window.__hunt.hunt.it.fall > 0.95, null, { timeout: 40000 });
  check("it leaves a blood trail", await page.evaluate(() => window.__hunt.hunt.trail.filter((d) => d.kind === "bright").length > 15));
  await page.evaluate(() => {
    const { hunt, me, aim } = window.__hunt;
    const drops = hunt.trail.filter((d) => d.kind === "bright");
    const d = drops[Math.floor(drops.length / 2)];
    me.x = d.x;
    me.z = d.z + 2.4;
    aim(0, -0.6);
  });
  await page.waitForTimeout(900);
  await shot("trail");
  check("the blood is read out", /Parlak kırmızı/.test(await page.locator(".hunt-bar span").textContent()), await page.locator(".hunt-bar span").textContent());
  await page.evaluate(() => {
    const { hunt, me, aim } = window.__hunt;
    me.x = hunt.it.x + 5.5;
    me.z = hunt.it.z;
    me.stance = "stand";
    aim(Math.PI / 2, -0.22);
  });
  await page.waitForTimeout(700);
  await shot("down");
  await page.evaluate(() => (window.__hunt.me.x = window.__hunt.hunt.it.x + 3));
  await page.locator(".hunt-card").waitFor();
  check("the card names the hit", /Akciğer|Kalp/.test(await page.locator(".hunt-card").innerText()));
  await page.locator(".hunt-card").getByText("Bitir").click();
  check("the range comes back", (await page.locator(".hunt-ink").count()) === 0 && !(await page.evaluate(() => window.__zb.scouting)));
  await done();
});
