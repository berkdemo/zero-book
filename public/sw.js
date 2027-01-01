// Keeps the game playable without a line. The build fills in the three names below.
// Every release has its own box for page and code, so an old page never meets new code. Range media has a box that changes with the media list.
const VERSION = "__VERSION__";
const MEDIA = "__MEDIA__";
const FILES = ["__FILES__"];
const SHELL = `zerobook-shell-${VERSION}`;
const RANGE = `zerobook-range-${MEDIA}`;

self.addEventListener("install", (event) => {
  // No skipWaiting: a new release waits until the player says yes or all windows are closed.
  event.waitUntil(caches.open(SHELL).then((box) => box.addAll(["./", ...FILES, "./favicon.svg", "./manifest.webmanifest"].map((f) => new Request(f, { cache: "no-cache" })))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("zerobook-") && name !== SHELL && name !== RANGE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "take-over") self.skipWaiting();
  // What the page loaded before the worker stood. The browser still has it, so this costs no second download.
  if (Array.isArray(event.data?.keep)) event.waitUntil(keepAll(event.data.keep));
});

const isMedia = (url) => /\/(__cursor|range)\//.test(url.pathname);

async function keepAll(list) {
  const box = await caches.open(RANGE);
  for (const href of list) {
    const url = new URL(href);
    if (url.origin !== self.location.origin || !isMedia(url) || (await box.match(href))) continue;
    await fetch(href, { cache: "force-cache" }).then((res) => (res.status === 200 ? box.put(href, res) : undefined)).catch(() => undefined);
  }
}

/** The line first, the box when there is none. */
async function fresh(request, name) {
  const box = await caches.open(name);
  try {
    const res = await fetch(request);
    if (res.status === 200) box.put(request, res.clone()).catch(() => undefined);
    return res;
  } catch (err) {
    const kept = await box.match(request);
    if (kept) return kept;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (isMedia(url)) return event.respondWith(fresh(request, RANGE));
  // The page and its code come out of one box, so they always belong together. A new release arrives with a new worker.
  if (request.mode === "navigate") return event.respondWith(caches.open(SHELL).then((box) => box.match("./")).then((kept) => kept ?? fetch(request)));
  event.respondWith(caches.open(SHELL).then((box) => box.match(request, { ignoreSearch: true })).then((kept) => kept ?? fresh(request, SHELL)));
});
