/* Service Worker: App-Shell offline verfügbar machen. Bei Änderungen CACHE-Version erhöhen. */
const CACHE = 'zyklus-v3';
const ASSETS = [
  './', './index.html', './css/styles.css', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/nunito.woff2', './fonts/cormorant.woff2', './fonts/cormorant-italic.woff2',
  './js/app.js', './js/cycle.js', './js/moon.js', './js/storage.js', './js/dates.js', './js/constants.js',
  './js/ui/dom.js', './js/ui/calendar.js', './js/ui/dayPanel.js', './js/ui/stats.js', './js/ui/settings.js', './js/ui/today.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network-first, damit Updates sofort ankommen; offline wird aus dem Cache bedient.
// `cache: 'no-cache'` umgeht den HTTP-Cache des Browsers (GitHub Pages: max-age=600),
// fragt aber per ETag nach – unveränderte Dateien werden also nicht neu geladen.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fresh = new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' });
  e.respondWith(
    fetch(fresh)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  );
});
