// The service worker exists for one job: showing the evening reminder and
// opening the right screen when it is tapped. It caches nothing.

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
