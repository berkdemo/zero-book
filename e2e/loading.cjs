// The loading screen, a file that never comes, and memory over map changes.
const { open, run } = require("./lib.cjs");
run(async () => {
  const part = process.argv[2] || "loading";
  if (part === "loading") {
    const { page, check, done } = await open("sandbox", { save: { mapId: "club", language: "en" } });
    // The page stands still while shaders build, so it keeps its own notes.
    await page.evaluate(() => {
      window.__seen = [];
      const s = document.querySelector(".loading-screen");
      new MutationObserver(() => s.hidden || window.__seen.push(s.innerText)).observe(s, { subtree: true, childList: true, characterData: true });
    });
    await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 300 });
    const seen = await page.evaluate(() => window.__seen);
    const shares = seen.map((t) => Number(/(\d+)%/.exec(t)?.[1])).filter(Number.isFinite);
    check("the percentage never falls", shares.length > 3 && shares.every((v, i) => !i || v >= shares[i - 1]), shares);
    check("both stages are named", seen.some((t) => /models and textures/.test(t)) && seen.some((t) => /graphics card/.test(t)), [...new Set(seen)].slice(-3));
    check("nothing is reported missing", !(await page.locator(".missing-note").count()));
    return done();
  }
  if (part === "missing") {
    const { page, check, done } = await open("home", { save: { mapId: "club", language: "en" } });
    await page.route(/bench|crate|chair|\/tex\/.*(rust|plank|wood)/i, (r) => r.abort());
    await page.evaluate(() => (location.hash = "#/sandbox"));
    await page.reload();
    await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500, timeout: 50000 });
    await page.waitForTimeout(800);
    check("a lost file is told and the range still opens", (await page.locator(".missing-note").count()) === 1, await page.evaluate(() => window.__zb.progress().failed));
    return done();
  }
  const { page, check, still, done } = await open("sandbox", { save: { mapId: "club", language: "en" } });
  await still();
  const visit = async (id) => {
    await page.evaluate((m) => { const w = window.__zb; w.setView({ ...w.view, mapId: m }); }, id);
    await page.waitForFunction(() => window.__zb.progress().ready, null, { polling: 200, timeout: 60000 });
    await page.waitForTimeout(400);
    return page.evaluate(() => { window.__zb.draw(); const m = window.__zb.renderer.info.memory; return [m.geometries, m.textures]; });
  };
  const rounds = [];
  for (let i = 0; i < 3; i++) { await visit("texas"); rounds.push(await visit("club")); }
  const [first, last] = [rounds[1], rounds.at(-1)];
  check("coming back to a map leaves nothing behind", last.every((v, i) => v <= first[i] * 1.05), rounds);
  await done();
});
