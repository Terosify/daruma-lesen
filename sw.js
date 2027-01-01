// Hält die App offline bereit. Bei jeder Änderung an der App VERSION erhöhen.
// Namen dürfen nicht mit „daruma-“ beginnen: Daruma Karten räumt unter derselben Adresse alle solchen Zwischenspeicher auf.
const VERSION = '2';
const HUELLE = 'lesen-huelle-' + VERSION, TEILE = 'lesen-teile-1', BUECHER = 'lesen-buecher-1';
const DATEIEN = ['./', 'index.html', 'stil.css', 'manifest.webmanifest', 'js/app.js', 'js/daten.js', 'js/leser.js', 'js/postfach.js', 'js/bilder.js',
  'data/katalog.json', 'data/geschichten.json', 'data/daruma-grund.json', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs', 'vendor/pdfjs/liste.json',
  'fonts/nunito-700.woff2', 'fonts/nunito-800.woff2', 'fonts/nunito-900.woff2', 'fonts/mplus-rounded-700.woff2', 'img/symbol-192.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(HUELLE)
  .then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith('lesen-huelle-') && n !== HUELLE).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'jetzt') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const huelle = await caches.open(HUELLE), da = await huelle.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    if (da) return da;
    for (const n of [TEILE, BUECHER]) { const t = await (await caches.open(n)).match(e.request); if (t) return t; }
    const r = await fetch(e.request);
    // Umschläge und Teile der PDF-Anzeige bleiben; Bücher legt nur die App selbst ab, damit sie sie auch wieder löschen kann.
    if (r.ok && /\/(vendor|umschlaege)\//.test(u.pathname)) { const k = r.clone(); e.waitUntil(caches.open(TEILE).then((c) => c.put(e.request, k))); }
    return r;
  })());
});
