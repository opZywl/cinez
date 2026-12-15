// A lista de arquivos e a versão são geradas no build.
const prefix = 'cinez-tickets:' + self.registration.scope + ':'
const cacheName = prefix + '__VERSION__'
const assets = new Set(__ASSETS__.map((path) => new URL(path, self.registration.scope).href))
const tickets = new URL('meus-ingressos', self.registration.scope).pathname.replace(/\/$/, '')
const card = new URL('ingresso', self.registration.scope).pathname.replace(/\/$/, '')
const shell = new URL('index.html', self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([...assets])))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  const path = url.pathname.replace(/\/$/, '')
  const ticketPage = path === tickets || path === card || path.startsWith(`${card}/`)
  if (request.mode === 'navigate' && ticketPage) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(shell)) || Response.error()
    }))
  } else if (assets.has(url.href) && url.href !== shell) {
    // O HTML usa crossorigin para JS e CSS. Procura pela mesma URL pública usada na instalação.
    event.respondWith(caches.open(cacheName).then(async (cache) => (await cache.match(url.href)) || fetch(request)))
  }
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const path = event.notification.data && event.notification.data.path
  const target = new URL(path || 'meus-ingressos', self.registration.scope).href
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const page = open.find((client) => client.url.startsWith(self.registration.scope))
    if (page) {
      await page.focus()
      if (path && page.navigate) await page.navigate(target)
      return
    }
    await self.clients.openWindow(target)
  })())
})
