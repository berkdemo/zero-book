// Backlog phase 0, the parts a browser can measure on the range itself.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, done } = await open("sandbox", { save: { mapId: "club", quality: "low", language: "en" } });
  const said = () => page.evaluate(() => document.body.innerText);
  const bad = [];
  page.on("request", (r) => new URL(r.url()).hostname !== "127.0.0.1" && r.url().startsWith("http") && bad.push(r.url()));
  await still();
  const rounds = async () => Number(/(\d+) \/ \d+ rounds/.exec(await said())?.[1]);
  const cam = () => page.evaluate(() => { const w = window.__zb; return { yaw: w.aimYaw, pitch: w.aimPitch, cant: w.aimCantDeg }; });

  // 62, 63: short presses all count, a held key does not repeat.
  const before = await rounds();
  await page.keyboard.down("Space");
  for (let i = 0; i < 6; i++) await page.keyboard.down("Space");
  await page.keyboard.up("Space");
  await page.waitForTimeout(900);
  check("a held key fires once", (await rounds()) === before - 1, await rounds());

  // 64: losing the window lets go of the trigger without a shot.
  const held = await rounds();
  await page.keyboard.down("Space");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.keyboard.up("Space");
  await page.waitForTimeout(500);
  check("losing the window does not fire", (await rounds()) === held, await rounds());

  // 73: the turrets do not move the camera.
  const a = await cam();
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowUp");
  const b = await cam();
  check("ten clicks leave the view alone", Math.abs(a.yaw - b.yaw) < 0.004 && Math.abs(a.pitch - b.pitch) < 0.004, [a, b]);

  // 66: V and back keeps the aim.
  await page.keyboard.press("KeyV");
  await page.waitForTimeout(300);
  const c = await cam();
  check("changing the view keeps the aim within half a degree", Math.hypot(b.yaw - c.yaw, b.pitch - c.pitch) < 0.0087, [b, c]);
  for (let i = 0; i < 3; i++) await page.keyboard.press("KeyV");

  // 70: the wheel zooms and does not scroll.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  check("the wheel does not scroll the page", (await page.evaluate(() => scrollY)) === 0);

  // 72: turret buttons stay outside the glass.
  for (const [w, h] of [[1280, 720], [1920, 1080], [3440, 1440]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(150);
    const over = await page.evaluate(() => {
      const g = document.querySelector("#world").getBoundingClientRect();
      const r = Math.min(g.width, g.height) * 0.4, x = g.left + g.width / 2, y = g.top + g.height / 2;
      return [...document.querySelectorAll(".turret-col, .coach:not(.collapsed)")].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).filter((b) => b.width && Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom)) < r * 0.95).length;
    });
    check(`turrets clear of the glass at ${w}x${h}`, over === 0, over);
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  // 90: the graphics card drops the picture and gives it back. The group stays.
  const kept = await rounds();
  const back = await page.evaluate(async () => {
    const gl = window.__zb.canvas.getContext("webgl2");
    const ext = gl.getExtension("WEBGL_lose_context");
    ext.loseContext();
    await new Promise((r) => setTimeout(r, 300));
    const lost = gl.isContextLost();
    ext.restoreContext();
    await new Promise((r) => setTimeout(r, 1200));
    const w = window.__zb;
    w.draw();
    const px = new Uint8Array(4 * 400);
    let sum = 0;
    const g = w.canvas.getContext("webgl2");
    for (const y of [0.3, 0.5, 0.7]) { g.readPixels(20, Math.floor(w.canvas.height * y), 400, 1, g.RGBA, g.UNSIGNED_BYTE, px); sum += px.filter((v, i) => i % 4 < 3 && v > 40).length; }
    return { lost, after: g.isContextLost(), sum };
  });
  check("the picture comes back after a lost context", back.lost && !back.after && back.sum > 300, back);
  check("the group survives it", (await rounds()) === kept, await rounds());

  // 78, 80: in and out of the range, by the browser's own buttons, with no listener left behind.
  await page.evaluate(() => {
    window.__n = 0;
    for (const t of [window, document]) {
      const add = t.addEventListener.bind(t), off = t.removeEventListener.bind(t);
      t.addEventListener = (...p) => { window.__n++; add(...p); };
      t.removeEventListener = (...p) => { window.__n--; off(...p); };
    }
    location.hash = "#/dope";
  });
  await page.waitForTimeout(200);
  await page.goBack();
  await page.waitForTimeout(300);
  check("Back returns to the range", (await page.evaluate(() => location.hash)) === "#/sandbox");
  await page.goForward();
  await page.waitForTimeout(200);
  check("Forward goes on to the logbook", (await page.evaluate(() => location.hash)) === "#/dope");
  const n = await page.evaluate(() => window.__n);
  for (let i = 0; i < 4; i++) {
    await page.goBack();
    await page.waitForTimeout(250);
    await page.goForward();
    await page.waitForTimeout(250);
  }
  const left = (await page.evaluate(() => window.__n)) - n;
  check("coming and going leaves no listeners", left === 0, left);
  check("nothing is fetched from outside", !bad.length, bad.slice(0, 3));
  await done();
});
