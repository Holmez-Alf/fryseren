// Offline-støtte: henter alltid nyeste versjon når det er nett, og bruker lagret kopi når det ikke er det.
const CACHE = 'fryseren-v13';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest',
  'label.js', 'recipes.js', 'cook.js', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' = hent rett fra serveren, ikke fra nettleserens mellomlager
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    // GitHub Pages lar nettleseren gjenbruke filer i 10 minutter. «no-cache» spør serveren hver gang,
    // så en ny versjon vises med en gang den er lastet opp.
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
