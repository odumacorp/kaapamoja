// Minimal service worker: makes the app installable and shows a friendly page when offline.
const CACHE = "kp-shell-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
  }
});

// Push notifications for new chat messages.
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { /* ignore malformed payloads */ }
  e.waitUntil(self.registration.showNotification(data.title || "Kaa Pamoja", {
    body: data.body || "You have a new message",
    icon: "/icons/192",
    badge: "/icons/192",
    data: { url: data.url || "/app/chats" },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/app/chats";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.includes(url) && "focus" in c) return c.focus();
    return clients.openWindow(url);
  }));
});
