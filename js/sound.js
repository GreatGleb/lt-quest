// LT Quest — sound: own voice Ingutė, then Google voice (retry, then silence — no browser voice), sound mode

// ---------- TTS ----------
// Since 2026-12-25 every course speaks with Google's voice only. A course with ttsOwn (js/langs/) has our own voice first:
// Ingutė (Piper, our server tts/ — js/config.js TTS_OWN_URL; same URL contract as Google's).
// It fails → the same piece at once from Google, and for TTS_OWN_PAUSE_MS every piece goes straight to Google.
// Then the Google Translate voice (unofficial endpoint; needs no Referer → <meta name="referrer" content="no-referrer">).
// The browser's own voice is NOT used: for Lithuanian it is mostly another language reading the letters — worse than
// silence. Google fails → one more try after TTS_RETRY_MS; fails again → this piece stays silent, one toast, and for
// TTS_PAUSE_MS only the cached phrases play (no requests), then Google is tried again.
const TTS_URL = window.LTQ_TTS_URL || "https://translate.google.com/translate_tts";   // tests: a local fake
// tests: LTQ_TTS_URL alone = the fake is the only voice (as before); LTQ_TTS_OWN = a fake own voice, LTQ_TTS_OWN_VOICE = its name
const TTS_OWN = window.LTQ_TTS_OWN !== undefined ? window.LTQ_TTS_OWN
  : window.LTQ_TTS_URL ? "" : (typeof TTS_OWN_URL === "string" ? TTS_OWN_URL : "");
const TTS_OWN_VOICE = window.LTQ_TTS_OWN_VOICE || LANG.ttsOwn || "", TTS_OWN_PAUSE_MS = 60 * 1000;
let ownDownUntil = 0;
// the cache key carries the voice: a sound of Google never stands in for Ingutė's (and old Google sounds don't stay)
const ttsKeyFor = (own, text) => ttsKey(own ? LANG.tts + "@" + TTS_OWN_VOICE : LANG.tts, text);
const TTS_PAUSE_MS = 20 * 1000, TTS_RETRY_MS = 1500;
let TTS_DOWN = t("play.sound.ozvuchkaSeychasNeOtvechaet");     // the toast text; follows a language switch (below); e2e21 compares toasts with it
onUiLang(() => { TTS_DOWN = t("play.sound.ozvuchkaSeychasNeOtvechaet"); });
const ttsCache = new Map();          // text → <audio> of this page load
let ttsAudio = null, gttsBrokenUntil = 0;
let saySilent = false;               // the last piece was skipped: Google unavailable
// Sound mode (per device): "normal" | "slow" (everything slow) | "off" (silence everywhere)
let soundMode = ["normal","slow","off"].includes(store.get("ltq_sound","normal")) ? store.get("ltq_sound","normal") : "normal";
function stopSound(){ sayRun++; if (typeof vidHalt === "function") vidHalt();   // 🎬 js/video.js
  try { if (ttsAudio) ttsAudio.pause(); } catch(e){} endChunk(); }
function applySoundUI(){
  const sc = $("#soundCtl");
  sc.textContent = {normal:"🔊", slow:"🐢", off:"🔇"}[soundMode];
  sc.title = {normal:t("play.sound.zvukObychnyyNazhmiDlya"), slow:t("play.sound.zvukMedlennoNazhmiChtoby"), off:t("play.sound.bezZvukaNazhmiChtoby")}[soundMode];
  sc.classList.toggle("off", soundMode==="off");
  document.querySelectorAll(".sndbtn").forEach(b=>b.classList.toggle("hidden", soundMode==="off"));
  const slowBtn = $("#slowBtn"); if (slowBtn) slowBtn.classList.toggle("hidden", soundMode!=="normal");
}
onUiLang(applySoundUI);
function setSound(m){
  soundMode = m; store.set("ltq_sound", m); applySoundUI();
  const c = $("#combo");
  c.textContent = {normal:t("play.sound.zvukObychnayaSkorost"), slow:t("play.sound.medlennoVezde"), off:t("play.sound.bezZvuka")}[m];
  c.classList.add("show"); clearTimeout(setSound.t); setSound.t = setTimeout(()=>c.classList.remove("show"), 1100);
  if (m === "off"){ stopStory(); stopSound();
    const st = G && G.queue[G.pos];
    if (st && st.type === "listen" && !(G.answers && G.answers[G.pos]) && !$("#play").classList.contains("hidden")) next(); }
  else if (G && G.queue[G.pos] && G.queue[G.pos].type === "learn") saySent(G.queue[G.pos].s);  // let them hear the change
}
$("#soundCtl").onclick = () => setSound({normal:"slow", slow:"off", off:"normal"}[soundMode]);
applySoundUI();

