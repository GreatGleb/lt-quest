// LT Quest — core: built-in lessons (none), storage, helpers, global state, server calls, saving progress

// ---------- built-in lessons ----------
// The site's own lessons (✓ LT Quest) are pushed here by content/<course>/<ntLang>/builtin.js (js/content.js loads the one of the current course + interface language): the starter chapter «🧳 Svetimas lagaminas».
// Every other lesson is a player's (🔒 личный or 🌐 общий, stage 4.3). The tests add «☕ Café Quest» here
// (tests/fixtures/starter.js via tests/mksite.sh); STARTER is that fixture (null on the site).
var STARTER = null;
// Я2: every lesson pushed here (builtin.js, the test fixture) goes through the normaliser — an old `lt`/`ru` one too (js/norm.js)
const BUILTIN = [];
// Я9: the course hint — a content file of course «sk» writes its phrases as {sk, ru}
BUILTIN.push = (...a) => Array.prototype.push.call(BUILTIN, ...a.map(p => normPack(p, {course: CURRENT_COURSE})));

// ---------- storage (best-effort) ----------
const store = {
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};
// Ключ localStorage с данными игрока: у курса lt — как был (старые браузеры ничего не теряют), у других — с суффиксом «~курс».
// Ключи интерфейса (тема, Aa, звук, ltq_intro, ltq_save…) идут без ckey.
const ckey = name => CURRENT_COURSE === "lt" ? name : name + "~" + CURRENT_COURSE;
// Я3: the config of the learned language (js/langs/<code>.js): the one accessor of everything language-specific
// Я6: a course is a config with `available: true`; a saved one that is gone / not available (a config removed, a draft) → lt.
// `let`: setCourse() (js/langpick.js) switches the course on the fly.
const courseAvailable = c => !!(window.LANGS[c] && window.LANGS[c].available);
const courseList = () => Object.values(window.LANGS).filter(c => c.available);
if (!courseAvailable(CURRENT_COURSE)){
  // a link «?de» while the course is off: not a choice — it must not open German one day. No config at all = its file did not load
  // this time (the network): the saved choice stays
  if (window.LANGS[CURRENT_COURSE]) try { localStorage.removeItem("ltq_course"); } catch(e){}
  CURRENT_COURSE = "lt";
}
// Я9: the course the static Russian texts of index.html name («литовский»): another course rewrites them (js/langpick.js)
const HTML_COURSE = "lt";
// Я9: the cheers of the game in the learned language (LANG.praise); a config without them gets emoji only
const langPraise = () => LANG.praise || {ok: ["✅", "🎉", "💪", "⭐"], bad: "😅", done: ["🏆", "🎉", "💪"]};
let LANG = window.LANGS[CURRENT_COURSE];
// Я9: the course on <html data-course> — its colours (css/style.css «course theme»); set before the first paint by index.html
const courseMark = () => {
  const h = document.documentElement; if (h) h.dataset.course = CURRENT_COURSE;
  // the tab icon: the course's flag (LANG.favicon); none → the one of index.html (lt)
  const ic = document.querySelector && document.querySelector('link[rel="icon"]');
  if (ic){ if (!ic.dataset.def) ic.dataset.def = ic.getAttribute("href"); ic.setAttribute("href", (LANG && LANG.favicon) || ic.dataset.def); }
};
courseMark();
const $ = s => document.querySelector(s);

// ---------- focus after a window / screen closes ----------
// The focused element vanished (hidden / removed) → the focus fell on <body>: Safari's Tab then does nothing until a click.
// focusBack(from): back to where the window was opened from, if it's still on screen; else a clear place of the screen:
// home — the active tab, a lesson — the first button of the card (no text field: a phone would pop its keyboard up).
// The fallback place is only for the keyboard: after a mouse / a tap the focus stays as before (Space pages home etc).
let keyLast = false;
addEventListener("keydown", () => { keyLast = true; }, true);
addEventListener("pointerdown", () => { keyLast = false; }, true);
const canFocus = el => !!(el && el !== document.body && el.isConnected && !el.disabled && el.getClientRects().length
  && !el.classList.contains("used") && getComputedStyle(el).visibility !== "hidden");
