self.addEventListener('push', (event) => {
  const data = event.data?.json()
  if (!data || !['msol', 'jitosol', 'sol', 'jup'].includes(data.id)) return
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/assets/mark.svg',
      tag: 'stake-' + data.id,
      data: { id: data.id },
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL('/#/my-watch/' + event.notification.data.id, self.location.origin).href
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const same = windows.find((c) => c.url === url)
      return same ? same.focus() : self.clients.openWindow(url)
    })(),
  )
})
