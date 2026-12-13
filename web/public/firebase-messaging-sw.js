/* Firebase Cloud Messaging service worker. Config comes from the admin panel via the registration URL. */
/* global importScripts, firebase */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const cfg = JSON.parse(new URL(self.location.href).searchParams.get('config') || '{}');
if (cfg.apiKey) {
  firebase.initializeApp(cfg);
  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const n = payload.notification || {};
    const d = payload.data || {};
    self.registration.showNotification(n.title || d.title || 'BuySellAdda', {
      body: n.body || d.body || '', icon: '/icon-192.png', badge: '/favicon.png', image: n.image, data: { link: d.link || '/' },
    });
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { c.navigate(link); return c.focus(); }
    return clients.openWindow(link);
  }));
});
