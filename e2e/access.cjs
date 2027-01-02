// Can it be played without a mouse, without full colour, with a screen reader? Needs axe-core beside Playwright (NODE_PATH); it is not a project dependency.
const { readFileSync } = require("node:fs");
const { open, run } = require("./lib.cjs");
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PAGES = ["", "academy", "stages", "together", "progress", "maps", "rifle", "dope", "pistol", "paper", "settings", "help", "workbook/review", "no-such-page"];
const PARTS = (process.argv[2] ?? "axe scale keys pad options").split(" ");

/** A standard gamepad the page believes in. */
const PAD = () => {
  const pad = { id: "Xbox Wireless Controller (STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  window.__pad = pad;
  navigator.getGamepads = () => [pad];
};

run(async () => {
  const parts = {
    async axe() {
      const { page, check, still, done } = await open("settings");
      const scan = async (name) => {
        if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ content: AXE });
        const found = await page.evaluate(async () => {
          // A window that is still fading in has the contrast of glass. What counts is how it stands.
          for (const moving of document.getAnimations()) if (moving.effect?.getComputedTiming().endTime !== Infinity) moving.finish();
          const r = await window.axe.run(document, { resultTypes: ["violations"], runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
          return r.violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} ${v.id === "color-contrast" ? (/contrast of [\d.]+/.exec(n.failureSummary) ?? [""])[0] : ""}`).join(" | ")} (${v.nodes.length})`);
        });
        check(`nothing serious on ${name}`, !found.length, found);
      };
      for (const [theme, set] of [["light", {}], ["dark", { dark: true }], ["high contrast", { access: { contrast: true } }]]) {
        await page.evaluate((s) => {
          const save = JSON.parse(localStorage.getItem("zerobook.v2"));
          localStorage.setItem("zerobook.v2", JSON.stringify({ ...save, dark: false, access: {}, ...s }));
        }, set);
        // The page writes its save on the way out, so the change goes in again before it reads.
        await page.addInitScript((s) => {
          const save = JSON.parse(localStorage.getItem("zerobook.v2"));
          localStorage.setItem("zerobook.v2", JSON.stringify({ ...save, dark: false, access: {}, ...s }));
        }, set);
        await page.reload();
        for (const name of PAGES) {
          await page.evaluate((h) => (location.hash = `#/${h}`), name);
          await page.waitForTimeout(300);
          await scan(`${name || "home"}, ${theme}`);
        }
      }
      await page.evaluate(() => (location.hash = "#/sandbox"));
      await still();
      await scan("the range");
      for (const key of ["Escape", "KeyK", "KeyB", "KeyO", "KeyT"]) {
        await page.keyboard.press(key);
        await scan(`the panel of ${key}`);
        await page.keyboard.press("Escape");
      }
      return done;
    },
    async scale() {
      const { page, check, done } = await open("settings");
      for (const scale of [0.9, 1.25, 1.5]) {
        await page.locator("label", { hasText: "Arayüz boyu" }).locator("select").selectOption(String(scale));
        for (const [width, height] of [[1280, 720], [1440, 900]]) {
          await page.setViewportSize({ width, height });
          const bad = [];
          for (const name of PAGES) {
            await page.evaluate((h) => (location.hash = `#/${h}`), name);
            await page.waitForTimeout(150);
            const r = await page.evaluate(() => {
              const inScroll = (n) => { for (let p = n.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
              const all = [...document.querySelectorAll("#app button, #app select, #app input, #app a")].filter((b) => b.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
              const out = all.filter((b) => { const q = b.getBoundingClientRect(); return q.width && !inScroll(b) && (q.left < -1 || q.right > innerWidth + 1); });
              // What lies below the window has to be reachable by scrolling.
              const lost = all.filter((b) => { b.scrollIntoView({ block: "center" }); const q = b.getBoundingClientRect(); return q.width && (q.bottom < 0 || q.top > innerHeight); });
              scrollTo(0, 0);
              return [document.documentElement.scrollWidth > innerWidth + 1 ? "wider than the window" : "", ...[...out, ...lost].slice(0, 3).map((b) => b.textContent.trim().slice(0, 30) || b.className)].filter(Boolean);
            });
            if (r.length) bad.push([name || "home", r]);
          }
          check(`size ${scale} at ${width}x${height}`, !bad.length, bad);
        }
        await page.evaluate(() => (location.hash = "#/settings"));
        await page.waitForTimeout(150);
      }
      return done;
    },
    async keys() {
      const { page, check, still, until, done } = await open("", { fresh: true });
      // A first visit, start to zero, with the keyboard alone.
      await still();
      check("a first visit stands on the range", await page.evaluate(() => location.hash) === "#/sandbox");
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press("KeyW");
        await page.keyboard.down("Space");
        await page.waitForTimeout(600);
        await page.keyboard.up("Space");
        await until(() => page.evaluate((n) => JSON.parse(localStorage.getItem("zerobook.v2") ?? "{}").roundsFired >= n, i + 1));
        await page.waitForTimeout(900);
      }
      check("two shots from the keyboard", await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).roundsFired) >= 2);
      await page.keyboard.press("Escape");
      const inside = () => page.evaluate(() => Boolean(document.activeElement?.closest(".sheet-pause")));
      check("the pause panel takes the focus", await inside());
      let kept = true;
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press("Tab");
        kept = kept && (await inside());
      }
      check("Tab stays in the panel", kept);
      await page.keyboard.press("Shift+Tab");
      check("and backwards", await inside());
      await page.keyboard.press("Escape");
      check("Esc closes it", await page.locator(".sheet").count() === 0);
      // A button that opens a panel has the focus again when it closes.
      await page.evaluate(() => document.querySelector("[data-act=setup]").focus());
      await page.keyboard.press("Enter");
      check("Enter opens a panel from its button", await page.locator(".sheet-setup").count() === 1);
      await page.keyboard.press("Escape");
      check("the focus goes back to the button", await page.evaluate(() => document.activeElement?.dataset.act) === "setup", await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)));
      // From the menu into a lesson and out again.
      await page.evaluate(() => (location.hash = "#/"));
      await page.waitForTimeout(400);
      const press = async (words) => {
        for (let i = 0; i < 80; i++) {
          if (await page.evaluate((w) => document.activeElement !== document.body && document.activeElement?.textContent.includes(w), words)) return page.keyboard.press("Enter");
          await page.keyboard.press("Tab");
        }
        check(`Tab reaches ${words}`, false);
      };
      await press("Akademi");
      await page.waitForTimeout(300);
      check("Tab and Enter open the academy", (await page.evaluate(() => location.hash)) === "#/academy", await page.evaluate(() => [location.hash, document.activeElement?.outerHTML.slice(0, 100)]));
      const nameless = await page.evaluate(() => [...document.querySelectorAll("button, select, input, a[href]")].filter((n) => n.checkVisibility() && !(n.getAttribute("aria-label") || n.textContent.trim() || n.labels?.[0]?.textContent.trim() || n.title)).map((n) => n.outerHTML.slice(0, 80)));
      check("nothing without a name there", !nameless.length, nameless);
      return done;
    },
    async pad() {
      const { page, check, still, until, done } = await open("settings", { save: { lastPlace: null } });
      await page.addInitScript(PAD);
      await page.reload();
      await page.evaluate(() => (location.hash = "#/"));
      await page.waitForTimeout(400);
      const pictures = () => page.evaluate(() => new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next))));
      const press = async (i, ms = 90) => {
        await page.evaluate((n) => (window.__pad.buttons[n] = { pressed: true, value: 1 }), i);
        await page.waitForTimeout(ms);
        // The page reads the pad once a picture, and a busy runner draws seldom.
        await pictures();
        await page.evaluate((n) => (window.__pad.buttons[n] = { pressed: false, value: 0 }), i);
        await pictures();
        await page.waitForTimeout(120);
      };
      const at = () => page.evaluate(() => document.activeElement?.textContent.trim().slice(0, 40));
      await press(13);
      const seen = [];
      for (let i = 0; i < 12 && !/Akademi/.test(await at()); i++) {
        seen.push(await at());
        await press(13);
      }
      check("the cross walks the title menu", /Akademi/.test(await at()), seen);
      await press(0);
      await until(() => page.evaluate(() => location.hash === "#/academy"));
      check("A opens the academy", (await page.evaluate(() => location.hash)) === "#/academy");
      await press(13);
      await press(13);
      check("the cross walks the academy", Boolean(await at()), await at());
      await press(1);
      await page.waitForTimeout(300);
      check("B goes back", (await page.evaluate(() => location.hash)) === "#/");
      for (const name of ["rifle", "together"]) {
        await page.evaluate((h) => (location.hash = `#/${h}`), name);
        await page.waitForTimeout(300);
        const met = new Set();
        for (let i = 0; i < 8; i++) {
          await press(13);
          met.add(await page.evaluate(() => `${document.activeElement?.tagName}${Math.round(document.activeElement?.getBoundingClientRect().top + scrollY)}`));
        }
        check(`the cross goes down the page ${name}`, met.size >= 4, [...met]);
      }
      await page.evaluate(() => (location.hash = "#/sandbox"));
      await still();
      await page.waitForTimeout(300);
      await press(7, 600);
      check("the trigger fires", await until(() => page.evaluate(() => document.querySelectorAll(".shell.spent").length > 0 || JSON.parse(localStorage.getItem("zerobook.v2")).roundsFired > 0)));
      check("the buttons carry the names of the pad", (await page.locator("[data-act=scope] kbd").textContent()) === "LT", await page.locator("[data-act=scope] kbd").textContent());
      await press(9);
      check("Menu pauses", await page.locator(".sheet-pause").count() === 1);
      await press(13);
      check("the cross walks the panel, not the turret", await page.evaluate(() => Boolean(document.activeElement?.closest(".sheet-pause"))));
      await press(1);
      check("B closes it", await page.locator(".sheet").count() === 0);
      await page.keyboard.press("KeyU");
      check("a key brings the key names back", /Boşluk/.test(await page.locator(".key-list").textContent()));
      return done;
    },
    async options() {
      const { page, check, still, until, done } = await open("sandbox", { save: { captions: true, access: { easyTrigger: true, speak: true, breathToggle: true, calm: "on", vision: "tritan" } } });
      await still();
      const fired = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).roundsFired ?? 0);
      const before = await page.locator(".shell:not(.spent)").count();
      await page.keyboard.press("Space");
      await page.waitForTimeout(150);
      check("the easy trigger squeezes on by itself", await page.locator(".shell:not(.spent)").count() === before);
      check("and breaks once", await until(async () => (await page.locator(".shell:not(.spent)").count()) === before - 1));
      await page.waitForTimeout(700);
      check("only once", await page.locator(".shell:not(.spent)").count() === before - 1);
      check("the result is said", await until(() => page.evaluate(() => /(İsabet|Iska).*100 m/.test(document.querySelector(".spoken")?.textContent ?? ""))), await page.evaluate(() => document.querySelector(".spoken")?.textContent));
      await page.keyboard.press("ShiftLeft");
      await page.waitForTimeout(200);
      check("the breath stays held after one press", await until(() => page.evaluate(() => Boolean(document.querySelector(".holding")))));
      await page.keyboard.press("ShiftLeft");
      check("colour profile and calm are on the page", await page.evaluate(() => document.documentElement.dataset.vision === "tritan" && document.documentElement.classList.contains("calm")));
      void fired;
      await page.evaluate(() => (location.hash = "#/settings"));
      await page.locator("label", { hasText: "Ses yazılarının boyu" }).locator("select").selectOption("large");
      check("caption size is kept", await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).access.captionSize) === "large");
      const clock = page.getByRole("switch", { name: "Etaplarda süre yok" });
      await clock.click();
      await page.evaluate(() => (location.hash = "#/stage/prs-barricade"));
      await page.waitForSelector("#stage-start");
      await page.evaluate(() => document.querySelector("#stage-start").click());
      await page.waitForTimeout(300);
      check("a stage runs without its clock", await page.locator(".stage-clock").count() === 0 && await page.locator("#stage-start").count() === 0);
      return done;
    },
  };
  // Each part has its own browser; `done` ends the process, so the last one decides after all have run.
  let bad = 0;
  const exit = process.exit;
  process.exit = (code) => { bad += code ? 1 : 0; };
  // A part that throws must not leave its browser open with nobody to end the run.
  for (const name of PARTS) {
    await (async () => (await parts[name]())())().catch((e) => {
      console.log(`FAIL ${name}: ${e.message.split("\n")[0]}`);
      exit(1);
    });
  }
  exit(bad ? 1 : 0);
});