// Google takes at most ~200 characters per request: a longer text (a whole page) is cut into pieces — at sentence
// ends first, then at , ; : —, then at a space — and they play one after another, each its own cache entry.
// say() returns a Promise: resolved when the last piece has finished, or when a new say() / stopSound() cut it off.
const TTS_MAX = 200, TTS_MIN_PIECE = 40;
function ttsChunks(text){
  const out = []; let rest = text.replace(/\s+/g, " ").trim();
  while (rest.length > TTS_MAX){
    const head = rest.slice(0, TTS_MAX + 1);   // a space right after the limit still counts
    let cut = 0;
    for (const re of [/[.!?…]["»”)]*\s/g, /[,;:]\s|\s[—–-]\s/g, /\s/g]){
      let m, last = 0;
      while ((m = re.exec(head))) last = m.index + m[0].length;
      if (last >= TTS_MIN_PIECE || (re.source === "\\s" && last)){ cut = last; break; }
    }
    if (!cut) cut = TTS_MAX;                     // one endless word: cut it hard
    out.push(rest.slice(0, cut).trim()); rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}
let sayRun = 0, chunkDone = null;    // chunkDone: ends the piece playing now (a cut-off piece never hangs)
function endChunk(){ const f = chunkDone; chunkDone = null; if (f) f(); }
// One word alone («Sveiki!», „Ačiū!“) is voiced bare, exactly as a tap on that word: Google reads a single word with «!»
// in another way (longer, other stress) — so the auto-play / 🔊 of a one-word phrase sounded unlike the word itself.
// «?» stays (a question is read as a question). Same text → the same cache entry as the tap.
const TTS_EDGE = /^[„"«»“‚‘'(]+|[.,!;:…"»“”)]+$/g;
function ttsText(text){
  const t = String(text || "").replace(/\s+/g, " ").trim();
  return /\s/.test(t) ? t : t.replace(TTS_EDGE, "") || t;
}
function say(text, slow){
  if (soundMode === "off") return Promise.resolve();
  slow = slow || soundMode === "slow";
  const parts = ttsChunks(ttsText(text));
  if (!parts.length) return Promise.resolve();
  const run = ++sayRun;
  if (typeof vidHalt === "function") vidHalt();   // 🎬 the video never talks over the voice (js/video.js)
  try { if (ttsAudio) ttsAudio.pause(); } catch(e){}
  return (async () => { for (const p of parts){ if (run !== sayRun) return; await sayChunk(p, slow); } })();
}
function sayChunk(text, slow){
  if (typeof actPing === "function") actPing();   // ⏱ listening counts as activity (js/activetime.js)
  return new Promise(resolve => {
    endChunk();
    let fin = false, retry = null;
    const done = () => { if (fin) return; fin = true; clearTimeout(t); clearTimeout(retry); if (chunkDone === done) chunkDone = null; resolve(); };
    chunkDone = done;
    const t = setTimeout(done, 40000);   // a piece that never reports its end (≤200 characters, slow: ~25 s)
    const rec = recUrl(text), ck = rec || text;   // 🎙 a recording of this phrase / word (js/recvoice.js)
    const ownOk = !!TTS_OWN && !!TTS_OWN_VOICE;   // own voice only where the course has one (Ingutė: lt); others: Google only
    const keyOwn = ownOk ? ttsKeyFor(true, text) : null, keyG = ttsKeyFor(false, text);
    // own voice: when it is up, or when this piece is already in the voice cache (plays offline too)
    const useOwn = ownOk && (Date.now() >= ownDownUntil || ttsKnown.has(keyOwn));
    // Google paused after an error: only what is in the voice cache still plays from it (also offline), the rest is silent
    saySilent = !rec && !useOwn && Date.now() < gttsBrokenUntil && !ttsKnown.has(keyG);
    if (saySilent) return done();
    // being fetched ahead right now (ttsAhead) → wait for it instead of asking the server a second time
    const pend = !rec && useOwn && aheadPending.get(keyOwn);
    if (pend) return void pend.then(() => { if (!fin) start(); });
    start();
    function start(){
    // the attempts in order: [🎙 recording] → [own] → Google → Google again after TTS_RETRY_MS
    const steps = (rec ? [{rec: true}] : []).concat(useOwn ? [{own: true}] : [], [{own: false}, {own: false, again: true}]);
    const play = n => {
      const st = steps[n], own = !!st.own, again = !!st.again, key = own ? keyOwn : keyG;
      let a = n ? null : ttsCache.get(ck);
      if (!a){   // the retry: a fresh URL, so no HTTP cache gives the failed answer back (the voice-cache key is the same)
        a = new Audio(st.rec ? rec : own ? TTS_OWN + "?tl=" + LANG.tts + "&v=" + TTS_OWN_VOICE + "&q=" + encodeURIComponent(text)
          : TTS_URL + "?ie=UTF-8&tl=" + LANG.tts + "&client=tw-ob&q=" + encodeURIComponent(text) + (again ? "&r=" + Date.now() : ""));
        a.preload = "auto";
        ttsCache.set(st.rec ? ck : text, a);
      }
      ttsAudio = a;
      a.currentTime = 0;
      a.playbackRate = slow ? 0.7 : 1;   // 🐢 = the same sound (and the same cache entry), only slower
      let failed = false;
      const fail = () => {
        if (failed || fin) return; failed = true; ttsCache.delete(st.rec ? ck : text);
        if (st.rec){ recFail(rec); return play(n + 1); }   // → the usual voice at once
        if (a.error) ttsForget(key);                 // bad / empty answer: never kept
        if (own){ ownDownUntil = Date.now() + TTS_OWN_PAUSE_MS; return play(n + 1); }   // → Google at once
        if (!again){ retry = setTimeout(() => { if (!fin) play(n + 1); }, TTS_RETRY_MS); return; }
        gttsBrokenUntil = Date.now() + TTS_PAUSE_MS; saySilent = true;
        toast(TTS_DOWN);
        done();
      };
      a.onerror = fail;
      a.onended = done;
      a.onplaying = () => { if (!st.rec) ttsPlaying(key); };
      a.play().catch(e => {
        if (e.name === "NotAllowedError") done();        // no autoplay before a click: silence, nothing to wait for
        else if (e.name !== "AbortError") fail();
      });
    };
    play(0);
    }
  });
}

// ---------- 🔮 voice ahead: a round asks for its sounds before they are needed (own voice only) ----------
// A lesson / review / any training knows what it will say: the phrases of the steps still ahead, then the words of their
// phrases (a tap says a word). They go to our server now, ONE at a time, the nearest step first: the server makes each
// sound once (~1 s), the voice cache keeps it, and say() then plays at once. A new step starts a new list (what is done
// stays done). Google is never asked ahead (an unofficial endpoint with limits). A failed answer stops the list.
const TTS_AHEAD_MAX = 150;
const aheadPending = new Map();      // key → Promise of the fetch running now
const aheadDone = new Set();         // keys fetched ahead in this page load (also without a Service Worker: HTTP cache)
let aheadRun = 0;
function ttsAhead(phrases, words){
  if (!TTS_OWN || !TTS_OWN_VOICE || soundMode === "off" || Date.now() < ownDownUntil) return;
  const run = ++aheadRun, seen = new Set(), list = [];
  for (const t of [...(phrases || []), ...(words || [])]) for (const p of ttsChunks(ttsText(t))){
    const key = ttsKeyFor(true, p);
    if (seen.has(key) || ttsKnown.has(key) || aheadDone.has(key)) continue;
    seen.add(key); list.push([p, key]);
  }
  (async () => {
    for (const [p, key] of list.slice(0, TTS_AHEAD_MAX)){
      if (run !== aheadRun || Date.now() < ownDownUntil) return;
      if (ttsKnown.has(key) || aheadDone.has(key)) continue;
      let pr = aheadPending.get(key);
      if (!pr){
        pr = fetch(TTS_OWN + "?tl=" + LANG.tts + "&v=" + TTS_OWN_VOICE + "&q=" + encodeURIComponent(p), {mode: "cors", credentials: "omit"})
          .then(async r => { if (!r.ok) throw new Error("tts " + r.status); await r.arrayBuffer(); aheadDone.add(key); ttsPlaying(key); })
          .finally(() => aheadPending.delete(key));
        aheadPending.set(key, pr);
      }
      try { await pr; } catch(e){ return; }
    }
  })();
}
// the phrases of the steps after `pos` (the one on screen is being said already) + the words of every phrase still ahead
function ttsAheadQueue(queue, pos){
  const steps = (queue || []).slice(pos).filter(q => q && q.s && q.s.tg);
  const later = steps.slice(1).filter(q => !vidUse(q.s)).map(q => q.s.tg);   // 🎬 a phrase with a video needs no voice
  ttsAhead(later, [...new Set(steps.flatMap(q => tokens(q.s.tg)))]);
}

// ---------- voice cache (Service Worker sw.js + Cache API; last use in IndexedDB) ----------
// sw.js keeps a new sound in the TEMP cache; here, once the <audio> really plays, it moves to the main cache.
// At most TTS_LIMIT sounds: the ones not played for the longest are removed. A browser that says "no room" before
// that (Chrome counts every opaque answer as ~2.8 MB) → the 2 oldest go and the save is tried again.
// No Service Worker / Cache API / IndexedDB (private mode, old browser) → the voice works as before, without cache.
const TTS_MAIN = "ltq-tts-v1", TTS_TEMP = "ltq-tts-tmp", TTS_KEY_URL = "https://ltq-tts.invalid/";
const TTS_LIMIT = window.LTQ_TTS_LIMIT || 600, TTS_EVICT = 2;
const ttsKey = (lang, text) => (lang || LANG.tts) + ":" + String(text || "").trim().replace(/\s+/g, " ").toLowerCase();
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
