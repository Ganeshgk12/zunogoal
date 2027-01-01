const CACHE_NAME = 'productivity-zuno-v5';
const STATIC_CACHE = 'productivity-static-zuno-v5';

const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
];

// Install event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME && name !== STATIC_CACHE)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch event - Network first, fallback to cache
self.addEventListener('fetch', (event) => {
  // Only the app's own files are cached. Sign-in, data and file requests go straight to the
  // network, so private responses are never stored and real errors are not reported as a 503.
  const url = new URL(event.request.url);
  const isOwnFile = url.origin === self.location.origin && !url.pathname.startsWith('/api/');
  if (event.request.method !== 'GET' || !isOwnFile) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const responseClone = response.clone();
        if (response.status === 200) {
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then((response) => {
          if (response) {
            return response;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
          return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        });
      })
  );
});

// Background sync for offline support
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasks());
  }
});

async function syncTasks() {
  console.log('Syncing tasks...');
}

// Push notifications (task reminders)
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = { title: 'Reminder', body: event.data ? event.data.text() : '' };
  }

  const title = payload.title || 'Task reminder';
  const options = {
    body: payload.body || '',
    icon: '/__l5e/assets-v1/bd5b8052-15f6-4f07-851e-66f4054a1846/black-icon-192.png',
    badge: '/__l5e/assets-v1/fdbf51e2-0d1d-4242-9d3e-8937638f44df/notify-badge.png',
    tag: payload.tag || 'task-reminder',
    renotify: true,
    vibrate: [200, 100, 200, 100, 200],
    requireInteraction: true,
    silent: false,
    timestamp: Date.now(),
    data: { url: payload.url || '/', audioUrl: payload.audioUrl || null },
  };

  event.waitUntil(
    (async () => {
      await self.registration.showNotification(title, options);

      // If the app is open anywhere, ask it to speak the custom reminder tone.
      if (payload.audioUrl) {
        const clientList = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of clientList) {
          client.postMessage({ type: 'play-reminder-tone', url: payload.audioUrl });
        }
      }
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
