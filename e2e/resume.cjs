// A group left half shot is still on the paper on the next visit, and goes on from there.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, until, done } = await open("sandbox", { save: { mapId: "club", quality: "low" } });
  await still();
  await shoot();
  await shoot();
  const holes = () => page.evaluate(() => window.__zb.view.shots.length);
  check("two shots are on the paper", (await holes()) === 2, await holes());
  await page.evaluate(() => (location.hash = "#/settings"));
  await page.waitForTimeout(300);
  const left = await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).lastRange.group?.shots);
  await page.reload();
  await page.evaluate(() => (location.hash = "#/sandbox"));
  await still();
  check("they are there after the game was closed", left?.length === 2 && (await until(async () => (await holes()) === 2)), [left?.length, await holes()]);
  check("and the coach says so", /Yarım kalan grubun duruyor: 2 \/ 5/.test(await page.evaluate(() => document.querySelector(".coach-msg").textContent)));
  await shoot();
  check("the next shot is the third", (await holes()) === 3, await holes());
  await page.keyboard.press("n");
  await page.waitForTimeout(400);
  await page.evaluate(() => (location.hash = "#/settings"));
  await page.waitForTimeout(300);
  check("a new group leaves nothing behind", !(await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).lastRange.group)));
  await done();
});
