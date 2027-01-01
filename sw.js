const CACHE = "siparena-v5";
const CORE = ["/", "/index.html", "/style.css", "/app.js", "/events.js", "/questions.json", "/manifest.webmanifest", "/assets/icon.svg", "/assets/icon-180.png"];
const PATIENCE_MS = 3000;

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE.map(url => new Request(url, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

// Eerst het netwerk, zodat updates meteen binnenkomen. Is de wifi traag of weg, dan de bewaarde versie.
self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request).then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    });
    if (!saved) return network.catch(() => cache.match("/index.html"));
    network.catch(() => {});
    const slow = new Promise(resolve => setTimeout(() => resolve(saved), PATIENCE_MS));
    return Promise.race([network.catch(() => saved), slow]);
  })());
});
