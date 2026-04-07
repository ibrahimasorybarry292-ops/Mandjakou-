const CACHE_NAME = "barry-budget-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"
];

// Installation : mise en cache de tous les fichiers
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS).catch(err => {
        console.warn("Cache partiel:", err);
        // Mettre en cache au moins les fichiers locaux
        return cache.addAll(["./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"]);
      });
    })
  );
  self.skipWaiting();
});

// Activation : nettoyage des anciens caches
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch : cache-first pour les fichiers locaux, network-first pour les externes
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  
  // Toujours réseau pour les APIs externes
  if (url.hostname !== self.location.hostname && !url.hostname.includes("cloudflare")) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Fallback vers index.html si hors ligne
        if (event.request.destination === "document") {
          return caches.match("./index.html");
        }
      });
    })
  );
});
