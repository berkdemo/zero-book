// Takes the picture of every range that its card and the loading screen show, straight from the game.
// node e2e/pictures.cjs [id ...] writes public/range/maps/<id>.webp, about 40 KB each.
const { open, run } = require("./lib.cjs");
const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const all = [...readFileSync(`${__dirname}/../src/data/maps.ts`, "utf8").matchAll(/ {4}id: "(\w+)",\n {4}status: "open"/g)].map((m) => m[1]);
const VIEW = { tunnel: [1.7, 1.75, 2.3, 0.1, -0.02], coast: [4, 3.2, -4, -0.5, -0.08], valley: null, club: [5.4, 2.1, 3.2, 0.42, -0.05] };
run(async () => {
  const out = `${__dirname}/../public/range/maps`;
  mkdirSync(out, { recursive: true });
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : all) {
    const { page, still, close } = await open("sandbox", { save: { mapId: id, quality: "high" }, width: 960, height: 600 });
    await still();
    const url = await page.evaluate(async (view) => {
      const w = window.__zb;
      const V = w.wide.position.constructor;
      if (view) w.scouting = { at: new V(view[0], view[1], view[2]), yaw: view[3], pitch: view[4], fov: 56 };
      else w.view = { ...w.view, scoped: false };
      for (let i = 0; i < 3; i++) {
        w.draw(performance.now());
        await new Promise((r) => setTimeout(r, 300));
      }
      w.draw(performance.now());
      const c = Object.assign(document.createElement("canvas"), { width: 720, height: 450 });
      c.getContext("2d").drawImage(w.renderer.domElement, 0, 0, 720, 450);
      return c.toDataURL("image/webp", 0.72);
    }, id in VIEW ? VIEW[id] : [1.5, 2, -6, 0.2, 0]);
    const data = Buffer.from(url.split(",")[1], "base64");
    writeFileSync(`${out}/${id}.webp`, data);
    console.log(`${id} ${Math.round(data.length / 1024)} KB`);
    await close();
  }
});
