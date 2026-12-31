// Retires the offline worker installed by the first version of Tracker.
// Browsers that still run it check this address for updates; this version clears its caches,
// removes itself and reloads open tabs, so they load the current app straight from the network.
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key)))
      await self.registration.unregister()
      const tabs = await self.clients.matchAll({ type: 'window' })
      tabs.forEach((tab) => tab.navigate(tab.url))
    })()
  )
})
