/* Service worker du tracker Budget.
   Réseau d'abord (pour recevoir les mises à jour), copie en cache en secours (hors connexion).
   Il ne touche pas aux données : elles restent dans le localStorage du navigateur. */
const CACHE = "budget-app-v26";
const CORE = [
  "./",
  "index.html",
  "calculateur.html",
  "salaire.html",
  "salaire-epargne.html",
  "solo-mining.html",
  "tracker.html",
  "coran.html",
  "objectifs.html",
  "convertisseur.html",
  "chart.umd.js",
  "apps-nav.js",
  "manifest.webmanifest",
  "icon-192.png",
  "icon.svg",
  "icon-512.png",
  "apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if(req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: "no-cache" })  // revalide toujours auprès du serveur : les mises à jour arrivent tout de suite
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match("index.html")))
  );
});
