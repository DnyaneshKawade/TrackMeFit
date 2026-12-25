// Service worker: lets the app open without a connection and makes it
// installable. Pages and built files are cached as they load; Supabase
// requests (sign-in and data) always go to the network. Phone alerts
// (T-163) arrive as push messages and open the app when tapped.
//
// Speed (T-299): the app's page and its main files are saved when this
// version installs. The app then opens from the phone's copy at once, and
// a fresh copy of the page is fetched in the background for next time.
const CACHE = 'tmf-v1'
// Filled in by the build with this version's main files.
const SHELL = []

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // One missing file must not stop the rest, so each is saved alone.
      .then((c) => Promise.all(['/', ...SHELL].map((f) => c.add(f).catch(() => {}))))
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return

  // The app's page: the saved copy at once, refreshed in the background.
  // With no saved copy yet, the network answers.
  const plainPage = /\.html$/.test(url.pathname) && url.pathname !== '/index.html'
  if (req.mode === 'navigate' && !plainPage) {
    const fresh = fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone()
        event.waitUntil(caches.open(CACHE).then((c) => c.put('/', copy)))
      }
      return res
    })
    event.respondWith(caches.match('/').then((hit) => hit || fresh.catch(() => Response.error())))
    event.waitUntil(fresh.then(() => {}, () => {}))
    return
  }

  // Plain pages such as /privacy.html: network first, saved copy when offline.
  if (req.mode === 'navigate') {
    const key = url.pathname
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(key, copy))
          return res
        })
        .catch(() => caches.match(key)),
    )
    return
  }

  // Built files have content hashes in their names, so a cached copy never goes stale.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        }),
    ),
  )
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Track Me Fit', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: data.kind || 'tmf',
      data: { url: data.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => 'focus' in c)
      return open ? open.focus() : self.clients.openWindow(url)
    }),
  )
})
