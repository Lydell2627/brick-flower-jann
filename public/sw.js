/*
 * Keeps a copy of the game on the device, so that it opens without a connection. Progress is
 * not its business: the page keeps that itself, and trades it with the server when it can.
 */

const KEPT = 'garden-1'
/** How long a slow connection gets before the copy is used instead, in ms. */
const PATIENCE = 5000

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== KEPT).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  // The newest page if there is a connection. Everything else never changes under the same name.
  if (request.mode === 'navigate') event.respondWith(page(request))
  else event.respondWith(caches.match(request, { cacheName: KEPT }).then((copy) => copy ?? fetch(request)))
})

async function page(request) {
  const copy = await caches.match('/', { cacheName: KEPT })
  if (!copy) return fetch(request)
  const late = new Promise((resolve) => setTimeout(() => resolve(copy), PATIENCE))
  return Promise.race([fetch(request).catch(() => copy), late])
}

/** The page says what it is made of, once it has loaded all of itself. */
self.addEventListener('message', (event) => {
  if (!Array.isArray(event.data?.keep)) return
  event.waitUntil(
    keep(event.data.keep)
      .catch(() => false)
      .then((ready) => event.ports[0]?.postMessage({ ready })),
  )
})

async function keep(urls) {
  const cache = await caches.open(KEPT)
  const known = new Set((await cache.keys()).map(({ url }) => url))
  await Promise.all(urls.filter((url) => !known.has(url)).map((url) => cache.add(url)))

  // A page and its parts have to be from the same version, or it would open to nothing.
  const fresh = await fetch('/', { cache: 'no-store' })
  if (!fresh.ok || fresh.redirected) return false
  const parts = [...(await fresh.clone().text()).matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map(([, path]) =>
    new URL(path.replaceAll('&amp;', '&'), location.origin).href,
  )
  const here = new Set(urls)
  for (const part of parts) {
    if (here.has(part)) continue
    // Not something this page has loaded: another version, or a part only old browsers use.
    if (!(await cache.match(part))) await cache.add(part)
    here.add(part)
  }
  await cache.put('/', fresh)

  // What the last version needed is only taking up room now.
  const root = new URL('/', location.origin).href
  for (const { url } of await cache.keys()) if (url !== root && !here.has(url)) await cache.delete(url)
  return true
}
