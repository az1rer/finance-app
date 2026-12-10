/* Service worker: офлайн-кэш приложения */
const CACHE = 'finance-v2';

const ASSETS = [
  './',
  './index.html',
  './styles.css?v=2',
  './manifest.json',
  './js/icons.js?v=2',
  './js/store.js?v=2',
  './js/ui.js?v=2',
  './js/charts.js?v=2',
  './js/rates.js?v=2',
  './js/views.js?v=2',
  './js/projects.js?v=2',
  './js/tbc.js?v=2',
  './js/app.js?v=2',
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
  /* курсы НБГ — всегда из сети; модуль распознавания кэширует сам себя */
  if (e.request.url.includes('nbg.gov.ge') || e.request.url.includes('tesseract')) return;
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
