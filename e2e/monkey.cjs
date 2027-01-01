// Presses keys, clicks and changes pages at random. Any page error fails it. SEED repeats a run, SECONDS sets its length.
const { open, run } = require("./lib.cjs");
const seed = Number(process.env.SEED || Date.now() % 100000);
let s = seed;
const roll = (n) => ((s = (s * 1103515245 + 12345) % 2147483648), Math.floor((s / 2147483648) * n));
const KEYS = "Space ShiftLeft KeyR KeyC KeyV KeyW KeyS KeyA KeyD KeyQ KeyE KeyX KeyZ KeyT KeyY KeyF KeyG KeyK KeyB KeyO KeyN KeyL KeyM KeyJ KeyU KeyH KeyP ArrowUp ArrowDown ArrowLeft ArrowRight Escape Enter Tab".split(" ");
const PAGES = ["", "sandbox", "academy", "stages", "pistol", "together", "progress", "rifle", "safe", "dope", "settings", "paper", "stage/skill-check", "nowhere"];
run(async () => {
  const { page, check, done } = await open("sandbox", { save: { mapId: "club" }, width: 960, height: 600 });
  console.log(`seed ${seed}`);
  // Software drawing would eat the whole minute.
  await page.addInitScript(() => setInterval(() => { const w = window.__zb; if (w && !w.quiet) { w.quiet = true; const draw = w.render.bind(w); let n = 0; w.render = (...a) => (n++ % 40 ? undefined : draw(...a)); } }, 200));
  await page.reload();
  const end = Date.now() + Number(process.env.SECONDS || 45) * 1000;
  let steps = 0;
  const last = [];
  while (Date.now() < end) {
    const what = roll(10);
    let did = "";
    if (what < 5) await page.keyboard.press((did = KEYS[roll(KEYS.length)]), { delay: roll(60) });
    else if (what < 9) {
      did = await page.evaluate((r) => {
        const all = [...document.querySelectorAll("button, select, input, summary")].filter((e) => e.offsetParent && !e.disabled && e.type !== "file");
        const e = all[Math.floor(r * all.length)];
        if (!e) return "nothing";
        if (e.tagName === "SELECT") { e.selectedIndex = Math.floor(r * 7919) % e.options.length; e.dispatchEvent(new Event("change", { bubbles: true })); }
        else if (e.type === "range") { e.value = String(Number(e.min) + r * (Number(e.max) - Number(e.min))); for (const t of ["input", "change"]) e.dispatchEvent(new Event(t, { bubbles: true })); }
        else if (e.tagName === "INPUT" && e.type !== "checkbox") { e.value = ["", "-1", "abc", "1e9", "2,5"][Math.floor(r * 7919) % 5]; for (const t of ["input", "change"]) e.dispatchEvent(new Event(t, { bubbles: true })); }
        else e.click();
        return `${e.tagName} ${e.name || e.textContent.trim().slice(0, 30)}`;
      }, roll(100000) / 100000).catch(() => "page moved");
    } else await page.evaluate((p) => (location.hash = `#/${p}`), (did = PAGES[roll(PAGES.length)]));
    last.push(did);
    steps++;
  }
  console.log(`${steps} steps, last: ${last.slice(-8).join(" > ")}`);
  await page.evaluate(() => (location.hash = "#/settings"));
  check("the app still answers", await page.locator(".settings-find").isVisible());
  check("the save still opens", await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).version === 2 && !localStorage.getItem("zerobook.v2.unreadable")));
  await done();
});
