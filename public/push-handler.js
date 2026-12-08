// Push notification handler — imported by the VitePWA-generated service worker
// via workbox.importScripts (push-texts.js must be imported first).
// Lives in /public so its URL is stable: /push-handler.js
//
// PHI-safe: the notification never renders the server-supplied title or body.
// Those can contain patient names or lab values. Copy is resolved locally from
// the kind token (see push-texts.js); only the routing URL is taken from the
// payload, and only when it is a same-origin relative path.

/** Language the user picked in the app (src/lib/pushLanguage.ts writes it). */
function readStoredPushLang() {
  if (typeof caches === "undefined") return Promise.resolve(null);
  return caches
    .open("push-prefs")
    .then((cache) => cache.match("/__push-lang"))
    .then((res) => (res ? res.text() : null))
    .catch(() => null);
}

/** Only same-origin app paths may be opened from a notification. */
function safeTargetUrl(value) {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

self.addEventListener("push", (event) => {
  let url = "/";
  let tag = "transplantcare-notification";
  let kind = "default";
  let lang = null;

  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        const data =
          parsed.data && typeof parsed.data === "object" ? parsed.data : {};
        // Current senders nest routing under `data`; older payloads put it at the
        // top level, so both shapes are accepted.
        url = safeTargetUrl(
          typeof data.url === "string" ? data.url : parsed.url,
        );
        if (typeof data.tag === "string") tag = data.tag;
        else if (typeof parsed.tag === "string") tag = parsed.tag;
        if (typeof data.kind === "string") kind = data.kind;
        if (typeof data.lang === "string") lang = data.lang;
      }
    }
  } catch (_) {
    // keep defaults
  }

  event.waitUntil(
    readStoredPushLang().then((stored) => {
      const text = self.resolvePushText(kind, stored || lang);

  const options = {
    body: text.body,
    icon: "/pwa-icon-192.png",
    badge: "/pwa-icon-192.png",
    vibrate: [200, 100, 200],
    tag,
    renotify: true,
    requireInteraction: false,
    data: { url },
  };

      return self.registration.showNotification(text.title, options);
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = safeTargetUrl(
    event.notification.data && event.notification.data.url,
  );

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        try {
          const url = new URL(client.url);
          if (url.origin === self.location.origin && "focus" in client) {
            client.navigate(targetUrl);
            return client.focus();
          }
        } catch (_) {
          // ignore
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
      return null;
    }),
  );
});

// Handle subscription expiry / rotation — re-subscribe silently if possible.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const oldSub = event.oldSubscription;
        const applicationServerKey = oldSub && oldSub.options && oldSub.options.applicationServerKey;
        const newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey || undefined,
        });
        // Notify any open client to persist new subscription.
        const all = await self.clients.matchAll({ includeUncontrolled: true });
        all.forEach((c) =>
          c.postMessage({ type: "PUSH_SUBSCRIPTION_CHANGED", subscription: newSub.toJSON() })
        );
      } catch (e) {
        // swallow — client will detect on next subscribe call
      }
    })(),
  );
});
