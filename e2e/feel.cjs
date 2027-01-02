// Weight and order: the shake after a blast, the stop at a hit, readings that leave, an early press that counts, sizes in metres.
const { open, run, swing } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, until, done } = await open("sandbox", { save: { mapId: "club", guided: false, quality: "medium" } });
  await still();
  const world = (ask) => page.evaluate(ask);

  // Sizes first, while nothing moves. Metres against the real thing. The people come last.
  const heads = () => world(() => {
    let n = 0;
    window.__zb.life.group.traverse((o) => o.isBone && o.name.endsWith("Head") && (n += 1));
    return n;
  });
  await until(async () => (await heads()) >= 4);
  const size = await world(() => {
    const w = window.__zb;
    w.draw();
    const cars = Object.fromEntries(Object.entries(w.life.sizes).map(([k, v]) => [k, v.map((m) => +m.toFixed(2))]));
    const heads = [];
    w.life.group.traverse((n) => n.isBone && n.name.endsWith("Head") && heads.push(+n.getWorldPosition(w.wide.position.clone()).y.toFixed(2)));
    const eye = w.wide.getWorldPosition(w.wide.position.clone()).y;
    return { cars, heads, eye };
  });
  console.log("sizes", JSON.stringify(size));
  const cars = Object.entries(size.cars).filter(([name]) => ["pickup-truck", "suv", "estate-car"].includes(name));
  for (const [name, [x, y, z]] of cars) check(`${name} is as long and as high as a real one`, Math.max(x, z) > 4.1 && Math.max(x, z) < 6.2 && y > 1.35 && y < 2.15, [x, y, z]);
  check("whoever stands has the head of a man 1.6 to 1.9 m tall", size.heads.some((y) => y > 1.45 && y < 1.75) && size.heads.every((y) => y < 1.78), size.heads);
  check("the cars are there", cars.length === 3, size.cars);

  // Readings leave after two seconds, wind and rounds stay, the free mouse brings all of them back.
  const seen = () => page.evaluate(() => Object.fromEntries([".wind-card", ".ammo-card", ".turret", ".side-slider.zoom", ".compass", ".stage-bar"].map((s) => [s, Number(getComputedStyle(document.querySelector(s)).opacity) > 0.05])));
  check("only wind and rounds stay", await until(async () => Object.values(await seen()).filter(Boolean).length === 2), await seen());
  const rest = await seen();
  check("and those are wind and rounds", rest[".wind-card"] && rest[".ammo-card"], rest);
  await page.keyboard.press("ArrowUp");
  check("a click of the turret shows the turret", await until(async () => (await seen())[".turret"]), await seen());
  await page.mouse.move(300, 300);
  await page.mouse.move(340, 320);
  check("the free mouse brings everything back", await until(async () => Object.values(await seen()).every(Boolean)), await seen());

  // A hit holds the picture for a moment, a miss does not. The shake is gone within about a second.
  await world(() => {
    const w = window.__zb;
    window.__felt = { stops: [], most: 0 };
    const struck = w.struck.bind(w);
    w.struck = (k) => (window.__felt.stops.push(k), struck(k));
    const add = w.trauma.add.bind(w.trauma);
    w.trauma.add = (v) => (add(v), (window.__felt.most = Math.max(window.__felt.most, w.trauma.value)));
  });
  await shoot();
  const first = await world(() => window.__felt);
  check("the blast shakes the camera", first.most >= 0.29, first);
  // The hand sways, so a shot now and then goes past. Three tries.
  for (let n = 0; n < 3 && !(await world(() => window.__felt.stops.length)); n++) {
    await swing(page, 100);
    await shoot();
  }
  const hit = await world(() => window.__felt);
  check("a hit stops the picture", hit.stops.length > 0 && hit.stops.every((k) => ["light", "normal", "heavy"].includes(k)), hit);
  const calm = await world(() => {
    const w = window.__zb;
    w.trauma.tick(1);
    return [w.trauma.value, w.trauma.shake(1)];
  });
  check("after a second nothing shakes", calm[0] === 0 && calm[1].every((v) => v === 0), calm);

  // Switched off means off.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await still();
  check("less movement takes shake and stop away", await until(() => world(() => window.__zb.view.effects?.shake === 0 && window.__zb.view.effects?.stop === false)), await world(() => window.__zb.view.effects));

  const costs = await world(() => {
    const w = window.__zb;
    w.render = w.draw;
    const m = w.measure.bind(w);
    w.measure = () => m(1);
    const out = w.costs();
    w.measure = m;
    return out;
  });
  check("the dearest parts are named with their time", costs.length >= 3 && costs.every((c, i) => c.ms >= 0 && (!i || c.ms <= costs[i - 1].ms)), costs);
  console.log("costs", JSON.stringify(costs.map((c) => [c.part, Math.round(c.ms)])));
  await done();
});
