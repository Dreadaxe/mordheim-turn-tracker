const prefix = 'mordheim:' + self.registration.scope + ':';
const cacheName = prefix + '__CACHE_VERSION__';
const scope = new URL(self.registration.scope);
const index = new URL('index.html', scope).href;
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
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isAppPage = url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === new URL(index).pathname);
  if (request.mode === 'navigate' ? !isAppPage : !files.includes(request.url)) return;
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(request.mode === 'navigate' ? index : request)) ?? fetch(request)));
});
