const prefix = 'mordheim:' + self.registration.scope + ':';
const cacheName = prefix + '__CACHE_VERSION__';
const files = __FILES__.map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    self.clients.claim(),
    caches.keys().then(keys => Promise.all(keys
      .filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key))))
  ]));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    if (request.mode === 'navigate') {
      return (await cache.match(new URL('index.html', self.registration.scope).href)) ?? fetch(request);
    }
    return (await cache.match(request, { ignoreVary: true })) ?? fetch(request);
  }));
});
