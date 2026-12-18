// LT Quest — Service Worker: the voice (requests to …/translate_tts) + 🔔 reminders (push / notificationclick, below).
// Every other request is not touched,
// so the site itself loads and updates exactly as without it.
// Google sends no CORS header → the page can't read the sound, but the worker can keep the (opaque) answer in
// Cache API and give it back to the <audio>: instant on the next play, after a reload, without network.
// Key: "lt:" + text (own voice: "lt@ingute:" + text) (trimmed, spaces collapsed, lower case, punctuation kept) → TTS_KEY_URL + encodeURIComponent(key).
// A new sound goes to the TEMP cache; the page (js/sound.js ttsPlaying) moves it to the main cache only when the
// <audio> really started playing — an error / 429 / empty answer never stays. Limit + LRU: js/sound.js.
const TTS_MAIN = "ltq-tts-v1", TTS_TEMP = "ltq-tts-tmp", TTS_KEY_URL = "https://ltq-tts.invalid/";
const ttsKey = (lang, text) => (lang || "lt") + ":" + String(text || "").trim().replace(/\s+/g, " ").toLowerCase();

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.pathname.endsWith("/translate_tts")) return;
  // our own voice (…&v=ingute) has its own key: "lt@ingute:" + text — js/sound.js ttsKeyFor
  const v = u.searchParams.get("v"), tl = (u.searchParams.get("tl") || "lt") + (v ? "@" + v : "");
  const key = TTS_KEY_URL + encodeURIComponent(ttsKey(tl, u.searchParams.get("q")));
  e.respondWith((async () => {
    try { const hit = await caches.match(key, {cacheName: TTS_MAIN}); if (hit) return hit; } catch(err){}
    // no Range header: the whole file (a 200 to the media element's range request is fine)
    // our server answers with CORS → a readable answer (checked here, small in the quota); Google → opaque
    const r = await fetch(u.href, {mode: v ? "cors" : "no-cors", credentials: "omit", referrerPolicy: "no-referrer"});
    // a readable answer that is an error / empty is not kept at all (opaque ones are checked by the page)
    if (r.type === "opaque" || (r.ok && r.headers.get("content-length") !== "0")){
      try { await (await caches.open(TTS_TEMP)).put(key, r.clone()); } catch(err){}   // no room → just play it
    }
    return r;
  })());
});

// 🔔 Reminders (js/push.js, task 11). Firebase is NOT loaded here (no importScripts: without gstatic the voice cache
// must still work) — the push is shown by this worker itself. FCM puts our fields into .data (a data message); a message
// with .notification, or a plain JSON {title, body, link}, works too. Every push ALWAYS shows a notification.
// link: "add" → «➕ Новый» (✨ Создай новый урок), anything else → the lessons.
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch(err){ try { d = {body: e.data.text()}; } catch(err2){} }
  d = d && typeof d === "object" ? d : {};                          // null / a number / a string → still a notification
  const n = d.notification && typeof d.notification === "object" ? d.notification : {}, x = d.data && typeof d.data === "object" ? d.data : {};
  const title = x.title || n.title || d.title || "LT Quest";
  const body = x.body || n.body || d.body || "Пора позаниматься литовским 🇱🇹";
  const link = x.link || d.link || (d.fcmOptions && d.fcmOptions.link) || "";
  e.waitUntil(self.registration.showNotification(title, {body, icon: "icons/icon-192.png", badge: "icons/icon-192.png",
    tag: x.tag || d.tag || "ltq-remind", data: {link}}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const tab = (e.notification.data || {}).link === "add" ? "add" : "lessons";
  const url = new URL("./#" + tab, self.registration.scope).href;
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    const c = list.find(w => w.url.startsWith(self.registration.scope));
    if (c){ try { await c.focus(); } catch(err){} c.postMessage({ltq: "open", tab}); return; }
    await self.clients.openWindow(url);
  })());
});
