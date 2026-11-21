const CACHE_NAME = 'edvoura-shell-v2';
const RUNTIME_CACHE = 'edvoura-runtime-v2';
const QUIZ_CACHE = 'edvoura-quiz-v2';

const CORE_STATIC_ASSETS = [
  '/',
  '/offline',
  '/manifest.json',
  '/favicon.svg',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
];

self.addEventListener('install', (event) => {
  console.log('[Edvoura SW] Installing offline cache shell...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        CORE_STATIC_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn(`[Edvoura SW] Pre-cache skipped for ${url}:`, err);
          })
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[Edvoura SW] Activating new Service Worker version...');
  const expectedCaches = new Set([CACHE_NAME, RUNTIME_CACHE, QUIZ_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (!expectedCaches.has(name) && name.startsWith('edvoura-')) {
              console.log('[Edvoura SW] Purging stale cache:', name);
              return caches.delete(name);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Skip caching non-GET requests and Supabase auth/realtime endpoints
  if (request.method !== 'GET') return;
  if (url.pathname.includes('/auth/v1') || url.pathname.includes('/realtime/v1')) return;

  // 1. Navigation requests (HTML pages): Network-first with cache fallback, then /offline station
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.status === 200) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const offlineFallback = await caches.match('/offline');
          return (
            offlineFallback ||
            new Response(
              `<!DOCTYPE html>
              <html lang="en">
              <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>Edvoura Learning Hub • Offline</title>
                <style>
                  body { margin: 0; padding: 2rem; font-family: system-ui, sans-serif; background: #060E1C; color: white; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; text-align: center; }
                  .card { background: #0B192C; border: 3px solid #1E2E48; border-radius: 24px; padding: 2.5rem; max-width: 480px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
                  h1 { color: #F5C518; margin: 0 0 1rem; font-size: 1.75rem; text-transform: uppercase; font-weight: 900; }
                  p { color: rgba(255,255,255,0.8); line-height: 1.6; margin-bottom: 2rem; }
                  a { display: inline-block; background: #F5C518; color: #060E1C; text-decoration: none; font-weight: 900; text-transform: uppercase; padding: 0.875rem 1.75rem; border-radius: 14px; font-size: 0.875rem; letter-spacing: 0.05em; }
                </style>
              </head>
              <body>
                <div class="card">
                  <h1>🎒 Offline Learning Active</h1>
                  <p>You are currently offline. Your learning progress and answers are being safely stored in your Edvoura Backpack.</p>
                  <a href="/offline">Open Offline Learning Station</a>
                </div>
              </body>
              </html>`,
              { headers: { 'Content-Type': 'text/html' } }
            )
          );
        })
    );
    return;
  }

  // 2. Question Bank & Curriculum API: Network-first, save clone to QUIZ_CACHE, fallback to cache
  if (url.pathname.includes('/api/question-bank/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.status === 200) {
            const copy = response.clone();
            caches.open(QUIZ_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          console.log('[Edvoura SW] Offline: Serving cached question batch...');
          return caches.match(request);
        })
    );
    return;
  }

  // 3. Static Assets (Three.js CDN, SVGs, Fonts, Sounds): Cache-first with network fallback
  if (
    url.hostname.includes('cdnjs.cloudflare.com') ||
    url.hostname.includes('jsdelivr.net') ||
    url.hostname.includes('unpkg.com') ||
    request.destination === 'image' ||
    request.destination === 'font' ||
    request.destination === 'audio' ||
    request.destination === 'script' ||
    request.destination === 'style'
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          // Stale-while-revalidate for background freshness
          fetch(request)
            .then((networkResponse) => {
              if (networkResponse.status === 200) {
                caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
              }
            })
            .catch(() => {});
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        });
      })
    );
  }
});

// Background Sync Event Listener
self.addEventListener('sync', (event) => {
  if (event.tag === 'edvoura-sync-homework' || event.tag === 'edvoura-sync-queue') {
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'EDVOURA_TRIGGER_SYNC' });
        });
      })
    );
  }
});