const CACHE_NAME = 'chessium-v93';
const PRECACHE = [
  './',
  './index.html',
  './og-chessium.jpg',
  './css/styles.css',
  './js/i18n.js',
  './js/data.js',
  './js/audio.js',
  './js/local2p.js',
  './js/pro_features.js',
  './js/bot_dialogue.js',
  './js/firebase-client.js',
  './js/app.js',
  './chess.min.js',
  './piece/magnetic_bp.svg',
  './piece/chessboart_bn.svg',
  './stockfish-19-lite-single.js',
  './stockfish-19-lite-single.wasm',
  './firebase-applet-config.json',
  './manifest.webmanifest',
  './favicon.ico',
  './pwa-192x192.png',
  './pwa-512x512.png',
  './pwa-maskable-512x512.png',
  './apple-touch-icon.png',
  './sound/wood/Move.mp3',
  './sound/wood/Capture.mp3',
  './sound/wood/Castle.mp3',
  './sound/wood/Check.mp3',
  './sound/wood/Select.mp3',
  './sound/wood/Confirmation.mp3',
  './sound/wood/GenericNotify.mp3',
  './sound/wood/LowTime.mp3',
  './sound/wood/Error.mp3',
  './sound/wood/Victory.mp3',
  './sound/wood/Defeat.mp3',
  './sound/wood/Draw.mp3',
  './sound/tournament/Move.mp3',
  './sound/tournament/Capture.mp3',
  './sound/tournament/Castle.mp3',
  './sound/tournament/Check.mp3',
  './sound/tournament/Error.mp3',
  './sound/tournament/LowTime.mp3',
  './sound/tournament/Victory.mp3',
  './sound/tournament/Defeat.mp3',
  './sound/tournament/Draw.mp3',
  './assets/aistudio/1796429104360_b7c84669.png',
  './assets/aistudio/1798264066193_fad6c9c9.jpg',
  './assets/aistudio/1796359784723_3bb46565.jpg',
  './assets/aistudio/1796359859014_cc292095.jpg',
  './assets/aistudio/1796360462086_1a0b4c68.jpg',
  './assets/aistudio/1796360616388_46e71299.jpg',
  './assets/aistudio/1796360800265_8cff2524.jpg',
  './assets/aistudio/1796361048526_f12517d3.jpg',
  './assets/aistudio/file_0000000021a481f4beacd3d27448087d_49a86194.png',
  './assets/aistudio/file_00000000f1b882109c13d8ce4f0b6869_29adea8f.png',
  './assets/aistudio/1797186374946_3cda1ecf.jpg',
  './assets/aistudio/image_8f929c72_1524f0f3.jpg',
  './assets/aistudio/1797199729538_dc7ab514.jpg',
  './assets/aistudio/1797200164835_af85d440.jpg',
  './assets/aistudio/1797287788060_ed935f93.jpg',
  './assets/aistudio/1797288207746_c611f688.jpg',
  './assets/aistudio/1797287961701_73cb9b9f.jpg',
  './assets/aistudio/1797288379867_3059fa95.jpg',
  './assets/aistudio/1797289506036_1cd8b78b.jpg',
  './assets/aistudio/1797290900946_adecf751.jpg',
  './assets/aistudio/1797290799246_5c291c0f.jpg',
  './assets/aistudio/1797290764342_87db0504.jpg',
  './assets/aistudio/chessium-coach-v8_d44d38e8.html',
  './assets/aistudio/chessium-coach-glasses-v6-restored_e65ac5b2.html',
  './assets/aistudio/chessium-coach-hoodie-v2_cacb136e.html?v=2',
  './assets/aistudio/chessium-coach-girl-v4_bc50bb18.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE.map((url) => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.pathname.includes('/api/')) return;

  const isSameOrigin = url.origin === self.location.origin;
  const isExternalAsset = url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'www.gstatic.com';
  if (!isSameOrigin && !isExternalAsset) return;

  const isPuppetAsset = isSameOrigin && /\/assets\/aistudio\/.*\.html$/i.test(url.pathname);
  const isAppShell = isSameOrigin && !isPuppetAsset && (
    event.request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    /\.(html|css|js|webmanifest|json)$/i.test(url.pathname)
  );

  // Network-first for HTML/CSS/JS/manifest so app updates apply immediately, falling back to cache offline
  if (isAppShell) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, copy.clone());
              if (url.search) cache.put(url.pathname, copy);
            });
          }
          return res;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }).then((c) => c || caches.match('./index.html') || caches.match('/index.html')))
    );
    return;
  }

  // Cache-first for heavy static assets (.wasm, portraits, CDN piece SVGs, Firebase SDK)
  const cacheableAsset =
    isSameOrigin ||
    url.hostname === 'cdn.jsdelivr.net' ||
    url.hostname === 'www.gstatic.com';

  if (isPuppetAsset) {
    const vParam = url.searchParams.get('v');
    const cacheKey = vParam ? `${url.origin}${url.pathname}?v=${encodeURIComponent(vParam)}` : `${url.origin}${url.pathname}`;
    event.respondWith(
      caches.match(cacheKey).then((cached) => {
        if (cached) return cached;
        return fetch(event.request, { cache: 'no-store' }).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  if (cacheableAsset) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        });
      })
    );
  }
});
