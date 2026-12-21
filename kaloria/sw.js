// Офлайн-оболочка: файлы приложения и библиотеки с CDN кэшируются,
// данные Supabase и Open Food Facts всегда идут из сети.
const CACHE = 'kaloria-v1.22.2';
const SHELL = ['./', './index.html', './styles.css', './app.js', './config.js', './manifest.webmanifest', './icons/kaloria-180-v4.png', './icons/kaloria-192-v4.png', './icons/kaloria-512-v4.png', './icons/kaloria-maskable-512-v4.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    })));
    return;
  }
  if (url.origin === self.location.origin) {
    // network-first: свежая версия, если есть сеть; кэш — если нет
    // cache: 'no-cache' — сверяемся с сервером каждый раз (по ETag), а не берём 10-минутную копию браузера
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html'))));
  }
});

// Пуш-уведомления: текст приходит с сервера (kaloria-push), тап открывает нужный экран
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch { m = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || 'Kaloria', {
    body: m.body || '', tag: m.tag || 'kaloria', icon: './icons/kaloria-192-v4.png', badge: './icons/kaloria-192-v4.png', data: { go: m.go || 'today' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = e.notification.data?.go || 'today';
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = list.find((x) => new URL(x.url).pathname.startsWith(new URL(self.registration.scope).pathname));
    if (c) { await c.focus(); c.postMessage({ go }); return; }
    await self.clients.openWindow(new URL(`./?go=${encodeURIComponent(go)}`, self.registration.scope).href);
  })());
});
