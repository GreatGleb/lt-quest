// LT Quest — Service Worker: ONLY the voice (requests to …/translate_tts). Every other request is not touched,
// so the site itself loads and updates exactly as without it.
// Google sends no CORS header → the page can't read the sound, but the worker can keep the (opaque) answer in
// Cache API and give it back to the <audio>: instant on the next play, after a reload, without network.
// Key: "lt:" + text (trimmed, spaces collapsed, lower case, punctuation kept) → TTS_KEY_URL + encodeURIComponent(key).
// A new sound goes to the TEMP cache; the page (js/sound.js ttsPlaying) moves it to the main cache only when the
// <audio> really started playing — an error / 429 / empty answer never stays. Limit + LRU: js/sound.js.
const TTS_MAIN = "ltq-tts-v1", TTS_TEMP = "ltq-tts-tmp", TTS_KEY_URL = "https://ltq-tts.invalid/";
const ttsKey = (lang, text) => (lang || "lt") + ":" + String(text || "").trim().replace(/\s+/g, " ").toLowerCase();

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.pathname.endsWith("/translate_tts")) return;
  const key = TTS_KEY_URL + encodeURIComponent(ttsKey(u.searchParams.get("tl"), u.searchParams.get("q")));
  e.respondWith((async () => {
    try { const hit = await caches.match(key, {cacheName: TTS_MAIN}); if (hit) return hit; } catch(err){}
    // no Range header: the whole file (a 200 to the media element's range request is fine)
    const r = await fetch(u.href, {mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer"});
    // a readable answer that is an error / empty is not kept at all (opaque ones are checked by the page)
    if (r.type === "opaque" || (r.ok && r.headers.get("content-length") !== "0")){
      try { await (await caches.open(TTS_TEMP)).put(key, r.clone()); } catch(err){}   // no room → just play it
    }
    return r;
  })());
});