function focusBack(from){
  let el = canFocus(from) ? from : null;
  if (!el && keyLast){
    const scr = document.body.dataset.screen;
    const list = scr === "play" ? "#stage button, #play .playbar button" : scr === "home" ? "#home [data-tab].on, #home button" : `#${scr || "home"} button`;
    el = [...document.querySelectorAll(list)].find(canFocus);
  }
  if (el) el.focus({preventScroll: true});
}

// ---------- helpers ----------
let shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]} return a };
// a word = a part with a letter or a digit: a lone dash of a dialogue («– Labas! – sako jis.») is not a word
const isWordPart = w => /[\p{L}\p{N}]/u.test(w);
const tokens = s => s.split(/\s+/).map(w=>w.replace(/^[„"«»“‚‘'(]+|[.,!?;:…"»«“”‘’')]+$/g,"")).filter(isWordPart);
// “…” and „…” go whole; a typographic apostrophe = the plain one (don’t = don't: a phone types ’ by itself)
const norm = s => s.toLowerCase().replace(/[’‘ʼ`´]/g,"'").replace(/[.,!?;:…„"«»“”‚()\-–—]/g,"").replace(/(^|\s)'+|'+(?=\s|$)/g,"$1").replace(/\s+/g," ").trim();
const plain = s => LANG.fold(norm(s));
// «almost»: the same without the diacritics; de: also ue / oe / ae for ü / ö / ä (LANG.digraphs)
const almost = (a, b) => plain(a) === plain(b) || !!LANG.digraphs && plain(LANG.digraphs(norm(a))) === plain(LANG.digraphs(norm(b)));
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// a word that keeps its capital though it is not a name: a German noun («der Hund»), the English «I» (LANG.capital, js/langs/<code>.js)
const capWord = (w, g) => !!LANG.capital && LANG.capital(norm(w), String(g || ""));
function glossFor(s, w){
  const g = s.words||{};
  if (g[w]) return g[w];
  const k = Object.keys(g).find(k=>k.toLowerCase()===w.toLowerCase()) || Object.keys(g).find(k=>norm(k)===norm(w));   // don't / don’t
  return k ? g[k] : null;
}
// Same estimate as assessLevel_ in gas/Code.gs (server is authoritative in cloud mode).
function assessLevel(sentences){
  const SUB = LANG.subWords;
  let words=0, letters=0, long=0, sub=0, commas=0;
  sentences.forEach(s=>{
    const w = s.tg.split(/\s+/).map(x=>x.replace(/[^\p{L}]/gu,"")).filter(Boolean);
    words += w.length; letters += w.reduce((a,x)=>a+x.length,0);
    if (w.length>7) long++;
    if (w.some(x=>SUB.includes(x.toLowerCase()))) sub++;
    commas += (s.tg.match(/,/g)||[]).length;
  });
  const n = sentences.length||1, W = words/n, L = letters/Math.max(words,1);
  const score = 0.45*(W-3) + 0.5*(L-5.5) + 2*(long/n) + 2*(sub/n) + 0.6*(commas/n);
  return { level: score<1?"A1":score<2.5?"A2":score<6.5?"B1":"B2", score: Math.round(score*100)/100 };
}
const sentKey = l => (l.sentences||[]).map(s=>s.tg.toLowerCase()).sort().join("|");
const lessonEmoji = l => l.emoji || (((l.sentences||[])[0]||{}).emoji||[])[0] || "📘";
const lessonCount = l => l.count != null ? l.count : (l.sentences||[]).length;
// a lesson with a YouTube video (js/video.js): the logo of YouTube marks it wherever a lesson / chapter is named.
// The flag comes with a lesson of the list (yt: true, no phrases there), else from the phrases themselves.
const hasVideo = l => !!l && (l.yt === true || (l.sentences || []).some(s => typeof vidSpan === "function" && vidSpan(s)));
const YT_ICON = `<svg class="yt-i" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5.4" fill="#f03"/><path d="M11.2 5.7v8.6l7.4-4.3z" fill="#fff"/></svg>`;
const ytIcon = l => hasVideo(l) ? YT_ICON + " " : "";
const ytBadge = () => ` <span class="lv lv-yt" title="${t("core.home.videoTitle")}">${YT_ICON}${t("core.home.video")}</span>`;
const levelBadge = lv => `<span class="lv lv-${esc(lv||"")}">${esc(lv||"?")}</span>`;
// #banner = the one STATUS line on home that stays while it is true («👤 Ты играешь как гость…»); events go to toast()
function banner(html){ const b=$("#banner"); b.innerHTML=html; b.classList.toggle("hidden",!html); }

// ---------- notifications (toasts) ----------
// Events (added, saved, not saved, error…) — not a line at the top of home that stays forever, but a card that floats in
// at the bottom centre (thumb zone, where the eye is on a phone; like Material snackbars) above the ‹ › island / the
// lesson navbar, and leaves by itself:
// - time by length: 4 s + 60 ms a character, 5–12 s; ⚠️ errors ≥ 9 s, a message with a link ≥ 10 s; ⏳ waits for the
//   next message (it replaces the ⏳ one; opt.keep — a ⏳ that only its owner / ✕ closes: other toasts don't, nor the
//   «at most 3» rule — e.g. «🔔 Включаю напоминания…», js/push.js); the mouse on it / focus in it keeps it, the hidden tab doesn't eat the time;
// - ✕ closes it at once; a click on a link in it closes it too;
// - the same text again → no copy: the shown one starts its time again and pulses; at most 3 at once (the oldest goes);
// - slides + fades in / out (only fades with «reduce motion»); screen readers: polite, ⚠️ assertive (role=alert).
// - in a lesson the bottom holds «Проверить» and the ‹ › navbar → toasts sit at the TOP, right under the progress bar,
//   last ≤ 5 s (⚠️ as usual), and the first tap into the lesson sends the non-⚠️ ones away.
const TOAST_MAX = 3;
const inLesson = () => document.body.dataset.screen === "play";
function toast(html, opt = {}){
  html = String(html || "").trim();
  const box = $("#toasts");
  if (!html || !box) return null;
  const bar = inLesson() && document.querySelector("#play .playbar");
  if (bar) box.style.setProperty("--toast-top", Math.max(8, Math.round(bar.getBoundingClientRect().bottom) + 6) + "px");
  const kind = opt.kind || (/^(⚠️|❌)/u.test(html) ? "err" : /^✅/u.test(html) ? "ok" : /^⏳/u.test(html) ? "wait" : "info");
  [...box.querySelectorAll(".toast.t-wait")].forEach(t => { if (t._html !== html && !t._keep) toastClose(t); });   // ⏳ → its result
  const live = [...box.children].filter(t => !t.classList.contains("out"));
  let t = live.find(x => x._html === html);
  if (t){ toastTimer(t); t.classList.remove("pulse"); void t.offsetWidth; t.classList.add("pulse"); return t; }
  const old = live.filter(x => !x._keep);
  old.slice(0, Math.max(0, live.length - TOAST_MAX + 1)).forEach(toastClose);
  t = document.createElement("div");
  t.className = "toast t-" + kind; t._html = html; t._keep = !!opt.keep;
  if (kind === "err") t.setAttribute("role", "alert");
  t.innerHTML = `<div class="toast-body">${html}</div><button type="button" class="toast-x" aria-label="${I18N.t("core.core.close")}" title="${I18N.t("core.core.close")}">✕</button>`;
  const text = t.querySelector(".toast-body").textContent;
  t._ms = kind === "wait" ? 0 : opt.ms || Math.max(Math.min(inLesson() && kind !== "err" ? 5000 : 12000, Math.max(5000, 4000 + 60 * text.length)),
    kind === "err" ? 9000 : 0, t.querySelector("a,[data-ask],[data-asklist]") ? 10000 : 0);
  t.querySelector(".toast-x").onclick = () => toastClose(t);
  t.addEventListener("click", e => { if (e.target.closest("a")) setTimeout(() => toastClose(t)); });
  t.addEventListener("mouseenter", () => toastHold(t, true));
  t.addEventListener("mouseleave", () => toastHold(t, false));
  t.addEventListener("focusin", () => toastHold(t, true));
  t.addEventListener("focusout", () => toastHold(t, false));
  box.appendChild(t);
  toastTimer(t);
  return t;
}
// (re)start the time of a toast: the full time, or what was left when it was held
function toastTimer(t, left){
  clearTimeout(t._t);
  if (!t._ms || t.classList.contains("out")) return;
  t._left = left != null ? left : t._ms;
  if (t._held || document.hidden) return;
  t._end = Date.now() + t._left;
  t._t = setTimeout(() => toastClose(t), t._left);
}
function toastHold(t, on){
  if (!t._ms || t.classList.contains("out")) return;
  if (on && !t._held){ t._held = true; clearTimeout(t._t); if (t._end) t._left = Math.max(1500, t._end - Date.now()); t._end = 0; }
  else if (!on && t._held){ t._held = false; toastTimer(t, Math.max(2500, t._left)); }
}
document.addEventListener("visibilitychange", () => document.querySelectorAll("#toasts .toast").forEach(t => {
  if (!t._ms || t.classList.contains("out") || t._held) return;
  if (document.hidden){ clearTimeout(t._t); if (t._end) t._left = Math.max(1500, t._end - Date.now()); t._end = 0; }
  else toastTimer(t, t._left);
}));
document.addEventListener("pointerdown", e => {
  if (!inLesson() || (e.target.closest && e.target.closest("#toasts"))) return;
  document.querySelectorAll("#toasts .toast:not(.t-err):not(.t-wait)").forEach(toastClose);
}, true);
function toastClose(t){
  if (!t || t.classList.contains("out")) return;
  clearTimeout(t._t);
  t.style.height = t.offsetHeight + "px";               // fade + slide down, then the gap closes smoothly
  void t.offsetWidth;
  t.classList.add("out");
  const gone = () => t.remove();
  t.addEventListener("transitionend", e => { if (e.propertyName === "height") gone(); });
  setTimeout(gone, 450);
}

// ---------- state ----------
let AUTH = store.get("ltq_auth", null);       // {token, nick}
let CLOUD = false;                            // logged in to the shared Google Sheet
let ADMIN = false;                            // server says this account may bulk-import lessons
let lessons = [];                             // cloud: index (no sentences); guest: full lessons
const lessonCache = {};
let lastInput = "";
const emptyProgress = () => ({ xp:0, sentences:{}, sessions:[], packs:{} });
let progress = emptyProgress();
let xp = 0;
let saveChain = Promise.resolve();
// Unfinished attempts: {v:2, packs:{lessonKey: pack}, attempts:[compact attempt…]} — up to 3 per lesson
let AT = {v:2, packs:{}, attempts:[]};
let G = null;

// ---------- server ----------
// Я2: the body carries `fmt: 2` = «answer me with the phrase fields tg / nt»; a server (or an old tab's request) without it speaks lt / ru.
// Whatever comes back goes through normMsg (js/norm.js) anyway, so an answer in the old format is harmless.
const REQ_TIMEOUT = 15000, LOADER_DELAY = 300;
// connection problems / timeouts are marked .net — the UI offers a retry for them
const netError = m => Object.assign(new Error(m), {net:true});
// Я2: until an answer carries the marker `fmt: 2` (only a server that knows tg/nt sends it) the bodies go in the OLD format (lt/ru) —
// a pre-Я2 server would drop tg/nt phrases silently. Remembered for the tab (sessionStorage) so a reload does not start over.
let WIRE_NEW = (() => { try { return sessionStorage.getItem("ltq_wire") === "2"; } catch(e){ return false; } })();
let CALLS = 0;   // requests on their way (js/version.js waits for them before a reload)
// Я8 (B1): the answer to a request of a course that is no longer the current one is never used for the new course (it would merge
// the old course's progress into the new one): such an answer is dropped with a `stale` error (no message shown, see staleQuiet).
const COURSE_PATHS = new Set(["progress", "session", "srs", "state", "lessons", "lesson", "glosses", "add-lesson", "append-lessons", "lessons-status", "lessons-usage", "lessons-access", "admin-import"]);
const staleQuiet = e => !!(e && e.stale);
const playerStale = () => Object.assign(new Error("the player changed while the request was on its way"), {stale: true, player: true});
const playerNow = () => (AUTH && AUTH.nick) || "";
async function call(path, body, timeout = REQ_TIMEOUT){
  const course = CURRENT_COURSE, token = AUTH && AUTH.token;
  const ctl = new AbortController(), timer = setTimeout(()=>ctl.abort(), timeout);
  let r, j;
  CALLS++;
  try {
    try {
      r = await fetch(CLOUD_URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, signal: ctl.signal,
        body: JSON.stringify({path, token, body: {course, ntLang: uiNtLang(), ...(WIRE_NEW ? (body || {}) : oldMsg(body || {})), fmt: 2}})});
    } catch(e){ throw netError(e.name === "AbortError" ? t("core.core.serverOtvetil15Sekund") : t("core.core.netSvyaziServeromProver")); }
    try { j = await r.json(); }
    catch(e){ throw netError(e.name === "AbortError" ? t("core.core.serverOtvetil15Sekund") : t("core.core.serverOtvetilNeponyatno")); }
  } finally { clearTimeout(timer); CALLS--; }
  if (j && j.fmt === 2 && !WIRE_NEW){ WIRE_NEW = true; try { sessionStorage.setItem("ltq_wire", "2"); } catch(e){} }
  if (course !== CURRENT_COURSE && COURSE_PATHS.has(path)) throw Object.assign(new Error("the course changed while the request was on its way"), {stale: true});
  // a late answer to the player who was here before is not for the one who is here now: neither his data nor his refusal is taken in.
  // (A refusal when nobody is signed in goes on below: «sign in again». Reminders belong to the device, not to the player.)
  if (token && (AUTH && AUTH.token) !== token && !/^push-/.test(path) && (AUTH || j.error !== "auth")) throw playerStale();
  if (j.error === "auth"){ AUTH = null; CLOUD = false; store.set("ltq_auth", null); throw new Error(t("core.core.nuzhnoVoytiZanovo")); }
  if (j.error) throw Object.assign(new Error(serverMsg(j)), j.code ? {code: j.code, vars: j.vars} : {});   // Я4: an answer with a `code` is shown in the interface language (js/i18n.js)
  return normMsg(j, {course});   // Я2: an answer in the old format (an older server) is turned into tg/nt; `fmt: 2` asks for the new one
}

// Runs fn() — a Google Sheets request — and shows its state inside `box` only (never over the whole page):
// a spinner if it takes longer than 300 ms; on a connection error / 15 s timeout a message with a retry button.
// wait=true (loading): the promise waits until a retry succeeds. wait=false (background save): it rejects,
// but the retry button keeps working. Other errors (wrong password etc.) clear the box and reject as before.
// UNSAVED: background saves (wait=false) that failed and have not gone through since — js/version.js won't reload over
// them (the «↻» in the page can be redrawn away, this set can't).
// quiet=true: no spinner in the box (the pressed button spins itself, see btnSpin); onTry / onFail: each try starts / fails.
const UNSAVED = new Set();
// course: the save belongs to this course (Я8). If another course is current when it runs: the first try is dropped (the data of the old
// course must not go out under the new one), a retry stays pending (it stays in UNSAVED until the player is back in that course).
// A save (wait=false) also belongs to its player: retried when another one is signed in → dropped, nothing goes out under his name.
function withLoader(box, text, fn, {fail = t("core.core.udalosZagruzitPoprobuyEsche"), wait = true, okText = "", quiet = false, onTry, onFail, course} = {}){
  return new Promise((resolve, reject) => {
    let settled = false, tried = false; const who = playerNow();
    const run = () => {
      if (!wait && who !== playerNow()){
        UNSAVED.delete(run); if (box) box.innerHTML = "";
        if (!settled){ settled = true; reject(playerStale()); }
        return Promise.resolve();
      }
      if (course && course !== CURRENT_COURSE){
        if (!tried){ UNSAVED.delete(run); settled = true; resolve(); return Promise.resolve(); }
        if (box) box.innerHTML = `<span class="ld err">⚠️ ${esc(fail)}</span> <button class="btn ghost small ld-retry">${I18N.t("core.core.retry")}</button>`;
        if (box && box.querySelector(".ld-retry")) box.querySelector(".ld-retry").onclick = run;
        UNSAVED.add(run); return Promise.resolve();
      }
      tried = true;
      if (onTry) onTry();
      if (!box) return Promise.resolve().then(fn).then(v=>{ UNSAVED.delete(run); settled = true; resolve(v); },
        e=>{ if (!wait && e.net) UNSAVED.add(run); if (onFail) onFail(); reject(e); });
      // small boxes (corner of the lesson card, inside a lesson line) = just a small spinner, its text in the tooltip
      const mini = box.classList.contains("ld-mini"), small = mini || box.classList.contains("ld-inline");
      const t = quiet ? 0 : setTimeout(()=>{ box.innerHTML = small ? `<span class="ld" title="${esc(text)}"><i class="spin"></i></span>`
                                                     : `<span class="ld"><i class="spin"></i>${esc(text)}</span>`; }, LOADER_DELAY);
      return Promise.resolve().then(fn).then(v=>{
        clearTimeout(t); UNSAVED.delete(run); box.innerHTML = okText ? `<span class="ld ok">${esc(okText)}</span>` : "";
        if (!settled){ settled = true; resolve(v); }
      }, e=>{
        clearTimeout(t);
        if (e.stale) UNSAVED.delete(run);
        if (!e.net){ box.innerHTML = ""; if (!settled){ settled = true; reject(e); } return; }
        box.innerHTML = small ? `<button class="ld-retry ld-err-chip" title="${esc(fail)}">⚠️ ${esc(mini ? I18N.t("core.core.sohranilos") : fail)} ↻</button>`
                              : `<span class="ld err">⚠️ ${esc(fail)}</span> <button class="btn ghost small ld-retry">${I18N.t("core.core.retry")}</button>`;
        box.querySelector(".ld-retry").onclick = run;
        if (!wait) UNSAVED.add(run);
        if (onFail) onFail();
        if (!wait && !settled){ settled = true; reject(e); }
      });
    };
    run();
  });
}
// where a background save shows its state, for the screen that is open now:
// lesson → small spinner in the card corner; results → under the lesson time;
// home → in the line of that lesson in "⏸ Начатые уроки" (else a small pill at the bottom of the screen)
function saveBox(aid){
  const scr = document.body.dataset.screen;
  if (scr === "play") return $("#playSave");
  if (scr === "done") return $("#doneSave");
  return (aid && document.querySelector(`#resumeCard [data-save="${aid}"]`)) || $("#homeSave");
}

// ---------- saving ----------
// body.srs = SRS cards changed since the last save (sheet «SRS»); the server answers {srs: n} when it stored them.
// An older server ignores body.srs and doesn't answer srs → the cards stay pending and go with the next save.
// The server keeps the union of its copy and this one (js/merge.js); r.progress = the union, when this copy lacked something
// (another device / an older tab saved meanwhile) → taken in, merged with what changed here during the request.
// replace = the progress from a backup file (admin.js importData): stored as is.
const pushProgress = async (replace) => {
  progress.xp = xp;
  const srs = typeof SRS !== "undefined" ? SRS.pending() : [];
  const body = srs.length ? {progress, srs} : {progress};
  if (replace === true) body.replace = true;
  const r = await call("progress", body);   // the course / the player changed meanwhile → a `stale` error: nothing is taken in, the caller stops quietly
  if (srs.length && r && r.srs > 0) SRS.savedCards(srs);   // srs: 0 for a sent deck = an older server took nothing: keep them pending
  if (r && r.progress && typeof r.progress === "object") progressTakeIn(r.progress);
  return r;
};
function progressTakeIn(server){
  const m = mergeProgress(server, progress);
  Object.keys(m).forEach(k => { progress[k] = m[k]; });
  if ((progress.xp || 0) > xp){ xp = progress.xp; const e = $("#xp"); if (e) e.textContent = xp; }
  if (document.body.dataset.screen === "home" && activeTab === "history" && typeof renderHistory === "function") renderHistory();
}
function saveProgress(opt){
  progress.xp = xp;
  if (typeof actSaved === "function") actSaved();   // ⏱ the day's active time goes with this save (js/activetime.js)
  const replace = !!(opt && opt.replace);
  if (CLOUD) return withLoader(saveBox(), t("core.core.sohranyayuProgress"), () => pushProgress(replace), {fail:t("core.core.udalosSohranitPoprobuyEsche"), wait:false, course: CURRENT_COURSE})
    .catch(e=>{ if (!e.net && !staleQuiet(e)) toast(t("core.core.progressSohranilsya", {message: esc(e.message)})); });
  store.set(ckey("ltq_progress"), progress);
  return Promise.resolve();
}
