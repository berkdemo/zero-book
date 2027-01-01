// Two clocks. How soon the title stands on a slow line (built files needed: npm run build), and how long the game takes from the finger to the shot.
const { spawn } = require("node:child_process");
const { open, run } = require("./lib.cjs");
const PORT = 4179;
run(async () => {
  const preview = spawn("node", ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", String(PORT)], { stdio: "ignore" });
  process.on("exit", () => preview.kill());
  await new Promise((r) => setTimeout(r, 1500));
  const slow = await open("home", { url: `http://127.0.0.1:${PORT}/` });
  const line = await slow.page.context().newCDPSession(slow.page);
  // An ordinary 4G phone line: 9 Mbit/s down, 170 ms there and back.
  await line.send("Network.setCacheDisabled", { cacheDisabled: true });
  await line.send("Network.emulateNetworkConditions", { offline: false, latency: 170, downloadThroughput: (9e6 / 8), uploadThroughput: 1.5e6 / 8 });
  const began = Date.now();
  await slow.page.reload();
  await slow.page.waitForFunction(() => document.querySelector(".title-menu button"), null, { polling: 100 });
  const title = Date.now() - began;
  slow.check(`the title stands in ${(title / 1000).toFixed(1)} s on a 4G line`, title < 5000 * (process.env.CI ? 2 : 1), title);
  await slow.close();

  const { page, check, still, done } = await open("sandbox", { save: { mapId: "club" } });
  await still();
  const waits = await page.evaluate(async () => {
    const nap = (ms) => new Promise((r) => setTimeout(r, ms));
    const times = { key: [], mouse: [] };
    const seed = () => JSON.parse(window.__zbShot() || "null")?.seed;
    const once = async (kind, down, up) => {
      while (document.body.classList.contains("flying")) await nap(20);
      const old = seed();
      down();
      await nap(620);
      const at = performance.now();
      up();
      while (seed() === old && performance.now() - at < 1500) await nap(1);
      if (seed() !== old) times[kind].push(performance.now() - at);
      await nap(900);
    };
    const key = (type) => () => window.dispatchEvent(new KeyboardEvent(type, { code: "Space", key: " ", bubbles: true }));
    const fire = [...document.querySelectorAll("button")].find((b) => b.textContent.trim().endsWith("Ateş"));
    const mouse = (type) => () => fire.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0 }));
    for (let i = 0; i < 4; i++) await once("key", key("keydown"), key("keyup"));
    for (let i = 0; i < 4; i++) await once("mouse", mouse("pointerdown"), mouse("pointerup"));
    return times;
  });
  for (const [kind, all] of Object.entries(waits)) {
    const mid = all.sort((a, b) => a - b)[Math.floor(all.length / 2)];
    check(`${kind}: ${mid?.toFixed(1)} ms from the finger to the shot (${all.length} shots)`, all.length >= 3 && mid < 50 * (process.env.CI ? 4 : 1), all);
  }
  await done();
});
