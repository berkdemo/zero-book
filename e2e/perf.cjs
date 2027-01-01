// How much work one picture is, per preset. Software drawing says nothing about frame rate, but draw calls, triangles,
// shader look-ups and script time do not depend on the graphics card.
// node e2e/perf.cjs [preset] [bare|glass] [map]
const { open, run } = require("./lib.cjs");
const preset = process.argv[2] || "high";
const bare = process.argv[3] === "bare";
const map = process.argv[4] || "texas";
/** Calls and triangles (millions) allowed on average, 10 % above what was measured when they were set. */
const LIST = { low: 300, high: 1200 };
const BUDGET = { low: [190, 1.15], medium: [320, 2], high: [345, 2.8] };
run(async () => {
  const { page, check, still, done } = await open("sandbox", { width: 900, height: 600, save: { quality: preset, mapId: map } });
  const t0 = Date.now();
  await still();
  const loadMs = Date.now() - t0;
  if (bare) await page.keyboard.press("KeyC");
  await page.waitForTimeout(500);
  const cdp = await page.context().newCDPSession(page);
  const first = await page.evaluate(() => {
    const from = performance.now();
    window.__zb.draw();
    return performance.now() - from;
  });
  await page.evaluate(() => { for (let i = 0; i < 3; i++) window.__zb.draw(); });
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
  await cdp.send("Profiler.start");
  const seen = await page.evaluate(() => {
    const w = window.__zb;
    const n = 6;
    let calls = 0;
    let triangles = 0;
    for (let i = 0; i < n; i++) {
      w.draw();
      const r = w.report();
      calls += r.calls / n;
      triangles += r.triangles / n / 1e6;
    }
    return { n, calls: Math.round(calls), triangles: Number(triangles.toFixed(2)), programs: w.renderer.info.programs.length };
  });
  const { profile } = await cdp.send("Profiler.stop");
  const self = new Map();
  const dt = new Map(profile.nodes.map((node) => [node.id, 0]));
  profile.samples.forEach((id, i) => dt.set(id, dt.get(id) + profile.timeDeltas[i] / 1000 / seen.n));
  let script = 0;
  for (const node of profile.nodes) {
    const name = node.callFrame.functionName || "?";
    if (/^\((idle|root|garbage)/.test(name)) continue;
    const ms = dt.get(node.id);
    self.set(name, (self.get(name) ?? 0) + ms);
    // Time inside the graphics driver belongs to software drawing here.
    if (node.callFrame.url) script += ms;
  }
  const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v.toFixed(1)}`);
  const lookups = ["getParameters", "getProgramCacheKey", "getProgram", "onBeforeCompile", "acquireProgram"].reduce((sum, k) => sum + (self.get(k) ?? 0), 0);
  console.log(JSON.stringify({ preset, bare, loadMs, firstMs: Math.round(first), ...seen, scriptMs: Number(script.toFixed(1)), lookupMs: Number(lookups.toFixed(1)) }));
  if (process.env.TOP) console.log(top.join(" · "));
  // The backlog's own limit for the club range.
  if (map === "club" && LIST[preset]) check(`${preset} on the club range stays under ${LIST[preset]} calls`, seen.calls <= LIST[preset], seen.calls);
  const limit = map === "club" ? null : BUDGET[`${preset}${bare ? "-bare" : ""}`];
  if (limit) check(`${preset}${bare ? " bare eye" : ""} stays in budget`, seen.calls <= limit[0] && seen.triangles <= limit[1], { seen, limit });
  await done();
});
