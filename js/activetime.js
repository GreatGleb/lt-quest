// LT Quest — active practice time: of the day by kind (lessons, warm-up, review, problems, words) and of the open
// lesson / round. Counted only on the exercise screen (#play).
// Every sign of life — a press, a key, typing, moving the mouse / a finger, scrolling — is a «ping»: it adds the time
// since the previous one, but at most IDLE_MS. Thinking without any sign of life counts up to 1 minute; beyond — not.
// The start of each voiced piece (the site is reading to the player) is a ping too.
// Stored: progress.timeDev = {tab: {day: {lesson, warm, review, problems, words}}} (seconds, last TIME_DAYS days).
// Per tab (sessionStorage id): two devices / tabs each grow only their own numbers, so the merge of their saves
// (js/merge.js) adds them up instead of one overwriting the other. A day = the sum over tabs.
// The open lesson / round gets the same time in G.elapsedMs (→ «урок шёл», «⏱ Урок пройден за», «Время этого захода»).
const IDLE_MS = 60000, TIME_DAYS = 30;
const TIME_KINDS = [["lesson", () => t("play.activetime.uroki")], ["warm", () => t("play.activetime.razminka")], ["review", () => t("play.activetime.povtorenie")], ["problems", () => t("play.activetime.problemnye")], ["words", () => t("play.activetime.slova")]];
const TAB_ID = (() => {
  try { let t = sessionStorage.getItem("ltq_tab"); if (!t){ t = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); sessionStorage.setItem("ltq_tab", t); } return t; }
  catch(e){ return "t" + Date.now().toString(36); }
})();
let actLast = 0;          // time of the last ping on the exercise screen; 0 = not counting (other screen / hidden tab)
let actRest = {};         // kind → ms not yet folded into whole seconds
let actDirty = false;     // progress.timeDev changed since the last saveProgress()
const actOn = () => document.body.dataset.screen === "play" && !document.hidden;
// what the time of the open exercise is: the lesson's warm-up steps → warm; a round → its mode
function actKind(){
  if (!G) return "lesson";
  if (G.review) return G.reviewMode || "review";
  const q = (G.queue || [])[G.pos];
  return q && q.warm ? "warm" : "lesson";
}
function actPing(){
  const now = Date.now();
  SRS.seen(now);          // on any screen: while the player goes on at night, the day of the game stays yesterday (js/srs.js)
  if (!actOn()){ actLast = 0; return; }
  if (actLast) actCredit(Math.min(Math.max(0, now - actLast), IDLE_MS), now);
  actLast = now;
}
function actCredit(ms, now){
  if (!ms) return;
  if (G) G.elapsedMs = (G.elapsedMs || 0) + ms;
  const k = actKind();
  actRest[k] = (actRest[k] || 0) + ms;
  const secs = Math.floor(actRest[k] / 1000);
  if (!secs) return;
  actRest[k] -= secs * 1000;
  const D = progress.timeDev = progress.timeDev && typeof progress.timeDev === "object" ? progress.timeDev : {};
  const day = dayOf(now), T = D[TAB_ID] = D[TAB_ID] || {}, K = T[day] = T[day] || {};
  K[k] = (Number(K[k]) || 0) + secs;
  actDirty = true;
  actPrune(now);
  actKeep();
}
// the time is saved with the progress, and in a lesson that happens only after the warm-up and at the finish — a reload /
// a phone that unloads the page in the middle lost it (the lesson's own time lives in the attempt, so «⏱ урок» was more
// than the day). So this browser also keeps its tabs' time (localStorage, per account); init takes it back (actRestore).
const actStoreKey = () => ckey("ltq_timedev_" + (AUTH && AUTH.nick ? AUTH.nick : "guest"));
function actKeep(){
  try {
    const all = store.get(actStoreKey(), {}) || {};
    all[TAB_ID] = (progress.timeDev || {})[TAB_ID] || {};
    const from = dayOf(Date.now() - (TIME_DAYS - 1) * 86400000);
    Object.keys(all).forEach(t => { const T = all[t] || {}; Object.keys(T).forEach(d => { if (d < from) delete T[d]; });
      if (!Object.keys(T).length) delete all[t]; });
    store.set(actStoreKey(), all);
  } catch(e){}
}
// called by init() once the progress is loaded: what this browser counted and the server doesn't have yet → into it, saved
function actRestore(){
  const mine = store.get(actStoreKey(), null);
  if (!mine || typeof mine !== "object") return false;
  const before = JSON.stringify(progress.timeDev || {});
  progress.timeDev = mergeProgress({timeDev: progress.timeDev || {}}, {timeDev: mine}).timeDev;
  actPrune(Date.now());
  if (JSON.stringify(progress.timeDev) === before) return false;
  actDirty = true;
  return true;
}
// days older than TIME_DAYS leave timeDev, folded into progress.timeArch = {day: {kind: secs}} (all tabs together) —
// one small entry a day, kept for good: the «⏱ Всего в игре» total of History. Merge: the bigger number (js/merge.js).
function actPrune(now){
  const D = progress.timeDev || {}, from = dayOf(now - (TIME_DAYS - 1) * 86400000), old = {};
  Object.keys(D).forEach(t => {
    Object.keys(D[t] || {}).forEach(d => {
      if (d >= from) return;
      const K = D[t][d] || {}, O = old[d] = old[d] || {};
      Object.keys(K).forEach(k => { O[k] = (O[k] || 0) + (Number(K[k]) || 0); });
      delete D[t][d];
    });
    if (!Object.keys(D[t] || {}).length) delete D[t];
  });
  if (!Object.keys(old).length) return;
  const A = progress.timeArch = progress.timeArch && typeof progress.timeArch === "object" ? progress.timeArch : {};
  Object.keys(old).forEach(d => { const a = A[d] = A[d] || {};
    Object.keys(old[d]).forEach(k => { a[k] = Math.max(Number(a[k]) || 0, old[d][k]); }); });
}
// called by show(): leaving the exercise screen closes the count (the press that left was the last ping);
// entering starts it. A bit after leaving, the counted time is saved if no other save took it.
let actSaveT = null;
function actScreen(id){
  if (id === "play"){ if (!actLast) actLast = Date.now(); return; }
  if (actLast) actPing();
  actLast = 0;
  clearTimeout(actSaveT);
  actSaveT = setTimeout(() => { if (actDirty) saveProgress(); }, 2500);
}
// called by saveProgress(): the time goes with this save
const actSaved = () => { actDirty = false; };
["pointerdown", "keydown", "input", "wheel", "touchstart"].forEach(t => document.addEventListener(t, actPing, {capture: true, passive: true}));
// moving the mouse / a finger / scrolling fire often: a ping at most every 2 s is enough (the limit is a minute)
let actMoveAt = 0;
const actMove = () => { const n = Date.now(); if (n - actMoveAt >= 2000){ actMoveAt = n; actPing(); } };
["pointermove", "touchmove", "scroll"].forEach(t => document.addEventListener(t, actMove, {capture: true, passive: true}));
document.addEventListener("visibilitychange", () => {
  if (document.hidden){                                            // the ping before hiding still counts (≤ 1 min)
    if (actLast) actPing();
    actLast = 0;
    if (actDirty && CLOUD) saveProgress();                         // a phone may unload the page while it is hidden
  }
  else if (actOn()) actLast = Date.now();
});
// seconds of a day by kind {lesson, warm, review, problems, words, all}: the counted time (all tabs);
// a day from before the counter — the finished lessons' own time
function dayTime(g){
  const out = {all: 0}; let any = false;
  Object.values(progress.timeDev || {}).forEach(T => {
    const K = (T || {})[g.day]; if (!K) return;
    any = true;
    Object.keys(K).forEach(k => { out[k] = (out[k] || 0) + (Number(K[k]) || 0); });
  });
  const A = (progress.timeArch || {})[g.day];          // an archived day (or one a stale copy still holds in timeDev)
  if (A){ any = true; Object.keys(A).forEach(k => { out[k] = Math.max(out[k] || 0, Number(A[k]) || 0); }); }
  // before the counter (TIME_SINCE): a finished lesson — its own time; 🔁 / ⚠️ / 🎯 — estimated from the times of the
  // answers in the day log (the gaps between them, each ≤ 1 min, as the counter does). Warm-up is inside its lesson's time.
  g.sess.forEach(s => { if (!(Date.parse(s.date) >= TIME_SINCE)) out.lesson = (out.lesson || 0) + sessSecs(s); });
  const est = preActs(g.day);
  Object.keys(est).forEach(k => { out[k] = (out[k] || 0) + est[k]; });
  TIME_KINDS.forEach(([k]) => { out.all += out[k] || 0; });
  out.old = !any;
  return out;
}
// the counter went live on 13.12.2026 19:02 (Vilnius): what was done before is not in timeDev
const TIME_SINCE = Date.parse("2026-12-13T19:02:00+02:00");
const sessSecs = s => s.secs != null ? Number(s.secs) || 0 : (Number(s.mins) || 0) * 60;
function preActs(day){
  const out = {}, by = {};
  (progress.acts || []).forEach(e => {
    const t = Date.parse(e.t);
    if (e.d !== day || !(t < TIME_SINCE) || !["review", "problems", "words"].includes(e.k)) return;
    (by[e.k] = by[e.k] || []).push(t);
  });
  Object.keys(by).forEach(k => {
    const L = by[k].sort((a, b) => a - b);
    let ms = 0; for (let i = 1; i < L.length; i++) ms += Math.min(L[i] - L[i-1], IDLE_MS);
    if (ms >= 1000) out[k] = Math.round(ms / 1000);
  });
  return out;
}
const daySecs = g => dayTime(g).all;
// ⏱ all the time in the game: every day with counted time, + days from before the counter (their lessons' own time)
function timeTotal(){
  const by = sessionsByDay(), days = new Set(by.keys());
  Object.values(progress.timeDev || {}).forEach(T => Object.keys(T || {}).forEach(d => days.add(d)));
  Object.keys(progress.timeArch || {}).forEach(d => days.add(d));
  (progress.acts || []).forEach(e => { if (e && e.d) days.add(e.d); });
  let all = 0, n = 0, first = "";
  days.forEach(day => { const s = dayTime({day, sess: by.get(day) || []}).all; if (s > 0){ all += s; n++; if (!first || day < first) first = day; } });
  return {all, days: n, first};
}
// «~35 мин» (at least 1 when anything was counted)
const minsOf = secs => secs > 0 ? Math.max(1, Math.round(secs / 60)) : 0;
// «уроки 12 мин · повторение 8 мин · …» — only the kinds with time; fmtDur-like but short
const durShort = secs => secs >= 3600 ? t("play.activetime.chMin", {floor: Math.floor(secs/3600), round: Math.round(secs%3600/60)}) : secs >= 60 ? t("play.activetime.min", {round: Math.round(secs/60)}) : t("play.activetime.sek", {round: Math.round(secs)});
const timeParts = t => TIME_KINDS.filter(([k]) => t[k] > 0).map(([k, n]) => `${n()} ${durShort(t[k])}`).join(" · ");
