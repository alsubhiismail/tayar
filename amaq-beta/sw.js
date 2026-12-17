// يحفظ ملفات النسخة التجريبية عشان تفتح بدون إنترنت (الملاحة بالـGPS)
const CACHE = "tayar-amaq-v10";
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "index.html", "app.js?v=10", "spots.js?v=4", "seasons.js", "icons/icon-192.png"]).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("tayar-amaq") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.hostname.includes("open-meteo") || u.hostname.includes("noaa.gov") || u.hostname.includes("goatcounter")) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match("index.html"))));
});
