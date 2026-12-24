/* One service worker for every app in the stack.
   Bump V on every release: that is the only version number to change.
   The sw.js files inside the app folders only import this one, so that phones that
   installed an app before the merge keep their registration and push subscription. */
const V = '2.1.0';
const ROOT = new URL(self.registration.scope.replace(/(myday|kaloria|editorix|lines|suflyor)\/$/, '')).href;
const CACHE = 'jk-' + new URL(ROOT).pathname + '-' + V;
const DIRS = ['', 'myday/', 'kaloria/', 'calendar/', 'editorix/', 'bookmarks/', 'lines/'];
const SHELL = [...DIRS, 'config.js', 'tbmerge.js', 'core/core.js', 'core/core.css', 'myday/app.js', 'myday/styles.css', 'kaloria/app.js', 'kaloria/styles.css', 'kaloria/config.js', 'editorix/config.js', 'bookmarks/app.js',
  ...['myday', 'boards', 'kaloria', 'calendar', 'editorix', 'bookmarks', 'lines'].flatMap((a) => ['core/i18n/' + a + '.js', 'core/icons/' + a + '.png'])].map((p) => ROOT + p);
/* caches of the separate apps from before the merge */
const OLD = /^(boards|kaloria|editorix|myday|lines|suflyor)-v/;
const PREVIEW = /\/next\/$/.test(ROOT);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  const mine = 'jk-' + new URL(ROOT).pathname + '-';
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith(mine) && k !== CACHE) || (!PREVIEW && OLD.test(k))).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'cdn.jsdelivr.net') { // pinned libraries: cache first
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })));
    return;
  }
  if (u.origin !== self.location.origin || !u.href.startsWith(ROOT)) return; // data always comes from the network
  // network first, checked with the server every time; the cache is for offline
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
    if (r.ok && !u.search) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); }
    return r;
  }).catch(async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    if (e.request.mode === 'navigate') { const d = DIRS.find((x) => x && u.href.startsWith(ROOT + x)) || ''; return (await c.match(ROOT + d)) || Response.error(); }
    return Response.error();
  }));
});

/* Kaloria notifications: the text comes from the server (kaloria-push), a tap opens the right screen */
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch (x) { m = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || 'Kaloria', {
    body: m.body || '', tag: m.tag || 'kaloria', icon: ROOT + 'kaloria/icons/kaloria-192-v4.png', badge: ROOT + 'kaloria/icons/kaloria-192-v4.png', data: { go: m.go || 'today' }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || 'today';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = all.find((x) => x.url.startsWith(ROOT + 'kaloria/'));
    if (c) { await c.focus(); c.postMessage({ go }); return; }
    await self.clients.openWindow(ROOT + 'kaloria/?go=' + encodeURIComponent(go));
  })());
});
