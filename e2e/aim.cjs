// The hand on the mouse: fine aim halves the turn, inverted axes turn the other way.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, done } = await open("sandbox", { save: { mapId: "club", language: "en" } });
  await still();
  const move = async (x, y) => page.evaluate(([dx, dy]) => {
    const app = document.querySelector("#app");
    Object.defineProperty(document, "pointerLockElement", { configurable: true, get: () => app });
    const w = window.__zb;
    const before = [w.aimYaw, w.aimPitch];
    const e = new MouseEvent("mousemove", { bubbles: true });
    Object.defineProperties(e, { movementX: { value: dx }, movementY: { value: dy } });
    app.dispatchEvent(e);
    // Drawing in software, one frame can take a second. Wait until the turn has arrived and settled.
    return new Promise((r) => {
      let last = "";
      const look = () => {
        const now = [w.aimYaw - before[0], w.aimPitch - before[1]];
        const same = String(now) === last;
        last = String(now);
        if ((same && (now[0] || now[1])) || performance.now() - start > 8000) r(now);
        else requestAnimationFrame(look);
      };
      const start = performance.now();
      requestAnimationFrame(look);
    });
  }, [x, y]);
  const plain = await move(300, 0);
  await page.keyboard.down("KeyX");
  const fine = await move(300, 0);
  await page.keyboard.up("KeyX");
  check("fine aim turns half as far", plain[0] > 0 && Math.abs(fine[0] / plain[0] - 0.5) < 0.12, [plain, fine]);
  await page.evaluate(() => { delete document.pointerLockElement; location.hash = "#/settings"; });
  await page.locator(".setting-row, .switch-row, label, button").filter({ hasText: /^Invert left and right/ }).first().click();
  check("the choice is kept", await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).invertX));
  await page.evaluate(() => (location.hash = "#/sandbox"));
  await page.waitForTimeout(600);
  const other = await move(300, 0);
  check("inverted, the rifle turns the other way", other[0] < 0, other);
  await done();
});
