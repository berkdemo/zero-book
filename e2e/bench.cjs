// Small things at the bench that a unit test cannot see: the bag under the stock, the things on the next table, the sun on its way to dusk.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, done } = await open("sandbox", { save: { mapId: "club", quality: "medium" }, width: 900, height: 600 });
  await still();
  const bag = () => page.evaluate(() => {
    const b = window.__zb.life.rearBag;
    b.geometry.computeBoundingBox();
    const { min, max } = b.geometry.boundingBox;
    return { shown: b.visible, high: max.y - min.y };
  });
  /** Two seconds of the hand, without drawing each step. */
  const pass = (holding) => page.evaluate((holding) => {
    const life = window.__zb.life;
    for (let i = 0; i < 40; i++) life.squeezeBag({ breath: 0, holding, trigger: 0 }, 0.05);
  }, holding);
  const shot = async (name, at, to, fov) => {
    if (!process.env.OUT) return;
    const url = await page.evaluate(([at, to, fov]) => {
      const w = window.__zb, c = w.wide.clone();
      Object.assign(c, { fov, aspect: 1.5 });
      c.updateProjectionMatrix();
      c.position.set(...at);
      c.lookAt(...to);
      c.updateMatrixWorld(true);
      w.renderer.setRenderTarget(null);
      w.renderer.setScissorTest(false);
      w.renderer.setViewport(0, 0, 900, 600);
      w.renderer.render(w.scene, c);
      return w.renderer.domElement.toDataURL("image/png");
    }, [at, to, fov]);
    require("node:fs").writeFileSync(`${process.env.OUT}/${name}.png`, Buffer.from(url.split(",")[1], "base64"));
  };
  await page.evaluate(() => (window.__zb.view.laneView = window.__zb.view.sideView = true));
  await page.evaluate(() => window.__zb.draw());
  await pass(false);
  const rest = await bag();
  await shot("bag-rest", [-0.9, 1.15, 0.9], [0, 0.95, 0.5], 30);
  await pass(true);
  const held = await bag();
  await shot("bag-held", [-0.9, 1.15, 0.9], [0, 0.95, 0.5], 30);
  check("the bag under the stock rises when the hand closes on it", rest.shown && held.high > rest.high * 1.03, { rest, held });
  await shot("table", [-1.75, 1.75, -2.35], [-2.9, 0.85, 0.3], 40);

  await page.keyboard.press("o");
  const pick = page.locator('select[aria-label="Öğleden akşama geçiş"]');
  check("the way to dusk is in the settings of the range", await pick.count() === 1);
  await pick.selectOption("5");
  const share = () => page.evaluate(() => window.__zb.view.dusk);
  await page.waitForFunction(() => window.__zb.view.dusk > 0, null, { timeout: 20000 }).catch(() => 0);
  const early = await share();
  await page.waitForTimeout(2500);
  check("the sun is under way", early > 0 && (await share()) > early, [early, await share()]);
  await done();
});
