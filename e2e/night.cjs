// Night on the range: lamp, digital night vision and thermal, each clearly different from the other.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, done } = await open("sandbox", { save: { timeOfDay: "night", night: { device: "", palette: "white", light: false, moon: "full" } } });
  await still();
  /** Mean brightness and the brightest patch inside the glass. */
  const look = (night) => page.evaluate(async (n) => {
    const w = window.__zb;
    w.setView({ ...w.view, scoped: true, timeOfDay: "night", night: n });
    // The range paints nothing while a part of it is still loading.
    while (!w.progress().ready) await new Promise((r) => setTimeout(r, 100));
    w.sensorAt = 0;
    w.draw();
    const c = document.createElement("canvas");
    c.width = c.height = 200;
    const g = c.getContext("2d");
    const s = Math.min(w.canvas.width, w.canvas.height) * 0.5;
    g.drawImage(w.canvas, (w.canvas.width - s) / 2, (w.canvas.height - s) / 2, s, s, 0, 0, 200, 200);
    const d = g.getImageData(0, 0, 200, 200).data;
    let sum = 0;
    let max = 0;
    for (let i = 0; i < d.length; i += 4) {
      sum += d[i + 1];
      max = Math.max(max, d[i + 1]);
    }
    return { mean: sum / 40000, max };
  }, night);
  const shot = async (name) => process.env.OUT && page.screenshot({ path: `${process.env.OUT}/night-${name}.png` });
  const digital = { kind: "digital", sensor: [1928, 1088], mag: [3.5, 14], detectM: 550, hz: null, focalMm: 50, pitchUm: null };
  const thermal = { kind: "thermal", sensor: [640, 512], mag: [3.3, 26.4], detectM: 2600, hz: 50, focalMm: 50, pitchUm: 12 };
  const dark = await look({ moon: 0, light: false, device: null, black: false });
  await shot("new");
  const full = await look({ moon: 1, light: false, device: null, black: false });
  await shot("full");
  const lamp = await look({ moon: 0, light: true, device: null, black: false });
  await shot("lamp");
  const nv = await look({ moon: 0, light: false, device: digital, black: false });
  await shot("nv");
  const heat = await look({ moon: 0, light: false, device: thermal, black: false });
  await shot("thermal");
  const cold = await look({ moon: 0, light: false, device: thermal, black: true });
  check("a new moon is darker than a full one", dark.mean < full.mean, { dark, full });
  check("the lamp lights the target", lamp.max > dark.max + 40, { lamp, dark });
  check("night vision shows the lane without a moon", nv.mean > dark.mean + 15, { nv, dark });
  check("the heat pad stands out in thermal", heat.max > 230 && heat.mean < 140, heat);
  check("black hot turns the picture round", cold.mean > heat.mean, { cold, heat });
  await done();
});
