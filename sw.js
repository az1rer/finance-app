/* Service worker: офлайн-кэш приложения */
const CACHE = 'finance-v1';

const ASSETS = [
  './',
  './index.html',
  './styles.css?v=1',
  './manifest.json',
  './js/icons.js?v=1',
  './js/store.js?v=1',
  './js/ui.js?v=1',
  './js/charts.js?v=1',
  './js/views.js?v=1',
  './js/app.js?v=1',
  './icon-192.png',
  './icon-512.png',
  'https://cdn.jsdelivr.net/npm/lucide@0.469.0/dist/umd/lucide.min.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c =>
      Promise.allSettled(ASSETS.map(url => c.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

/* stale-while-revalidate: мгновенный ответ из кэша + фоновое обновление */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
