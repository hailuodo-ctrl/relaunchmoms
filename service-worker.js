const CACHE_NAME = 'morning-mind-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/css/styles.css',
  './assets/js/app.js',
  './assets/js/db.js',
  './assets/js/difficulty.js',
  './assets/js/session.js',
  './assets/js/exercises/base.js',
  './assets/js/exercises/b0_breathhold.js',
  './assets/js/exercises/a1_reverse.js',
  './assets/js/exercises/a2_rotating.js',
  './assets/js/exercises/a3_rsvp.js',
  './assets/js/exercises/b1_nback.js',
  './assets/js/exercises/b2_stroop.js',
  './assets/js/exercises/b3_rotation.js',
  './assets/js/exercises/b4_schulte.js',
  './assets/js/exercises/b5_mirror.js',
  './assets/js/exercises/b6_cross.js',
  './assets/js/exercises/b7_math.js',
  './assets/js/exercises/b8_oddout.js',
  './assets/js/exercises/b9_spatial.js',
  './assets/js/exercises/b10_breathing.js',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Pre-caching offline assets');
      return cache.addAll(ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Cache First Strategy
self.addEventListener('fetch', (event) => {
  // Only handle GET requests and local/http schemes
  if (event.request.method !== 'GET') return;
  
  const url = new URL(event.request.url);
  if (!url.protocol.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return cached asset, fetch in background to update cache (stale-while-revalidate)
        fetch(event.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
          }
        }).catch(() => { /* Ignore network failure offline */ });
        
        return cachedResponse;
      }
      
      // Fallback to network
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        
        // Cache new dynamically requested assets
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        
        return networkResponse;
      });
    })
  );
});
