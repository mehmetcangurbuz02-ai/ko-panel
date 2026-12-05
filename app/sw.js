/* FARM: uygulama dosyalarını önbelleğe alır. Önce internetten dener (güncel kalsın), internet yoksa önbellekten açar.
   Veri istekleri (başka adresler) buradan geçmez. */
var V = "farm-v1";
var SHELL = ["./", "index.html", "app.css", "app.js", "config.js", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (/\.mp4$/.test(u.pathname)) return;   /* video parça parça istenir, önbelleğe alınmaz: doğrudan internetten */
  e.respondWith(fetch(e.request).then(function (r) {
    if (r && r.ok) { var copy = r.clone(); caches.open(V).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match("index.html"); });
  }));
});
/* Telefona bildirim: sunucudan gelen uyarı gösterilir. Aynı türden yenisi eskisinin yerine geçer ve yine titretir. */
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  e.waitUntil(self.registration.showNotification(String(d.t || "FARM"), {
    body: String(d.b || ""), tag: String(d.tag || "farm"), renotify: true, requireInteraction: true,
    icon: "icon-192.png", badge: "icon-192.png", vibrate: [300, 150, 300, 150, 300], data: { url: String(d.url || "") }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "";
  if (!/^#[a-z]{2,12}$/.test(url)) url = "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if ("focus" in cs[i]) { cs[i].postMessage({ farmGo: url }); return cs[i].focus(); }
    }
    return self.clients.openWindow("./" + url);
  }));
});
