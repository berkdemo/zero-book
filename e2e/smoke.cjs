// The short round for the other browser engines: BROWSER=firefox node e2e/smoke.cjs
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, done } = await open("", { save: { mapId: "club" } });
  const text = () => page.evaluate(() => document.body.innerText);
  await page.waitForFunction(() => document.querySelector(".title-menu button"), null, { polling: 200 });
  check("the title stands", /Akademi/.test(await text()));
  for (const [path, word] of [["academy", /ders/i], ["rifle", /Saint/], ["dope", /Defter/i], ["settings", /Sürüm/]]) {
    await page.evaluate((p) => (location.hash = `#/${p}`), path);
    await page.waitForTimeout(500);
    check(`${path} reads`, word.test(await text()));
  }
  if (await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")))) {
    await page.evaluate(() => (location.hash = "#/sandbox"));
    await still();
    await shoot(1500);
    check("a shot lands", await page.evaluate(() => Number.isFinite(JSON.parse(window.__zbShot() || "null")?.hit.yM)));
  } else console.log("     this engine draws no WebGL here: the range is not checked");
  await done();
});
