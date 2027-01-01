// Question lessons: a wrong answer is explained and asked again, a begun lesson resumes, a known chapter can be skipped.
const { open, run } = require("./lib.cjs");
const OUT = process.env.OUT;
run(async () => {
  const { page, check, done } = await open("academy");
  await page.waitForSelector(".workbooks");
  check("without a group it asks for three shots", /üç atış/i.test(await page.innerText(".workbooks")));
  await page.click("[data-book=angle]");
  await page.waitForSelector(".workbook-number input");
  const ask = await page.innerText(".workbook-question");
  check("the hint waits until it is wanted", !/katına/.test(await page.textContent(".workbook-ask")));
  await page.fill(".workbook-number input", "x");
  await page.keyboard.press("Enter");
  check("words are not a number", await page.locator(".workbook-number input[aria-invalid=true]").count() === 1);
  await page.fill(".workbook-number input", "0,1");
  await page.keyboard.press("Enter");
  check("a wrong answer shows the right one and the sum", /Yanlış\. Cevap: \d/.test(await page.innerText(".workbook-verdict")) && (await page.locator(".workbook-verdict details").count()) === 1);
  if (OUT) await page.screenshot({ path: `${OUT}/workbook.png` });
  await page.reload();
  await page.waitForSelector(".workbook-question");
  check("it goes on where it stopped", (await page.innerText(".workbook-question")) !== ask && /2 \/ 2/.test(await page.textContent(".workbook-ask")));
  // The second question: how many clicks. The text holds both numbers.
  const second = await page.innerText(".workbook-question");
  const [off, per] = second.match(/\d+,\d+ cm/g).map((s) => parseFloat(s.replace(",", ".")));
  await page.fill(".workbook-number input", String(Math.round(off / per)));
  await page.keyboard.press("Enter");
  check("the right clicks are right", /Doğru/.test(await page.innerText(".workbook-verdict")), [off, per]);
  await page.click(".workbook-next");
  check("the end names the next lesson", /Ders bitti/.test(await page.textContent(".workbook-ask")) && /Sıradaki/.test(await page.textContent(".workbook-ask")));
  await page.evaluate(() => (location.hash = "#/workbook/review"));
  await page.waitForFunction(() => /tekrarı/.test(document.querySelector("h1")?.textContent ?? ""));
  check("the missed question comes back", /1 \/ 1/.test(await page.textContent(".workbook-ask")));
  const q = await page.innerText(".workbook-question");
  const m = q.match(/(\d+) MOA, (\d+) m/);
  const far = q.match(/eder\. (\d+) m/);
  await page.fill(".workbook-number input", String((Math.tan((m[1] * Math.PI) / 10800) * far[1] * 100).toFixed(1)).replace(".", ","));
  await page.keyboard.press("Enter");
  check("answered with a comma", /Doğru/.test(await page.innerText(".workbook-verdict")), q);
  await page.click(".workbook-next");
  await page.evaluate(() => (location.hash = "#/academy"));
  await page.waitForSelector(".workbooks");
  check("nothing is left to repeat", !/Yanlışlarını/.test(await page.innerText(".workbooks")));
  await page.locator(".workbook-tier", { hasText: "Başlangıç" }).getByRole("button").click();
  check("a known chapter is skipped", (await page.locator("[data-book=moa-mrad].done, [data-book=one-shot].done").count()) === 2);
  await page.evaluate(() => (location.hash = "#/workbook/exam"));
  await page.waitForFunction(() => /sınavı/.test(document.querySelector("h1")?.textContent ?? ""));
  for (let i = 0; i < 5; i++) {
    await page.locator(".workbook-options .btn").first().click();
    await page.click(".workbook-next");
  }
  check("five faults and the exam ends", /Ders bitti/.test(await page.textContent(".workbook-ask")));
  if (OUT) { await page.evaluate(() => (location.hash = "#/academy")); await page.waitForSelector(".workbooks"); await page.locator(".workbooks").screenshot({ path: `${OUT}/workbooks.png` }); }
  await done();
});
