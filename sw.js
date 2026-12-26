// تيار — يحفظ ملفات التطبيق عشان يفتح بدون إنترنت (البيانات تنحفظ داخل التطبيق)
const CACHE = "tayar-v15.0";
const SHELL = ["./", "index.html", "lang.js", "app.js", "spots.js", "seasons.js", "app.en.js", "names.en.js", "seasons.en.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.hostname.includes("open-meteo.com") || u.hostname.includes("api.met.no") || u.hostname.includes("tile.openstreetmap") || u.hostname.includes("noaa.gov") || u.hostname.includes("goatcounter") || u.hostname.includes("gebco") || u.hostname.includes("arcgis")) return; // بيانات حية
  // صفحة التطبيق نفسها: من الشبكة مباشرة (آيفون يعرض شاشة سودا إذا رد الـSW بصفحة فيها تحويل)
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request, { cache: "no-store" }).then(r => r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r)
      .catch(() => caches.match("index.html").then(m => m || caches.match("./"))));
    return;
  }
  // ملفات التطبيق: الشبكة أولاً عشان التحديثات توصل، وإذا ما فيه إنترنت من المحفوظ
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && !r.redirected && (u.origin === location.origin || u.hostname.includes("fonts") || u.hostname.includes("cdnjs") || u.hostname.includes("jsdelivr"))) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request).then(m => m || caches.match("index.html"))));
});
