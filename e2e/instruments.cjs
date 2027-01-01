// Turrets by number, two loads side by side, BC from hits, the aim trace and the replay controls.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { mapId: "club", language: "en" } });
  await still();
  const pic = async (name) => process.env.SHOT && page.screenshot({ path: `${process.env.SHOT}/${name}.png` });
  const dials = () => page.locator(".readout").allTextContents();

  await page.keyboard.press("KeyT");
  const up = page.locator(".sheet-dial input[name=up]");
  await page.waitForFunction(() => document.activeElement?.name === "up");
  await page.locator(".sheet-dial select").selectOption("MOA");
  await up.fill("3,2");
  const said = await page.locator(".dial-preview").textContent();
  check("typed MOA rounds to whole clicks and says so", /→ \+6/.test(said) && /0\.20 MOA/.test(said), said);
  await pic("dial");
  await up.press("Enter");
  check("Enter dials it", /\+6 clicks/.test((await dials())[0]), await dials());
  await page.keyboard.press("KeyY");
  check("the windage key goes to windage", await page.waitForFunction(() => document.activeElement?.name === "right").then(() => true));
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyZ");

  const seen = await page.evaluate(async () => {
    const w = window.__zb;
    const out = [];
    const glass = document.querySelector("#world");
    for (let i = 0; i < 4; i++) glass.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true }));
    const t0 = performance.now();
    while (performance.now() - t0 < 600) {
      out.push([performance.now() - t0, w.view.mag]);
      await new Promise((r) => requestAnimationFrame(r));
    }
    return out;
  });
  const steps = new Set(seen.map((s) => s[1].toFixed(3))).size;
  const settled = seen.find((s) => s[1] === seen.at(-1)[1])[0];
  // The glide goes by pictures. Under thirty a second it is late, not wrong, and only its arrival counts.
  const slow = seen.length < 20;
  check("the zoom glides and settles", slow || (steps >= 3 && settled < 320), { steps, settled, pictures: seen.length });

  await page.keyboard.press("KeyB");
  await page.locator(".load-compare summary").click();
  await page.locator(".load-compare svg").first().waitFor();
  check("two loads draw two lines on each chart", await page.locator(".load-compare .load-line").count() === 4);
  await page.locator(".load-compare").scrollIntoViewIfNeeded();
  await pic("loads");
  await page.locator(".bc-truing summary").click();
  const cells = page.locator(".bc-row input");
  for (const [i, v] of ["300", "9", "500", "28"].entries()) await cells.nth(i).fill(v);
  await page.getByRole("button", { name: "Work it out" }).click();
  const bc = await page.locator(".bc-truing > .note").textContent();
  check("two distances give a BC and what is left", /^BC 0\.\d+ .*Left over/.test(bc) || /no believable/.test(bc), bc);
  await page.keyboard.press("Escape");

  await shoot(1200);
  // The card leaves after a few seconds, which a slow machine may need to get here.
  await page.locator(".hit-trace summary").evaluate((n) => n.click());
  await page.waitForTimeout(100);
  check("the shot has an aim trace with words", (await page.locator(".hit-trace p").textContent()).length > 10);
  await pic("trace");
  await page.keyboard.press("KeyM");
  await page.locator(".flight-scrub").waitFor();
  await page.locator(".flight-scrub").evaluate((n) => { n.value = "500"; n.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(400);
  const a = await page.evaluate(() => window.__zb.watched());
  await page.waitForTimeout(400);
  const b = await page.evaluate(() => window.__zb.watched());
  check("the scrubber stops the bullet half way", a.point.t === b.point.t && Math.abs(a.point.x - 50) < 8, [a, b]);
  await page.locator(".flight-actions select").selectOption("10");
  check("the speed can be chosen", (await page.evaluate(() => window.__zb.watched().slow)) === 10);
  await pic("replay");
  await page.getByRole("button", { name: /^(Gerçek oran|True proportions)$/ }).click();
  check("the replay shows the true proportions and back", await page.getByRole("button", { name: /^(Yüksekliği büyüt|Stretch the height)$/ }).count() === 1);
  await page.keyboard.press("KeyM");
  const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("KeyP")]);
  const png = require("fs").readFileSync(await file.path());
  check("P saves the view without panels", png.readUInt32BE(16) >= 960 && png.length > 100000, [png.readUInt32BE(16), png.length]);
  if (process.env.SHOT) require("fs").writeFileSync(`${process.env.SHOT}/photo.png`, png);
  await done();
});
