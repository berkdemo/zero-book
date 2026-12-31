// Weather on the club range, brass on the bench and the free camera.
const { open, run } = require("./lib.cjs");
const PNG = process.env.SHOTS;

/** Mean brightness of a patch of the picture, 0 to 255. */
const bright = (page, x, y, w, h) => page.evaluate(([x, y, w, h]) => {
  window.__zb.draw(performance.now() / 1000);
  const from = document.querySelector("#world");
  const k = from.width / from.clientWidth;
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const g = c.getContext("2d");
  g.drawImage(from, x * k, y * k, w * k, h * k, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
  return sum / (d.length / 4);
}, [x, y, w, h]);

run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { mapId: "club", weather: "snow", quality: "medium" } });
  page.setDefaultTimeout(8000);
  await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500, timeout: 40000 });
  await still();
  const air = await page.textContent(".wind-open");
  check("snow brings frost, with its minus sign", /^-\d+ °C/.test(air.trim()), air);
  await page.keyboard.press("KeyC");
  const white = await bright(page, 560, 420, 120, 60);
  check("the field is white", white > 150, white);
  for (let i = 0; i < 3; i++) await shoot(1000);
  await page.evaluate(() => { for (let i = 0; i < 20; i++) window.__zb.brass.tick(window.__zb.seconds() + i * 0.1, { x0: -0.85, x1: 0.85, z0: -0.36, z1: 1.04, topM: 0.82 }, 0.02); });
  const brass = await page.evaluate(() => ({ drawn: window.__zb.brass.mesh.count, at: window.__zb.brass.cases.map(({ c }) => [...c.at, c.rests]) }));
  check("each shot leaves a case that comes to rest", brass.drawn === 3 && brass.at.every((c) => c[3] && c[1] > 0.01), brass);

  await page.keyboard.press("Escape");
  await page.click("text=Serbest kamera");
  const seen = () => page.evaluate(() => { const s = window.__zb.scouting; return { x: s.at.x, y: s.at.y, z: s.at.z, yaw: s.yaw, fov: s.fov }; });
  const from = await seen();
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(700);
  await page.keyboard.up("KeyD");
  await page.mouse.move(500, 400);
  await page.mouse.wheel(0, -300);
  const to = await seen();
  check("the free camera walks and zooms", to.x > from.x + 0.5 && to.fov < from.fov, [from, to]);
  await page.evaluate(() => { Object.assign(window.__zb.scouting, { yaw: 0.9, pitch: -0.5, fov: 45 }); window.__zb.scouting.at.set(1.1, 1.35, 1.3); });
  await bright(page, 0, 0, 10, 10);
  await bright(page, 0, 0, 10, 10);
  if (PNG) await page.screenshot({ path: `${PNG}/photo.png` });
  const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("KeyP")]);
  check("a photo is saved", file.suggestedFilename().endsWith(".png"), file.suggestedFilename());
  await page.keyboard.press("Escape");
  check("Escape goes back to the rifle", (await page.evaluate(() => window.__zb.scouting)) === null && !(await page.$(".scout-bar")));

  // The same place without snow, from the menu.
  await page.click(".wind-open");
  await page.selectOption(".sheet-body label:has-text('Hava') select >> nth=0", "overcast");
  await page.keyboard.press("Escape");
  const warm = await page.textContent(".wind-open");
  check("overcast is warmer again", /^\d+ °C/.test(warm.trim()), warm);
  const green = await bright(page, 560, 420, 120, 60);
  check("the snow is gone", green < white - 30, [white, green]);
  await done();
});
