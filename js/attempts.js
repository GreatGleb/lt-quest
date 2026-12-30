// LT Quest — unfinished attempts (up to 3 per lesson), resume / delete

// ---------- unfinished attempts (several per lesson) ----------
const MAX_ATTEMPTS_PER_LESSON = 3, MAX_ATTEMPTS_TOTAL = 20;
const lessonKey = p => p.id || p.pack;
const attemptAnswers = a => Object.keys(a.answers || {}).length;
function compactAttempt(g){
  const stats = {};
  Object.values(g.stats).forEach(st=>{ stats[st.s.i] = {ok:st.ok, bad:st.bad, errors:st.errors}; });
  // warm-up steps (w:1) point to g.warm (their sentences are not in the lesson); their stats / results are kept too
  const warmStats = {};
  Object.values(g.warmStats||{}).forEach(st=>{ warmStats[st.s.i] = {ok:st.ok, bad:st.bad, errors:st.errors}; });
  return {aid:g.aid, key:lessonKey(g.pack), queue:g.queue.map(q=>({t:q.type, i:q.s?q.s.i:-1, r:q.retry?1:0, ra:q.retryAdded?1:0, ...(q.warm?{w:1}:{}), ...(q.easy?{e:1}:{}), ...(q.page!=null?{p:q.page}:{})})),
    warm:g.warm||[], warmStats, warmResults:g.warmResults||{},
    stats, answers:g.answers||{}, seen:g.seen||{}, pos:g.pos, combo:g.combo, correct:g.correct, answered:g.answered,
    elapsedMs:g.elapsedMs||0, startedAt:g.startedAt, savedAt:g.savedAt, xpStart:g.xpStart, xpPending:g.xpPending||0, warmXp:g.warmXp||0, warmPaid:!!g.warmPaid, onlyMistakes:!!g.onlyMistakes, pendingAdvance:!!g.pendingAdvance, visits:g.visits||1};
}
// "pick" (choose the translation) is gone: a step of an attempt saved before → 🔗 match if the sentence has it, else build / type
const pickToNew = (s, sents) => !s ? "type" : matchable(s, sents) ? "match" : tokens(s.tg).length > 1 ? "build" : "type";
function expandAttempt(a){
  const pack = AT.packs[a.key];
  const sents = pack.sentences.map((s,i)=>({...s, i}));
  const stats = {};
  Object.keys(a.stats).forEach(i=>{ stats[i] = {s:sents[i], ...a.stats[i]}; });
  const W = a.warm || [], wOf = {};
  W.forEach(s=>{ wOf[s.i] = s; });
  const warmStats = {};
  Object.keys(a.warmStats||{}).forEach(i=>{ if (wOf[i]) warmStats[i] = {s:wOf[i], ...a.warmStats[i]}; });
  return {...a, pack, stats, total:a.queue.length, warm:W, warmStats, warmResults:a.warmResults||{},
    queue: a.queue.map(q=>{ const o = {type: q.t === "pick" ? pickToNew(sents[q.i], sents) : q.t}; if (q.w){ o.s = wOf[q.i]; o.warm = true; } else if (q.i >= 0) o.s = sents[q.i]; if (q.r) o.retry = true; if (q.ra) o.retryAdded = true; if (q.e) o.easy = true; if (q.p != null) o.page = q.p; return o; })};
}
// old single-session format → attempts
function loadAttempts(raw){
  raw = normSession(raw, {course: CURRENT_COURSE});   // Я2: a session saved before (lt / ru) → tg / nt
  if (raw && raw.v === 2) return {v:2, packs:raw.packs||{}, attempts:raw.attempts||[]};
  const out = {v:2, packs:{}, attempts:[]};
  if (raw && raw.queue && raw.pack && raw.pos < raw.queue.length){
    raw.aid = raw.aid || "a" + Date.now().toString(36);
    raw.answers = raw.answers || {};
    if (!attemptAnswers(raw) && raw.answered) raw.answers = {legacy:{res:"ok"}};   // keep it visible
    out.packs[lessonKey(raw.pack)] = raw.pack;
    out.attempts.push(compactAttempt(raw));
  }
  return out;
}
function persistAttempts(aid){   // aid: the attempt being saved — its row on the home screen shows the loader
  const used = new Set(AT.attempts.map(a=>a.key));
  Object.keys(AT.packs).forEach(k=>{ if (!used.has(k)) delete AT.packs[k]; });
  const data = AT.attempts.length ? AT : null;
  // the retry button re-sends the current state (AT), so it never brings back stale data
  const who = playerNow();       // waited in the queue until another player came → not his (his own attempts may not even be loaded yet)
  if (CLOUD) saveChain = saveChain.then(()=>who !== playerNow() ? null : withLoader(saveBox(aid), t("play.attempts.sohranyayu"),
      () => call("session", {session: AT.attempts.length ? AT : null, xp}), {fail:t("play.attempts.shagSohranilsyaPoprobuyEsche"), wait:false, course: CURRENT_COURSE}))
    .catch(e=>{ if (!e.net && !staleQuiet(e)) toast(t("play.attempts.shagSohranilsya", {message: esc(e.message)})); });
  else store.set(ckey("ltq_session"), data);
}
// keep at most N per lesson (and overall): drop the ones with the fewest answers, never the current one
function pruneAttempts(keepAid){
  const drop = (list, max) => {
    const extra = list.length - max;
    if (extra <= 0) return;
    list.filter(a=>a.aid !== keepAid).sort((a,b)=>attemptAnswers(a)-attemptAnswers(b) || String(a.savedAt).localeCompare(String(b.savedAt)))
      .slice(0, extra).forEach(a=>{ AT.attempts = AT.attempts.filter(x=>x !== a); });
  };
  [...new Set(AT.attempts.map(a=>a.key))].forEach(k=>drop(AT.attempts.filter(a=>a.key===k), MAX_ATTEMPTS_PER_LESSON));
  drop(AT.attempts, MAX_ATTEMPTS_TOTAL);
}
// active time of the lesson: G.elapsedMs grows with the pings of js/activetime.js (≤ 1 min after each press, only on the
// exercise screen); tick() takes the time since the last press into it before a save / the finish
function tick(){ actPing(); G.segStart = Date.now(); }
function saveSession(){
  if (!G || G.review) return;                   // review mode is not a lesson attempt
  tick();
  G.savedAt = new Date().toISOString();
  const exists = AT.attempts.some(a=>a.aid === G.aid);
  if (!exists && !attemptAnswers(G)) return;          // nothing answered yet → don't keep an empty attempt
  AT.packs[lessonKey(G.pack)] = G.pack;
  const c = compactAttempt(G);
  const i = AT.attempts.findIndex(a=>a.aid === G.aid);
  if (i >= 0) AT.attempts[i] = c; else AT.attempts.push(c);
  pruneAttempts(G.aid);
  persistAttempts(G.aid);
}
function dropAttempt(aid){
  const had = AT.attempts.length;
  AT.attempts = AT.attempts.filter(a=>a.aid !== aid);
  if (AT.attempts.length !== had) persistAttempts();
}
function clearSession(){ if (G) dropAttempt(G.aid); }
function attemptsFor(l){ const k = lessonKey(l); return AT.attempts.filter(a=>a.key === k).sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt))); }
function resumeAttempt(aid){
  const a = AT.attempts.find(x=>x.aid === aid);
  if (!a || !AT.packs[a.key]) return toast(t("play.attempts.popytkaNaydena"));
  closeAttempts();
  G = expandAttempt(a); G.segStart = Date.now();
  G.visits = (a.visits||1) + 1;                                // B12: заходы for the end screen (old attempts: 1)
  if (G.pendingAdvance){ G.pendingAdvance = false; G.pos++; }  // answer already counted
  trimStaleWarm();                                             // review.js: an old / already-reviewed-today warm-up goes
  show("play"); next();
}
const attemptLine = a => t("play.attempts.verno", {min: Math.min(a.pos+1, a.queue.length), length: a.queue.length, correct: a.correct, answered: a.answered, onlyMistakes: a.onlyMistakes?t("play.attempts.oshibki"):""});
const attemptDate = a => { if (!a.savedAt) return ""; const d = SRS.calDay(a.savedAt); return (d===SRS.calDay()?t("play.attempts.segodnya"):d===SRS.addDays(SRS.calDay(), -1)?t("play.attempts.vchera"):fmtDate(new Date(a.savedAt),{day:"numeric",month:"short"})) + " " + fmtTime(new Date(a.savedAt),{hour:"2-digit",minute:"2-digit"}); };
let attemptsOf = null;
function openAttempts(l){
  attemptsOf = l;
  const list = attemptsFor(l);
  $("#attemptsTitle").textContent = l.pack;
  $("#attemptsList").innerHTML = list.map(a=>t("play.attempts.prodolzhit", {attemptLine: esc(attemptLine(a)), attemptDate: esc(attemptDate(a)), aid: a.aid})).join("");
  $("#attemptsList").querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>resumeAttempt(b.dataset.res));
  $("#attemptsList").querySelectorAll("[data-delat]").forEach(b=>b.onclick=()=>{
    if (!confirm(t("play.attempts.udalitEtuPopytku"))) return;
    dropAttempt(b.dataset.delat); if (attemptsFor(l).length) openAttempts(l); else closeAttempts(); renderHome();
  });
  $("#attemptsNew").onclick = () => playLesson(l, true, statusBox($("#attemptsSheet .sheet-card")), $("#attemptsNew"));
  $("#attemptsSheet").classList.remove("hidden");
}
onUiLang(() => { if (attemptsOf && !$("#attemptsSheet").classList.contains("hidden")) openAttempts(attemptsOf); });
function closeAttempts(){ $("#attemptsSheet").classList.add("hidden"); }
function saveLastInput(text){
  lastInput = text;
  if (CLOUD) call("last-input", {text}).catch(()=>{}); else store.set(ckey("ltq_last"), text);
}
