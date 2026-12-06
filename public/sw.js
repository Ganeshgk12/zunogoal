const CACHE_NAME = 'productivity-zuno-v3';
const STATIC_CACHE = 'productivity-static-zuno-v3';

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
    icon: '/__l5e/assets-v1/077df6da-47a7-475b-b464-8cee9e93a965/icon-192.png',
    badge: '/__l5e/assets-v1/2ac5cc23-0865-4a38-804d-a2dd0f0d9066/badge.png',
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
