// Cozy Racers — bump with GAME_VERSION in js/config.js
const CACHE = 'cozy-racers-1.3.002';

const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/config.js',
  './js/save.js',
  './js/audio.js',
  './js/particles.js',
  './js/sprites.js',
  './js/game.js',
  './js/main.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './apple-touch-icon.png',
  './art/cover.jpg',
  './assets/tiles/road_strip.png',
  './assets/tiles/grass.png',
  './assets/tiles/grass2.png',
  './assets/objects/tree_small.png',
  './assets/objects/tree_large.png',
  './assets/cars/car_red_1.png',
  './assets/cars/car_blue_1.png',
  './assets/cars/car_green_1.png',
  './assets/cars/car_yellow_1.png',
  './assets/cars/car_black_1.png',
  './assets/cars/car_blue_2.png',
  './assets/objects/oil.png',
  './assets/objects/nitro.png',
];

function precacheAll(cache) {
  return Promise.allSettled(
    ASSETS.map(url =>
      cache.add(url).catch(err => console.warn('[sw] precache failed', url, err))
    )
  );
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(precacheAll).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && /^cozy-racers-\d/.test(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING' || (e.data && e.data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
});

function sameOrigin(url) {
  try { return new URL(url).origin === self.location.origin; }
  catch { return false; }
}

function networkFirst(request) {
  // Bypass HTTP cache so GitHub Pages / browser etags cannot pin an old shell.
  return fetch(request, { cache: 'no-store' }).then(res => {
    if (res.ok && sameOrigin(request.url)) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(request, copy));
    }
    return res;
  }).catch(() => caches.match(request).then(hit => hit || Response.error()));
}

function cacheFirst(request) {
  return caches.match(request).then(hit => hit ||
    fetch(request).then(res => {
      if (res.ok && sameOrigin(request.url)) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(request, copy));
      }
      return res;
    }));
}

function isShell(url) {
  const path = new URL(url).pathname;
  return path.endsWith('.html') || path.endsWith('/') ||
    path.includes('/css/') || path.includes('/js/') ||
    path.endsWith('manifest.webmanifest') || path.endsWith('/sw.js');
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (!sameOrigin(e.request.url)) return;
  if (e.request.mode === 'navigate' || isShell(e.request.url)) {
    e.respondWith(networkFirst(e.request));
    return;
  }
  e.respondWith(cacheFirst(e.request));
});
