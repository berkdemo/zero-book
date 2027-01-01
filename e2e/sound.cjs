// The mix, rendered offline from the real recordings and measured: levels, night listening, no clipping. Then the settings.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, done } = await open("sandbox");
  await still();
  const got = await page.evaluate(async () => {
    const { RangeMix, FULL_LEVELS } = await import("/src/game/audio.ts");
    const shot = { distanceM: 100, timeOfFlightS: 0.12, speedOfSoundMps: 343, muzzleVelocityMps: 940, impact: "none" };
    const base = { indoor: true, tunnel: false, earPro: "off", windMps: 1, volume: 1 };
    const render = async (scene, play) => {
      const ac = new OfflineAudioContext(2, 44100 * 2, 44100);
      const mix = new RangeMix(ac);
      await mix.load();
      mix.setScene({ ...base, ...scene });
      play(mix);
      const out = await ac.startRendering();
      const [l, r] = [out.getChannelData(0), out.getChannelData(1)];
      let peak = 0, sum = 0;
      for (let i = 0; i < l.length; i++) { peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i])); sum += l[i] ** 2 + r[i] ** 2; }
      return { peak, db: 10 * Math.log10(sum / l.length / 2 + 1e-12) };
    };
    const bare = (m) => m.shot({ ...shot, suppressed: false }, 0.05);
    const can = (m) => m.shot({ ...shot, suppressed: true }, 0.05);
    const beside = (m) => m.neighbour({ calibre: ".308", x: 4, distanceM: 6 }, 0.05);
    // Every render picks the same takes.
    Math.random = () => 0.3;
    const jobs = {
      bare: render({}, bare), can: render({}, can),
      bareNight: render({ night: true }, bare), canNight: render({ night: true }, can),
      ten: render({}, (m) => { for (let i = 0; i < 10; i++) m.shot({ ...shot, suppressed: false }, 0.05 + i * 0.03); }),
      ownOff: render({ levels: { ...FULL_LEVELS, own: 0 } }, bare),
      others: render({}, beside), othersOff: render({ levels: { ...FULL_LEVELS, others: 0 } }, beside),
      othersOwnOff: render({ levels: { ...FULL_LEVELS, own: 0 } }, beside),
    };
    return Object.fromEntries(await Promise.all(Object.entries(jobs).map(async ([k, v]) => [k, await v])));
  });
  const takes = await page.evaluate(async () => {
    const { RangeMix } = await import("/src/game/audio.ts");
    const mix = new RangeMix(new OfflineAudioContext(2, 44100, 44100));
    await mix.load();
    return ["rifle", "rifleFar", "r308", "r22", "pistol9", "shotgun"].flatMap((n) => mix.clips.get(n).map((b) => {
      const d = b.getChannelData(0).subarray(0, 13230);
      return [n, Math.round(10 * Math.log10(d.reduce((s, v) => s + v * v, 0) / d.length))];
    }));
  });
  // A bolt being worked has the same peak after scaling but hardly any body.
  check("every gun recording is a shot, not the action", takes.every(([n, db]) => db > (n === "r22" ? -22 : -15)), takes);
  check("the recordings are there", got.bare.db > -60, got.bare);
  check("ten shots on top of each other do not clip", got.ten.peak < 1, got.ten);
  check("a suppressed shot is clearly quieter", got.bare.db - got.can.db > 8, [got.bare.db, got.can.db]);
  check("and still is in night listening", got.bareNight.db - got.canNight.db > 4, [got.bareNight.db, got.canNight.db]);
  check("night listening brings the loud shot down", got.bare.db - got.bareNight.db > 3, [got.bare.db, got.bareNight.db]);
  check("own rifle off is silent", got.ownOff.db < -80, got.ownOff);
  check("the line can be off alone", got.othersOff.db < -80 && Math.abs(got.others.db - got.othersOwnOff.db) < 0.5, [got.othersOff, got.others, got.othersOwnOff]);

  // Every take, as the game cuts it: how long until it speaks, how loud, and how big the step is where a loop closes.
  const cuts = await page.evaluate(async () => {
    const { RangeMix } = await import("/src/game/audio.ts");
    const mix = new RangeMix(new OfflineAudioContext(2, 44100, 44100));
    await mix.load();
    return [...mix.clips].flatMap(([name, list]) => list.map((b) => {
      const d = b.getChannelData(0);
      let first = 0, peak = 0, step = 0;
      for (const v of d) peak = Math.max(peak, Math.abs(v));
      while (first < d.length && Math.abs(d[first]) < peak * 0.1) first++;
      for (let i = 1; i < d.length; i++) step = Math.max(step, Math.abs(d[i] - d[i - 1]));
      return { name, s: b.duration, waitMs: (first / b.sampleRate) * 1000, peak, seam: Math.abs(d[0] - d[d.length - 1]), step };
    }));
  });
  const beds = ["wind", "birds", "chatter", "rain"];
  check("no recording is silent or over full scale", cuts.length > 35 && cuts.every((c) => c.peak > 0.5 && c.peak <= 1.0001), cuts.filter((c) => !(c.peak > 0.5 && c.peak <= 1.0001)));
  check("everything but the beds speaks within 20 ms", cuts.every((c) => c.name === "steps" || beds.includes(c.name) || c.waitMs < 20), cuts.filter((c) => c.waitMs >= 20));
  check("no click where a bed starts over", cuts.filter((c) => beds.includes(c.name)).every((c) => c.seam <= c.step), cuts.filter((c) => beds.includes(c.name)));
  const place = await page.evaluate(async () => {
    const { RangeMix } = await import("/src/game/audio.ts");
    const out = {};
    for (const weather of ["clear", "rain", "snow"]) {
      const ac = new OfflineAudioContext(2, 44100 * 6, 44100);
      const mix = new RangeMix(ac);
      await mix.load();
      const scene = { indoor: false, tunnel: false, earPro: "off", windMps: 1, volume: 1, weather };
      mix.setScene(scene);
      mix.bed(scene);
      const d = (await ac.startRendering()).getChannelData(0);
      out[weather] = 10 * Math.log10(d.reduce((s, v) => s + v * v, 0) / d.length);
    }
    return out;
  });
  check("rain is heard, snow is the quietest", place.rain > place.clear + 3 && place.snow <= place.clear + 0.5, place);

  // A minute on the range: twelve shots over the wind and the birds. Peaks where the shots are, no holes, no clicks between them.
  const minute = await page.evaluate(async () => {
    const { RangeMix } = await import("/src/game/audio.ts");
    const rate = 44100, ac = new OfflineAudioContext(2, rate * 60, rate), mix = new RangeMix(ac);
    await mix.load();
    const scene = { indoor: false, tunnel: false, earPro: "off", windMps: 2, volume: 1, weather: "clear" };
    mix.setScene(scene);
    mix.bed(scene);
    // Each is fired when its time has come, as in the game: only so many sounds may wait or play at once.
    for (let i = 0; i < 12; i++) void ac.suspend(3 + i * 4.5 - 0.1).then(() => {
      mix.shot({ distanceM: 100, timeOfFlightS: 0.12, speedOfSoundMps: 343, muzzleVelocityMps: 940, impact: "none", suppressed: false }, 3 + i * 4.5);
      void ac.resume();
    });
    const d = (await ac.startRendering()).getChannelData(0);
    const tenth = [], jump = [];
    for (let i = 0; i < 600; i++) {
      let peak = 0, step = 0;
      for (let k = i * 4410 + 1; k < (i + 1) * 4410; k++) { peak = Math.max(peak, Math.abs(d[k])); step = Math.max(step, Math.abs(d[k] - d[k - 1])); }
      tenth.push(peak); jump.push(step);
    }
    // The bed comes in softly at the start. What lies two seconds after a shot is the bed alone.
    const quiet = tenth.map((_, i) => i).filter((i) => i > 20 && i < 590 && (i < 29 || ((i - 30) % 45) > 25));
    const loud = Array.from({ length: 12 }, (_, i) => Math.max(...tenth.slice(30 + i * 45, 34 + i * 45)));
    const mid = [...quiet.map((i) => jump[i])].sort((a, b) => a - b)[Math.floor(quiet.length / 2)];
    return { top: Math.max(...tenth), loud: Math.min(...loud), bed: Math.max(...quiet.map((i) => tenth[i])), hole: Math.min(...quiet.map((i) => tenth[i])), worst: Math.max(...quiet.map((i) => jump[i])), mid };
  });
  check("a minute: nothing clips and every shot stands out of the bed", minute.top < 1 && minute.loud > minute.bed * 2, minute);
  check("a minute: the bed has no hole", minute.hole > 0.0005, minute);
  check("a minute: no click in the bed", minute.worst < Math.max(0.08, minute.mid * 12), minute);

  await page.evaluate(() => (location.hash = "#/settings"));
  const row = page.locator("label", { hasText: "Yandaki atıcılar" }).locator("input");
  await row.evaluate((n) => { n.value = "0.2"; n.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.locator("label", { hasText: "Parlaklık" }).locator("input").evaluate((n) => { n.value = "1"; n.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.getByRole("button", { name: "Susturucusuz, susturuculu" }).click();
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/sound.png`, fullPage: true });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")));
  check("levels and brightness are kept", saved.levels.others === 0.2 && saved.levels.own === 1 && saved.exposureEv === 1, saved.levels);
  await done();
});
