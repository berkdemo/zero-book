// The glass keeps its promises: the centred target stays put through the zoom, every spot of the view button works, holes cost no extra draws, and the camera by the target is honest about its delay.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, until, done } = await open("sandbox", { save: { mapId: "tunnel", quality: "low" } });
  await still();
  const off = await page.evaluate(() => {
    const w = window.__zb;
    w.setAim(0, 0, 0);
    const moa = [];
    for (let mag = 2; mag <= 7.01; mag += 0.5) {
      w.setMag(mag);
      w.draw();
      // Where the middle of the target lands beside the middle of the glass, as an angle.
      const at = w.targetInGlass();
      const shift = w.pointInGlass(w.env.active.localToWorld(w.env.paper.position.clone()).add({ x: 0.1, y: 0, z: 0 }));
      const pxPerM = Math.abs(shift.x - at.x) / 0.1;
      moa.push([mag, at.x, at.y, pxPerM]);
    }
    return moa;
  });
  const moved = off.map(([, x, y, k]) => (Math.hypot(x - off[0][1], y - off[0][2]) / k / w100()) );
  function w100() { return 0.0290888; }
  check("the target stays within 0.2 MOA from 2x to 7x", off.every((r) => r.every(Number.isFinite)) && Math.max(...moved) < 0.2, { off: off.slice(0, 2), moved });

  const button = page.locator('.round-btn[data-act="scope"]').first();
  const box = await button.boundingBox();
  const scoped = () => page.evaluate(() => window.__zb.view.scoped);
  const wrong = [];
  for (const fx of [0.12, 0.5, 0.88]) for (const fy of [0.12, 0.5, 0.88]) {
    const was = await scoped();
    const now = (await button.boundingBox()) ?? box;
    await page.mouse.click(now.x + now.width * fx, now.y + now.height * fy);
    await page.waitForTimeout(120);
    if ((await scoped()) === was) wrong.push([fx, fy]);
  }
  check("every spot of the view button takes one click", !wrong.length, { wrong, box });
  if (!(await scoped())) await page.keyboard.press("KeyC");

  const calls = () => page.evaluate(() => {
    const w = window.__zb;
    w.draw();
    return w.report().calls;
  });
  const count = async (n) => {
    await page.evaluate((n) => {
      const w = window.__zb;
      w.setView({ ...w.view, shots: Array.from({ length: n }, (_, i) => ({ xM: ((i % 10) - 5) * 0.03, yM: (Math.floor(i / 10) - 2) * 0.04 })) });
    }, n);
    return calls();
  };
  const [some, many] = [await count(8), await count(60)];
  check("sixty holes cost no more draws than eight", many <= some, [some, many]);

  await page.evaluate(() => (location.hash = "#/settings"));
  await page.evaluate(() => (location.hash = "#/sandbox"));
  await still();
  await page.keyboard.press("KeyO");
  await page.locator(".sheet-setup [role=switch]", { hasText: "Hedef kamerası" }).click();
  await page.keyboard.press("Escape");
  const camera = page.locator(".target-camera");
  check("the camera shows the clean sheet", (await until(async () => /0 delik/.test((await camera.locator("canvas").getAttribute("aria-label")) ?? ""))) && (await camera.isVisible()));
  check("and names its delay", /2 sn'de bir/.test(await camera.innerText()), await camera.innerText());
  await page.evaluate(() => window.__zb.setAim(0, 0, 0));
  await shoot();
  const [fired, on] = await page.evaluate(() => {
    const { shots, paperW, paperH } = window.__zb.view;
    return [shots.length, shots.filter((s) => Math.abs(s.xM) <= paperW / 2 && Math.abs(s.yM) <= paperH / 2).length];
  });
  check("the next picture shows what hit the paper", fired === 1 && (await until(async () => (await camera.locator("canvas").getAttribute("aria-label")) === `Kâğıtta ${on} delik`)), [fired, on]);
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/cam.png` });
  await page.evaluate(() => (location.hash = "#/settings"));
  await page.waitForTimeout(300);
  const drawn = await page.evaluate(async () => {
    const w = window.__zb;
    let n = 0;
    const was = w.render;
    w.render = () => void (n += 1);
    await new Promise((r) => setTimeout(r, 600));
    w.render = was;
    return n;
  });
  check("the range is not drawn behind another page", drawn === 0, drawn);
  await done();
});
