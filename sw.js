// Shows reminders even when the app is closed.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch { /* show the default below */ }
  e.waitUntil(self.registration.showNotification(m.title || 'TeraLog', {
    body: m.body || 'Open the app to see what is new.', tag: m.tag || 'win', icon: 'icon-192.png', data: { view: m.view || 'today', client: m.client },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const { view = 'today', client } = e.notification.data || {};
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0];
    if (!open) return self.clients.openWindow(`./#${client ? `client=${client}` : view}`);
    open.postMessage({ view, client }); return open.focus();
  })());
});
