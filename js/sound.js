// LT Quest — sound: Google voice with browser fallback, sound mode

// ---------- TTS ----------
let ltVoice = null;
function pickVoice(){ try{ ltVoice = speechSynthesis.getVoices().find(v=>/^lt/i.test(v.lang)) || null }catch(e){} }
if ("speechSynthesis" in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function sayBrowser(text, slow){
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "lt-LT"; if (ltVoice) u.voice = ltVoice; u.rate = slow ? .6 : .85;
  speechSynthesis.speak(u);
}
// Google Translate voice (unofficial endpoint; needs no Referer → <meta name="referrer" content="no-referrer">).
// Falls back to the browser voice if it fails: for TTS_PAUSE_MS only the cached phrases use Google, then it is tried again.
const TTS_URL = window.LTQ_TTS_URL || "https://translate.google.com/translate_tts";   // tests: a local fake
const TTS_PAUSE_MS = 2 * 60 * 1000;
const ttsCache = new Map();          // text → <audio> of this page load
let ttsAudio = null, gttsBrokenUntil = 0;
let sayUsedBrowser = false;          // the last say() went to the browser voice (story read-through waits on it)
// Sound mode (per device): "normal" | "slow" (everything slow) | "off" (silence everywhere)
let soundMode = ["normal","slow","off"].includes(store.get("ltq_sound","normal")) ? store.get("ltq_sound","normal") : "normal";
function stopSound(){ try { if (ttsAudio) ttsAudio.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch(e){} }
function applySoundUI(){
  const sc = $("#soundCtl");
  sc.textContent = {normal:"🔊", slow:"🐢", off:"🔇"}[soundMode];
  sc.title = {normal:"Звук: обычный — нажми для медленного", slow:"Звук: медленно — нажми, чтобы выключить", off:"Без звука — нажми, чтобы включить"}[soundMode];
  sc.classList.toggle("off", soundMode==="off");
  document.querySelectorAll(".sndbtn").forEach(b=>b.classList.toggle("hidden", soundMode==="off"));
  const slowBtn = $("#slowBtn"); if (slowBtn) slowBtn.classList.toggle("hidden", soundMode!=="normal");
}
function setSound(m){
  soundMode = m; store.set("ltq_sound", m); applySoundUI();
  const c = $("#combo");
  c.textContent = {normal:"🔊 Звук: обычная скорость", slow:"🐢 Медленно — везде", off:"🔇 Без звука"}[m];
  c.classList.add("show"); clearTimeout(setSound.t); setSound.t = setTimeout(()=>c.classList.remove("show"), 1100);
  if (m === "off"){ stopStory(); stopSound();
    const st = G && G.queue[G.pos];
    if (st && st.type === "listen" && !(G.answers && G.answers[G.pos]) && !$("#play").classList.contains("hidden")) next(); }
  else if (G && G.queue[G.pos] && G.queue[G.pos].type === "learn") say(G.queue[G.pos].s.lt);  // let them hear the change
}
$("#soundCtl").onclick = () => setSound({normal:"slow", slow:"off", off:"normal"}[soundMode]);
applySoundUI();

function say(text, slow){
  if (soundMode === "off") return;
  slow = slow || soundMode === "slow";
  text = String(text||"").trim().slice(0,200);
  if (!text) return;
  try { if (ttsAudio) ttsAudio.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch(e){}
  const key = ttsKey("lt", text);
  // Google paused after an error: only what is in the voice cache still plays from it (also offline)
  sayUsedBrowser = Date.now() < gttsBrokenUntil && !ttsKnown.has(key);
  if (sayUsedBrowser) return sayBrowser(text, slow);
  let a = ttsCache.get(text);
  if (!a){
    a = new Audio(TTS_URL + "?ie=UTF-8&tl=lt&client=tw-ob&q=" + encodeURIComponent(text));
    a.preload = "auto";
    ttsCache.set(text, a);
  }
  ttsAudio = a;
  a.currentTime = 0;
  a.playbackRate = slow ? 0.7 : 1;   // 🐢 = the same sound (and the same cache entry), only slower
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return; fellBack = true; ttsCache.delete(text);
    if (a.error){ gttsBrokenUntil = Date.now() + TTS_PAUSE_MS; ttsForget(key); }   // bad / empty answer: never kept
    sayBrowser(text, slow);
  };
  a.onerror = fallback;
  a.onplaying = () => ttsPlaying(key);
  a.play().catch(e => { if (e.name !== "AbortError" && e.name !== "NotAllowedError") fallback(); });
}

// ---------- voice cache (Service Worker sw.js + Cache API; last use in IndexedDB) ----------
// sw.js keeps a new sound in the TEMP cache; here, once the <audio> really plays, it moves to the main cache.
// At most TTS_LIMIT sounds: the ones not played for the longest are removed. A browser that says "no room" before
// that (Chrome counts every opaque answer as ~2.8 MB) → the 2 oldest go and the save is tried again.
// No Service Worker / Cache API / IndexedDB (private mode, old browser) → the voice works as before, without cache.
const TTS_MAIN = "ltq-tts-v1", TTS_TEMP = "ltq-tts-tmp", TTS_KEY_URL = "https://ltq-tts.invalid/";
const TTS_LIMIT = window.LTQ_TTS_LIMIT || 300, TTS_EVICT = 2;
const ttsKey = (lang, text) => (lang || "lt") + ":" + String(text || "").trim().replace(/\s+/g, " ").toLowerCase();
const ttsKeyUrl = key => TTS_KEY_URL + encodeURIComponent(key);
const ttsKnown = new Set();          // keys in the main cache (sync check for say())
const ttsUsed = new Map();           // key → last play (ms)
const ttsOn = () => { try { return !!(window.caches && navigator.serviceWorker); } catch(e){ return false; } };
let ttsDb = null, ttsQueue = Promise.resolve();
const ttsRun = fn => (ttsQueue = ttsQueue.then(fn).catch(e => console.warn("tts cache", e)));
function ttsIdb(){
  return new Promise(res => {
    try {
      const r = indexedDB.open("ltq-tts", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("used", {keyPath: "k"});
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch(e){ res(null); }
  });
}
function ttsMeta(op, v){             // "all" → [{k, t}] | "put" {k, t} | "del" k; no IndexedDB → nothing
  if (!ttsDb) return Promise.resolve(op === "all" ? [] : null);
  return new Promise(res => {
    try {
      const st = ttsDb.transaction("used", op === "all" ? "readonly" : "readwrite").objectStore("used");
      const r = op === "all" ? st.getAll() : op === "put" ? st.put(v) : st.delete(v);
      r.onsuccess = () => res(r.result); r.onerror = () => res(op === "all" ? [] : null);
    } catch(e){ res(op === "all" ? [] : null); }
  });
}
function ttsTouch(key, t = Date.now()){ ttsUsed.set(key, t); return ttsMeta("put", {k: key, t}); }
// the oldest first; keys without a recorded play (no IndexedDB) count as the oldest, in the cache's own order
const ttsOldest = () => [...ttsKnown].sort((a, b) => (ttsUsed.get(a) || 0) - (ttsUsed.get(b) || 0));
async function ttsDrop(keys){
  const c = await caches.open(TTS_MAIN);
  for (const k of keys){ await c.delete(ttsKeyUrl(k)); ttsKnown.delete(k); ttsUsed.delete(k); await ttsMeta("del", k); }
}
// <audio> started playing: a sound from the temp cache → main cache; one already there → its last use is now
function ttsPlaying(key){
  if (!ttsOn()) return;
  ttsRun(async () => {
    if (ttsKnown.has(key)) return ttsTouch(key);
    const tmp = await caches.open(TTS_TEMP), url = ttsKeyUrl(key), r = await tmp.match(url);
    if (!r) return;                   // not through the worker (first page load, no worker) → nothing to keep
    const main = await caches.open(TTS_MAIN);
    if (ttsKnown.size >= TTS_LIMIT) await ttsDrop(ttsOldest().slice(0, ttsKnown.size - TTS_LIMIT + 1));
    for (let tries = 0; ; tries++){
      try { await main.put(url, r.clone()); break; }
      catch(e){
        if (e.name !== "QuotaExceededError" || !ttsKnown.size || tries >= 5){ await tmp.delete(url); return; }
        await ttsDrop(ttsOldest().slice(0, TTS_EVICT));   // no room yet → the 2 oldest go, try again
      }
    }
    await tmp.delete(url);
    ttsKnown.add(key); await ttsTouch(key);
  });
}
// a sound that failed (error / 429 / empty): out of both caches, so the next say() asks the network again
function ttsForget(key){
  if (!ttsOn()) return;
  ttsRun(async () => {
    await (await caches.open(TTS_TEMP)).delete(ttsKeyUrl(key));
    if (ttsKnown.has(key)) await ttsDrop([key]);
  });
}
// start: worker + what the cache already has (a cache entry without IndexedDB data is kept, its use unknown)
function ttsInit(){
  if (!ttsOn()) return;
  try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch(e){ return; }
  ttsRun(async () => {
    ttsDb = await ttsIdb();
    await caches.delete(TTS_TEMP);    // sounds never played to the end of a past visit
    const keys = (await (await caches.open(TTS_MAIN)).keys()).map(r => decodeURIComponent(r.url.slice(TTS_KEY_URL.length)));
    const meta = await ttsMeta("all"), have = new Set(keys);
    keys.forEach(k => ttsKnown.add(k));
    for (const m of meta){ if (have.has(m.k)) ttsUsed.set(m.k, m.t); else await ttsMeta("del", m.k); }
    if (ttsKnown.size > TTS_LIMIT) await ttsDrop(ttsOldest().slice(0, ttsKnown.size - TTS_LIMIT));
  });
}
ttsInit();
