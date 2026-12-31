const prefix = `fencing-mind:${self.registration.scope}:`
const cacheName = `${prefix}__CACHE_VERSION__`
const index = new URL('./index.html', self.registration.scope).href
const assets = new URL('./assets/', self.registration.scope).href
const files = new Set(__APP_FILES__.map((file) => new URL(file, self.registration.scope).href))

self.addEventListener('install', (event) => {
  const requests = Array.from(files, (url) => new Request(url, {
    cache: 'reload',
    ...(url === index ? { integrity: '__INDEX_INTEGRITY__' } : {}),
  }))
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName)
      await cache.addAll(requests)
    } catch (error) {
      await caches.delete(cacheName)
      throw error
    }
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'FENCING_MIND_ACTIVATE_UPDATE' &&
    event.source?.url?.startsWith(self.registration.scope)) {
    event.waitUntil(self.skipWaiting())
  }
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith(prefix))
    // Keep the preceding cache for hashed assets still used by open documents.
    const older = names.indexOf(cacheName)
    if (older > 1) await Promise.all(names.slice(0, older - 1).map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return

  if (request.url.startsWith(new URL('./r08/', self.registration.scope).href)) return
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(cacheName).then(async (cache) => (await cache.match(index)) ?? fetch(request)))
  } else if (files.has(request.url)) {
    // Match the precache request for this fixed URL, including on hosts that vary by Origin.
    event.respondWith(caches.open(cacheName).then(async (cache) => (await cache.match(request.url)) ?? fetch(request)))
  } else if (request.url.startsWith(assets)) {
    event.respondWith((async () => {
      const names = (await caches.keys()).filter((name) => name.startsWith(prefix))
      const preceding = names[names.indexOf(cacheName) - 1]
      return (preceding && await caches.match(request.url, { cacheName: preceding })) || fetch(request)
    })())
  }
})
