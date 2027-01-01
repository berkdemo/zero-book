// Every kind of reticle at three powers against its stored picture, kept as 48 x 48 mean tones of the glass.   node e2e/reticles.cjs [--update]
const { readFileSync, writeFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const { open, run } = require("./lib.cjs");
const FILE = join(__dirname, "reticles.json");
const N = 48;
/** Mean difference of a picture and of its worst cell, 0 to 255. Letters are drawn a little differently on every machine: GitHub's comes to 19 where this was stored. */
const LIMIT = { mean: 0.3, cell: 21 };
const KINDS = [
  ["default", { unit: "MOA", plane: "SFP", max: 7, scale: true, name: "Quadplex" }, [2, 4, 7]],
  ["quadplex", { unit: "MOA", plane: "SFP", max: 7, scale: false, name: "Quadplex" }, [2, 4, 7]],
  ["ffp-moa", { unit: "MOA", plane: "FFP", max: 25, scale: true, name: "Scale cross" }, [5, 12, 25]],
  ["mrad", { unit: "MRAD", plane: "FFP", max: 25, scale: false, name: "MIL-XT" }, [5, 12, 25]],
  ["mrad-cross", { unit: "MRAD", plane: "FFP", max: 24, scale: true, name: "Scale cross" }, [6, 12, 24]],
];
run(async () => {
  const { page, check, done } = await open("help");
  const draw = (k, mag) => page.evaluate(async ([k, mag, N]) => {
    const { drawReticle } = await import("/src/render/range3d.ts");
    await document.fonts.ready;
    await document.fonts.load("600 14px 'Source Sans 3'");
    const c = document.createElement("canvas");
    c.style.cssText = "position:fixed;left:0;top:0;width:960px;height:960px";
    document.body.append(c);
    drawReticle(c, k.unit, 100, mag, 0, null, 0.594, { xM: 0, yM: 0 }, "scope", k.name, k.max, {
      focalPlane: k.plane, magMax: k.max, eyeOffsetM: 0, eyeRelief: 0.5, glass: "good", illuminated: false, illum: 0,
      scale: k.scale, grid: false, ink: "black", opacity: 1, outline: true, lang: "en",
    });
    const flat = Object.assign(document.createElement("canvas"), { width: N * 8, height: N * 8 });
    const g = flat.getContext("2d");
    g.fillStyle = "#8a8f80";
    g.fillRect(0, 0, N * 8, N * 8);
    // The glass alone, pixel for pixel.
    g.drawImage(c, (N * 8 - c.width) / 2, (N * 8 - c.height) / 2);
    c.remove();
    const d = g.getImageData(0, 0, N * 8, N * 8).data;
    const out = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let sum = 0;
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) sum += d[((y * 8 + v) * N * 8 + x * 8 + u) * 4 + 1];
      out.push(Math.round(sum / 64));
    }
    return { cells: out, png: flat.toDataURL() };
  }, [k, mag, N]);
  const apart = (a, b) => {
    // One step of grey is rounding, and every browser rounds the shade at the rim its own way.
    const diff = a.map((v, i) => Math.max(0, Math.abs(v - b[i]) - 1));
    return { mean: +(diff.reduce((n, v) => n + v, 0) / diff.length).toFixed(2), cell: Math.max(...diff) };
  };
  const same = (d) => d.mean <= LIMIT.mean && d.cell <= LIMIT.cell;
  const known = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
  const update = process.argv.includes("--update");
  const now = {};
  for (const [id, k, mags] of KINDS) for (const mag of mags) {
    const name = `${id}-${mag}x`;
    const { cells, png } = await draw(k, mag);
    now[name] = cells;
    if (process.env.OUT) writeFileSync(`${process.env.OUT}/ret-${name}.png`, Buffer.from(png.split(",")[1], "base64"));
    if (update) continue;
    const d = known[name] ? apart(cells, known[name]) : null;
    check(`${name} looks as it did`, Boolean(d && same(d)), d);
  }
  if (update) writeFileSync(FILE, `{\n${Object.entries(now).map(([n, c]) => `"${n}":[${c}]`).join(",\n")}\n}\n`);
  // The check must be able to fail: another cross, and marks that are a tenth too large.
  check("another reticle is noticed", !same(apart(now["default-7x"], now["quadplex-7x"])), apart(now["default-7x"], now["quadplex-7x"]));
  const grown = apart(now["ffp-moa-12x"], (await draw(KINDS[2][1], 13.2)).cells);
  check("so are marks a tenth too large", !same(grown), grown);
  if (process.env.SAY) console.log(grown, apart(now["ffp-moa-5x"], now["ffp-moa-25x"]));
  check("a second-plane cross keeps its size, a first-plane one grows", same(apart(now["quadplex-2x"], now["quadplex-7x"])) && !same(apart(now["ffp-moa-5x"], now["ffp-moa-25x"])));
  await done();
});
