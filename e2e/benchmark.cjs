// The same five views on every range, for docs/performance.md. Counts hold on any machine; times belong to the card named in the output.
// node e2e/benchmark.cjs [preset] [map,map…]      OUT=file.json appends one line per range.
const { appendFileSync } = require("node:fs");
const { open, run } = require("./lib.cjs");
const preset = process.argv[2] || "high";
const only = process.argv[3]?.split(",");
/** Place on the firing line in metres, where to look, and whether through the glass. Every range has its bench at 0, 0. */
const PATH = [
  { name: "own eye", eye: "bare" },
  { name: "glass", eye: "glass" },
  { name: "along the line", at: [-7, 2, 5], yaw: -0.9, pitch: -0.05, fov: 60 },
  { name: "down the lane", at: [0, 2.4, 4], yaw: 0, pitch: -0.04, fov: 50 },
  { name: "from behind", at: [6, 4.5, 15], yaw: 0.35, pitch: -0.14, fov: 65 },
];
run(async () => {
  const maps = only ?? ["club", "texas", "wyoming", "appalachia", "arizona", "carpathia", "anatolia", "coast", "snow", "tunnel", "valley"];
  for (const mapId of maps) {
    const { page, still, close } = await open("sandbox", { width: 1280, height: 800, save: { quality: preset, mapId } });
    const t0 = Date.now();
    await still();
    const readyMs = Date.now() - t0;
    const row = await page.evaluate(async (path) => {
      const w = window.__zb;
      const views = [];
      const { scoped } = w.view;
      for (const v of path) {
        w.scouting = v.at ? { at: w.stage.position.clone().set(...v.at).applyMatrix4(w.stage.matrixWorld), yaw: v.yaw + w.stage.rotation.y, pitch: v.pitch, fov: v.fov } : null;
        w.setView({ ...w.view, scoped: v.eye === "glass" });
        for (let i = 0; i < 1; i++) w.draw();
        let calls = 0, triangles = 0;
        const from = performance.now();
        for (let i = 0; i < 2; i++) {
          w.draw();
          const r = w.report();
          calls += r.calls / 2;
          triangles += r.triangles / 2;
        }
        // Reading one pixel back makes the card finish, so the time holds the drawing and not only the asking.
        const gl = w.renderer.getContext();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        views.push({ name: v.name, calls: Math.round(calls), triangles: Math.round(triangles), ms: Math.round((performance.now() - from) / 2) });
      }
      w.scouting = null;
      w.setView({ ...w.view, scoped });
      const r = w.report();
      return { views, textures: r.textures, geometries: r.geometries, heapMb: r.heapMb, width: r.width, height: r.height, gpu: r.gpu };
    }, PATH);
    const line = JSON.stringify({ preset, mapId, readyMs, ...row });
    console.log(line);
    if (process.env.OUT) appendFileSync(process.env.OUT, `${line}\n`);
    await close();
  }
  process.exit(0);
});
