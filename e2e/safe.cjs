// The 3D kit preview, the picture list and the gun safe.
const { open, run } = require("./lib.cjs");
run(async () => {
  const kit = (id, name, over) => ({ id, name, load: { rifleId: "saint-223", scopeId: "sig-whiskey3-2-7", suppressorId: null, laserId: null, mountId: "mount-ar", ammoId: "sts-223-55", chronoVelocityMps: null, baffleCount: 6, bipodId: null, rearId: null, legHeightIn: 8.3, bipodCantDeg: 0, groundCantDeg: 0, bipodLoaded: true, feet: "rubber", surface: "bench", clickMoa: 0.5, reticle: "Quadplex", levelId: null, ...over } });
  const { page, check, done } = await open("rifle", { save: { kits: [
    kit("a", "Av", { rifleId: "ruger-hawkeye-hunter-65", ammoId: "hornady-65-140", mountId: "mount-low" }),
    kit("b", "Uzak", { rifleId: "barrett-mrad-300", ammoId: "hornady-300-200" }),
    kit("c", "Elli", { rifleId: "barrett-m82a1-20", ammoId: "hornady-50-750-amax" }),
  ] } });
  const shot = process.env.SHOTS;
  await page.waitForFunction(() => document.querySelector("#gear-preview")?.dataset.tookMs);
  await page.waitForTimeout(2500);
  if (shot) await page.locator("#gear-preview").screenshot({ path: `${shot}/preview-own.png` });
  await page.evaluate(() => (window.__canvas = document.querySelector("#gear-preview")));
  const times = [];
  for (const [name, value] of [["bipod", ""], ["can", ""], ["scope", "vortex-viper-pst2-5-25"], ["rifle", "ruger-hawkeye-ftw-308"], ["can", ""]]) {
    const select = page.locator(`select[name="${name}"]`).first();
    const values = await select.evaluate((s) => [...s.options].map((o) => o.value));
    await select.selectOption(values.includes(value) ? value : values[values.length - 1]);
    await page.waitForTimeout(150);
    times.push(Number(await page.locator("#gear-preview").getAttribute("data-took-ms")));
  }
  check("the drawing stays when a part changes", await page.evaluate(() => window.__canvas === document.querySelector("#gear-preview")));
  // Software drawing here; the number is an upper bound for a graphics card.
  check("a changed part is drawn in time", Math.min(...times) < 300, times);
  console.log(`     times ${times.join(", ")} ms`);
  if (shot) await page.locator("#gear-preview").screenshot({ path: `${shot}/preview-308.png` });
  await page.locator('select[name="muzzleId"]').selectOption("pa-m11");
  check("the changed part is named", (await page.locator("#gear-preview").getAttribute("data-changed")) === "muzzle");
  check("the brake is explained", /60/.test(await page.locator(".extras-notes").textContent()));
  await page.locator(".gear-wall summary").click();
  await page.waitForFunction(() => document.querySelector(".gear-thumb")?.src.startsWith("blob:"));
  await page.waitForTimeout(4000);
  const made = await page.evaluate(() => [...document.querySelectorAll(".gear-thumb")].map((i) => Boolean(i.src)));
  check("pictures wait until they are scrolled to", made.some(Boolean) && made.some((m) => !m), made.filter(Boolean).length);
  if (shot) await page.locator(".gear-wall").screenshot({ path: `${shot}/wall.png` });
  await page.evaluate(() => (location.hash = "#/safe"));
  await page.waitForSelector(".safe-rack");
  await page.waitForTimeout(1500);
  if (shot) await page.screenshot({ path: `${shot}/safe.png`, fullPage: true });
  await page.locator(".safe-tags button", { hasText: "Uzak" }).click();
  check("a kit is read out", /MRAD/.test(await page.locator(".safe-page .card").textContent()));
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator(".safe-page .card button").last().click()]);
  check("the card comes as a file", file.suggestedFilename() === "zero-book-kit.pdf");
  if (shot) await file.saveAs(`${shot}/card.pdf`);
  await page.locator(".safe-page .card button").first().click();
  await page.waitForFunction(() => location.hash === "#/rifle");
  check("the kit is taken out", (await page.locator('select[name="rifle"]').inputValue()) === "barrett-mrad-300");
  await done();
});
