// Words on every button, link, field and list, at rest, under the pointer, pressed, with the keyboard's ring and switched off, in every theme: 4.5 to 1.
const { open, run } = require("./lib.cjs");
const PAGES = ["", "academy", "stages", "together", "progress", "maps", "rifle", "safe", "dope", "pistol", "paper", "settings", "help"];
const WHAT = "#app button, #app select, #app input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]):not([type=file]), #app textarea, #app summary, #app a";
const STATES = { rest: [], hover: ["hover"], focus: ["focus", "focus-visible"], pressed: ["hover", "active"] };
run(async () => {
  const { page, check, done } = await open("settings");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const weak = (off) => page.evaluate(([what, off]) => {
    const c = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    const read = (v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const over = (top, under, a = top[3]) => [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a));
    const light = (v) => { const [r, g, b] = v.map((n) => (n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const out = [];
    for (const n of document.querySelectorAll(what)) {
      if (!n.checkVisibility({ visibilityProperty: true }) || !(n.textContent.trim() || n.value)) continue;
      const chain = [];
      for (let p = n; p; p = p.parentElement) { const s = getComputedStyle(p); chain.unshift([read(s.backgroundColor), Number(s.opacity)]); }
      // The photograph behind a page counts as the colour under it; no button stands on it without a ground of its own.
      let back = [255, 255, 255];
      for (const [color, opacity] of chain) back = over(color, back, color[3] * opacity);
      const s = getComputedStyle(n), ink = read(s.color), see = chain.reduce((a, [, o]) => a * o, 1);
      const r = ratio(over(ink, back, ink[3] * see), back);
      if (r < 4.5) out.push(`${n.tagName.toLowerCase()}.${n.className || n.parentElement.className} "${(n.textContent.trim() || n.value).slice(0, 24)}" ${r.toFixed(2)}`);
      if (n.tagName === "SELECT" && !off) for (const o of [...n.options].slice(0, 1)) { const t = getComputedStyle(o), b = read(t.backgroundColor), q = ratio(read(t.color), b[3] ? over(b, back) : back); if (q < 4.5) out.push(`option in ${n.className} ${q.toFixed(2)}`); }
    }
    return [...new Set(out)];
  }, [WHAT, off]);
  const force = (ids, forcedPseudoClasses) => Promise.all(ids.map((nodeId) => cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses })));
  let seen = 0;
  for (const [theme, set] of [["light", {}], ["dark", { dark: true }], ["high contrast", { access: { contrast: true } }]].filter(([name]) => !process.argv[2] || name === process.argv[2])) {
    // The page writes its save on the way out, so the change goes in before it reads.
    await page.addInitScript((s) => localStorage.setItem("zerobook.v2", JSON.stringify({ ...JSON.parse(localStorage.getItem("zerobook.v2")), dark: false, access: {}, ...s })), set);
    await page.reload();
    await page.waitForSelector("#app button", { state: "attached" });
    await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
    const bad = [];
    for (const name of PAGES) {
      await page.evaluate((h) => (location.hash = `#/${h}`), name);
      await page.waitForTimeout(250);
      const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
      const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: WHAT });
      seen += nodeIds.length;
      for (const [state, forced] of Object.entries(STATES)) {
        await force(nodeIds, forced);
        for (const w of await weak(false)) bad.push(`${name || "home"}, ${state}: ${w}`);
      }
      await force(nodeIds, []);
      await page.evaluate((w) => document.querySelectorAll(w).forEach((n) => (n.disabled = true)), WHAT);
      for (const w of await weak(true)) bad.push(`${name || "home"}, off: ${w}`);
    }
    check(`every pair reads, ${theme}`, !bad.length, process.env.ALL ? bad : [bad.length, ...bad.slice(0, 12)]);
  }
  check("there was something to look at", seen > 300, seen);
  await done();
});
