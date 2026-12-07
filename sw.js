/* Waleed Fitness — service worker
   Cache: wfit-v5 — bump the version on every release so old caches are dropped.
   The app itself is a single self-contained index.html (all images and fonts
   are embedded in it), so caching the page makes the whole app work offline. */
var CACHE = "wfit-v5";
var CORE = [
  "./index.html",
  "./",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // Add files one by one so a single missing file never blocks install.
      return Promise.all(CORE.map(function (url) {
        return cache.add(url).catch(function () { /* optional file, skip */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  // Pages: network first, fall back to the cached copy when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("./index.html", { ignoreSearch: true });
      })
    );
    return;
  }

  // Everything else same-origin (manifest, icons): cache first, then network,
  // and store fresh copies for next time.
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        });
      })
    );
  }
});

/* v5: 3 data-loss bug fixes (food form, session resume, onboarding validation). */
