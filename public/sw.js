// The service worker has two small jobs: showing the evening reminder (and
// opening the right screen when it is tapped), and standing in with a plain
// page when the phone is offline. It caches that one page and nothing else —
// the board itself is always read fresh.

const OFFLINE = "/offline.html";
const CACHE = "vb-offline-1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Only whole-page loads, and only when the network fails: a screen that
// cannot be fetched becomes the offline page instead of a browser error.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(OFFLINE).then((page) => page || Response.error()),
    ),
  );
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let reminder;
  try {
    reminder = event.data.json();
  } catch {
    return;
  }
  event.waitUntil(
    self.registration.showNotification(reminder.title, {
      body: reminder.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      // One reminder at a time: a newer one replaces an unread older one.
      tag: "evening",
      data: { url: reminder.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ("focus" in client) {
          // A window this worker does not control cannot be navigated; open
          // the screen in a new one rather than leave the tap doing nothing.
          return client
            .navigate(url)
            .then((moved) => (moved || client).focus())
            .catch(() => self.clients.openWindow(url));
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
