'use strict';
// Red primero para los archivos de la app (así llegan las actualizaciones) y caché como respaldo sin internet.
// Subir este número junto con ?v= en index.html y coach/index.html en cada publicación.
const CACHE = 'plan-paola-v24';
const SHELL = ['./', 'index.html', 'styles.css', 'config.js', 'foods.js', 'plans/paola.js', 'plans/anita.js', 'plans/tomas.js', 'data.js', 'core.js', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    })));
    return;
  }
  // Supabase (datos y login) siempre va directo a la red.
  if (url.origin !== location.origin) return;
  // no-cache: siempre se pregunta al servidor si hay versión nueva, así no se mezclan archivos viejos y nuevos.
  const fresh = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' });
  e.respondWith(fresh.then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match(url.pathname.includes('/coach/') ? 'coach/index.html' : 'index.html'))));
});
