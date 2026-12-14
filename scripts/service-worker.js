const prefix = `fencing-mind:${self.registration.scope}:`
const cacheName = `${prefix}__CACHE_VERSION__`
const index = new URL('./index.html', self.registration.scope).href
const files = new Set(__APP_FILES__.map((file) => new URL(file, self.registration.scope).href))

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([...files])))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return

  if (request.mode === 'navigate') {
    event.respondWith(caches.open(cacheName).then(async (cache) => (await cache.match(index)) ?? fetch(request)))
  } else if (files.has(request.url)) {
    // Match the precache request for this fixed URL, including on hosts that vary by Origin.
    event.respondWith(caches.open(cacheName).then(async (cache) => (await cache.match(request.url)) ?? fetch(request)))
  }
})
