// Asks every address once. `node scripts/uptime.mjs https://game/ https://server/v1/health`. Ends with 1 if one does not answer well within ten seconds. Sends nothing to anybody.
const list = process.argv.slice(2);
if (!list.length) throw new Error("Which addresses?");
const results = await Promise.all(list.map(async (url) => {
  const began = performance.now();
  const status = await fetch(url, { signal: AbortSignal.timeout(10000), cache: "no-store" }).then((r) => r.status, (e) => e.name);
  const ms = Math.round(performance.now() - began);
  const good = status === 200;
  console.log(`${new Date().toISOString()} ${good ? "ok  " : "DOWN"} ${url} ${status} ${ms} ms`);
  return good;
}));
process.exit(results.every(Boolean) ? 0 : 1);
