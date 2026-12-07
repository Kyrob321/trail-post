// Offline support, so the app still opens on a trail with no signal.
// Page and notes: try the network first (always fresh), fall back to the saved copy.
// Everything else (versioned scripts, styles, icons): saved copy first, it never changes under the same ?v=.
const CACHE = 'trailpost-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fresh = e.request.mode === 'navigate' || u.pathname.endsWith('notes.json') || u.pathname.endsWith('/');
  if (fresh) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request.mode === 'navigate' ? './' : u.pathname, c)); return r; })
      .catch(() => caches.match(e.request.mode === 'navigate' ? './' : u.pathname)));
  } else {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); } return r; })));
  }
});
