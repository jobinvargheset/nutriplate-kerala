/* ================================================================
   NutriPlate Kerala: offline support (service worker)
   - On install, reads index.html and stores every file it links to,
     so the whole app works without internet after the first visit.
   - The page itself is fetched fresh when online (so updates arrive)
     and falls back to the stored copy when offline.
   - Files carry ?v=N in their address, so a stored copy never goes stale.
   ================================================================ */
'use strict';
const CACHE = 'nutriplate-v1';
const FONT_CACHE = 'nutriplate-fonts';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];

/** Local files that index.html links to (scripts, styles) */
function linkedFiles(html) {
  const out = [];
  html.replace(/(?:src|href)="([^"]+)"/g, (_, u) => {
    if (!/^(https?:|data:|#|mailto:)/.test(u)) out.push('./' + u.replace(/^\.\//, ''));
  });
  return out;
}

async function storeApp() {
  const cache = await caches.open(CACHE);
  const res = await fetch('./index.html', { cache: 'no-cache' });
  const html = await res.clone().text();
  await cache.put('./index.html', res.clone());
  await cache.put('./', res);
  const files = [...new Set([...CORE, ...linkedFiles(html)])].filter(u => u !== './' && u !== './index.html');
  await Promise.all(files.map(u => cache.add(new Request(u, { cache: 'no-cache' })).catch(() => {})));
}

self.addEventListener('install', e => { e.waitUntil(storeApp().then(() => self.skipWaiting())); });

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== FONT_CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

/** Keep only the files the current page links to (drop old ?v= copies) */
async function prune(html) {
  const keep = new Set([...CORE, ...linkedFiles(html)].map(u => new URL(u, self.registration.scope).href));
  const cache = await caches.open(CACHE);
  for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: use the stored copy, refresh it in the background
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith((async () => {
      const cache = await caches.open(FONT_CACHE);
      const hit = await cache.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;

  // The page: fresh when online, stored copy when offline
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) {
          const copy = res.clone();
          cache.put('./index.html', copy.clone());
          copy.text().then(prune).catch(() => {});
        }
        return res;
      } catch {
        return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }

  // Scripts, styles, icons: stored copy first, otherwise fetch and store
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  })());
});

// Tapping a reminder opens (or focuses) NutriPlate on the Today tab
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.includes(self.registration.scope));
    return open ? open.focus() : self.clients.openWindow('./index.html');
  }));
});
