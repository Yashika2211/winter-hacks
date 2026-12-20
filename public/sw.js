/* Raen Basera service worker: offline app shell only.
 * - The build fills PRECACHE with the hashed files so the app opens with no signal.
 * - API calls and anything cross-origin are never cached here (bed counts and reports must be live).
 *   The app keeps its own last-seen shelter list for offline use.
 */
const VERSION = "__VERSION__";
const CACHE = `rb-shell-${VERSION}`;
// Module scripts send an Origin header, which some servers answer with "Vary: Origin". Ignore it so cached files still match.
const MATCH = { ignoreVary: true };
const ROOT = self.registration.scope; // "/" on Amplify, "/winter-hacks/" on GitHub Pages
const abs = (p) => new URL(p, ROOT).href;
const PRECACHE = /*__PRECACHE__*/ ["./"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map(abs))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rb-shell-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API, map tiles, etc: network only

  // Page loads: try the network, fall back to the cached shell.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(abs("index.html"), MATCH).then((r) => r || caches.match(abs("./"), MATCH))));
    return;
  }

  // Hashed assets and icons: cache first.
  event.respondWith(
    caches.match(req, MATCH).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
