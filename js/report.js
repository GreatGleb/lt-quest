// LT Quest — reports for ChatGPT, history, lesson finish screen

// ---------- reports & history ----------
// Every finished lesson is stored in progress.sessions with its full report (`report`) and
// per-sentence results (`results`). Day reports are built from them; `sent` marks what went to ChatGPT.
// B9: a day is also what the player did OUTSIDE finished lessons — the answers of 🔥 warm-up / 🔁 review /
// ⚠️ problems / 🎯 words (progress.acts, written by logAct) and the started, not passed lessons (AT.attempts).
// A day = dayGroup(day) {day, sess, acts, atts}; the report, History and «📮 не отправлено» are built from it.
const pad2 = n => String(n).padStart(2,"0");
const dayOf = d => { d = new Date(d); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; };
const todayKey = () => dayOf(Date.now());
function dayLabel(day){
  if (day === todayKey()) return t("extras.report.segodnya");
  if (day === dayOf(Date.now()-86400000)) return t("extras.report.vchera");
  return fmtDate(day+"T12:00", {weekday:"short", day:"numeric", month:"long"});
}
const lessonsWord = n => tn("extras.report.lessonWord", n);
const phrWord = n => tn("extras.report.phraseWord", n);
const isLegacy = s => !s.results;           // finished before reports existed — treat as already handled
function sessionsByDay(){
  const m = new Map();
  (progress.sessions||[]).forEach((s,i)=>{ const d = s.day || dayOf(s.date); if (!m.has(d)) m.set(d, []); m.get(d).push({...s, _i:i}); });
  return m;
}

// ---------- B9: the log of answers outside lessons ----------
// progress.acts = [{t: ISO, d: day, k: kind, lt, r: ok|meh|hint|bad, e: what was typed (not ok only), s: time of «sent» (1 = old), u: time of «unsent»,
//   ru: only when neither the SRS card nor progress.sentences has the translation}]
// One entry = the first answer of a phrase in a round / warm-up (as SRS counts it). Kept: the last ACT_DAYS days and at
// most ACT_MAX entries (it is saved with the progress: usually ~130 chars an entry ≈ 80 000 of the server's 400 000; 100+ answers a day → ~5 days kept).
// `s` is set by a copy → what is done after it is «не отправлено».
const ACT_DAYS = 30, ACT_MAX = 600;
const actNt = tg => (SRS.deck[tg] || {}).nt || ((progress.sentences || {})[tg] || {}).nt || "";
const actKinds = () => [["warm", t("extras.report.kindWarm")], ["review", t("extras.report.kindReview")],
                        ["problems", t("extras.report.kindProblems")], ["words", t("extras.report.kindWords")]];
// called by srsReviewed (js/review.js) from grade(): G.queue[G.pos] is the answered step, G.answers[G.pos] its answer
function logAct(tg, kind, r){
  if (!kind) return;
  const q = G && G.queue && G.queue[G.pos], a = G && G.answers && G.answers[G.pos];
  const e = {t: new Date().toISOString(), d: todayKey(), k: kind, tg: String(tg).slice(0, 160), r};
  if (r !== "ok"){
    const nt = q && q.s && q.s.tg === tg ? q.s.nt : "";
    if (nt && !actNt(tg)) e.nt = String(nt).slice(0, 100);
    if (a && a.err) e.e = String(a.err).slice(0, 120);
  }
  const L = progress.acts = Array.isArray(progress.acts) ? progress.acts : [];
  L.push(e);
  const from = dayOf(Date.now() - (ACT_DAYS - 1) * 86400000);
  progress.acts = L.filter(x => x && x.d >= from).slice(-ACT_MAX);
}
// started, not passed lessons of the day. R5: an attempt of a lesson completed this day is not «непройденный»
// (attempt key = lessonKey(pack) = pack.id || pack.pack; a finished session matches via lessonId || pack).
// M2: a «🎯 только ошибки» session (mistakesOnly) does not pass the lesson.
// An attempt with only its warm-up answered is not a started lesson (the warm-up is in the log already).
function dayAttempts(day, sess){
  const done = new Set(sess.filter(s=>!s.mistakesOnly).map(s=>s.lessonId || s.pack));
  return (AT.attempts||[]).filter(a => lessonAnswers(a) && dayOf(a.savedAt || a.startedAt) === day && !done.has(a.key));
}
// answers of the lesson's own steps (warm-up steps w:1 left out)
const lessonAnswers = a => Object.keys(a.answers || {}).filter(i => !((a.queue || [])[i] || {}).w).length;
// an attempt counts as sent up to the number of lesson answers it had at the copy (progress.attSent[aid])
const attUnsent = a => lessonAnswers(a) > ((progress.attSent || {})[a.aid] || 0);
// once, for a player from before the log (no progress.attSent): the attempts he already has were handled the old way
// (a day «✅ отправлено» stays sent) → they count as sent up to their current answers. Called by init() after loading.
function reportMigrate(){
  if (progress.attSent) return;
  progress.attSent = {};
  (AT.attempts || []).forEach(a => { const n = lessonAnswers(a); if (n) progress.attSent[a.aid] = n; });
  if (Object.keys(progress.attSent).length) saveProgress();
}
// unsent: only what was not sent yet (the «📮» card / «Взять все неотправленные»)
function dayGroup(day, unsent){
  const all = sessionsByDay().get(day) || [];
  let sess = all, acts = (progress.acts || []).filter(e => e.d === day), atts = dayAttempts(day, all);
  if (unsent){ sess = sess.filter(s=>!s.sent && !isLegacy(s)); acts = acts.filter(e=>!e.s); atts = atts.filter(attUnsent); }
  return {day, sess, acts, atts, part: !!unsent};
}
const groupEmpty = g => !g.sess.length && !g.acts.length && !g.atts.length;
const groupSent = g => g.sess.every(s=>s.sent || isLegacy(s)) && g.acts.every(e=>e.s) && !g.atts.some(attUnsent);
const groupHasSent = g => g.sess.some(s=>s.sent) || g.acts.some(e=>e.s) || g.atts.some(a=>(progress.attSent || {})[a.aid]);
// every day with a lesson, a logged answer or a started lesson (oldest first)
function activeDays(){
  const d = new Set(sessionsByDay().keys());
  (progress.acts || []).forEach(e => d.add(e.d));
  (AT.attempts || []).forEach(a => { if (a.savedAt || a.startedAt) d.add(dayOf(a.savedAt || a.startedAt)); });
  return [...d].filter(Boolean).sort();
}
// [day, sessions] (older callers) → a day group with this day's activity
const asGroup = g => Array.isArray(g) ? {...dayGroup(g[0]), sess: g[1] || []} : g;

function lessonReport(s){
  return s.report || t("extras.report.urokPodrobnosteyNetUrok", {pack: s.pack, pct: s.pct, correct: s.correct, answered: s.answered});
}
function summarize(sess){
  const sum = k => sess.reduce((a,s)=>a+(Number(s[k])||0),0);
  const correct = sum("correct"), answered = sum("answered");
  const by = new Map();
  sess.forEach(s=>(s.results||[]).forEach(r=>{
    const e = by.get(r.tg) || {tg:r.tg, nt:r.nt, hist:[], errors:[]};
    if (r.st !== "skip") e.hist.push(r.st); (r.errors||[]).forEach(x=>{ if (!e.errors.includes(x)) e.errors.push(x); });
    by.set(r.tg, e);
  }));
  const cat = {mastered:[], fixed:[], shaky:[], weak:[]};
  by.forEach(e=>{
    const last = e.hist[e.hist.length-1];
    if (!last) return;                                         // only skipped that day: no result
    if (last==="bad") cat.weak.push(e);
    else if (last==="meh") cat.shaky.push(e);
    else if (e.hist.some(h=>h!=="ok")) cat.fixed.push(e);
    else cat.mastered.push(e);
  });
  return {correct, answered, pct: answered ? Math.round(100*correct/answered) : 0, mins: sum("mins"), xp: sum("xpGained"), ...cat};
}
const errLine = e => `- ${e.tg}${e.nt?" ("+e.nt+")":""}${e.errors.length?" — "+e.errors.slice(0,4).join("; "):""}`;
// one kind of answers outside lessons: «верно k из n», the right phrases in short, the mistakes in full
function actLines(label, acts, secs){
  const by = new Map();
  acts.forEach(x=>{
    const e = by.get(x.tg) || {tg:x.tg, nt:actNt(x.tg), rs:[], errors:[]};
    e.rs.push(x.r); if (x.nt) e.nt = x.nt; if (x.e && !e.errors.includes(x.e)) e.errors.push(x.e);
    by.set(x.tg, e);
  });
  // counted by PHRASE (a phrase answered in two rounds is one): верно = without a wrong answer = ✅ + 🟡
  const es = [...by.values()];
  const bad = es.filter(e=>e.rs.includes("bad")), meh = es.filter(e=>!e.rs.includes("bad") && e.rs.some(r=>r!=="ok")),
        okd = es.filter(e=>e.rs.every(r=>r==="ok")), n = es.length;
  const L = [t("extras.report.verno", {label, n, phrWord: phrWord(n), n2: n - bad.length, secs: secs > 0 ? ` · ⏱ ${durShort(secs)}` : ""})];
  if (okd.length) L.push(t("extras.report.verno2", {length: okd.length, join: okd.map(e=>e.tg).join(" · ")}));
  if (meh.length){ L.push(t("extras.report.pochtiDiakritikaPodskazka", {length: meh.length})); meh.forEach(e=>L.push(errLine(e))); }
  if (bad.length){ L.push(t("extras.report.oshibki", {length: bad.length})); bad.forEach(e=>L.push(errLine(e))); }
  return L;
}
// a started, not passed lesson: «ответил k из n» + its mistakes (AT.attempts: answers, stats.errors)
function attemptLines(a){
  const p = AT.packs[a.key], sents = p && p.sentences || [];
  const name = p ? `${p.pack}${p.level ? " (" + p.level + ")" : ""}` : a.key;
  const steps = (a.queue || []).map((q,i)=>({q,i})).filter(x=>!x.q.w && !x.q.r);
  const done = steps.filter(x=>(a.answers || {})[x.i]).length;
  const L = [t("extras.report.otvetil", {name, done, length: steps.length, answered: a.answered ? t("extras.report.verno3", {correct: a.correct||0, answered: a.answered}) : ""})];
  Object.keys(a.stats || {}).forEach(i=>{
    const st = a.stats[i], s = sents[i];
    if (!s || !(st.errors || []).length) return;
    L.push(`  ${st.bad ? "❌" : "🟡"} ${s.tg}${s.nt?" ("+s.nt+")":""} — ${st.errors.slice(0,4).join("; ")}`);
  });
  return L;
}
// the activity of one day beyond finished lessons ([] = none)
function activityLines(g){
  const L = [], legacy = !g.part && (progress.reviewKinds || {})[g.day] || {}, tm = dayTime(g);
  actKinds().forEach(([k, label])=>{
    const acts = g.acts.filter(e=>e.k===k);
    if (acts.length) L.push("", ...actLines(label, acts, tm[k]));
    else if (legacy[k]) L.push("", `${label}: ${legacy[k]} ${phrWord(legacy[k])}`);   // a day from before the log: only the count
  });
  if (g.atts.length){
    L.push("", t("extras.report.nachatyeNoProydennyeUroki", {length: g.atts.length}));
    g.atts.forEach(a=>L.push(...attemptLines(a)));
  }
  return L;
}
// groups: day groups (or [day, sessions[]]), oldest first
function reportFor(groups){
  groups = groups.map(asGroup);
  const all = groups.flatMap(g=>g.sess), acts = groups.flatMap(g=>g.acts), atts = groups.flatMap(g=>g.atts);
  const sm = summarize(all);
  const multi = groups.length > 1;
  const L = [];
  L.push(multi ? t("extras.report.ltQuestOtchetDn", {length: groups.length, day: groups[0].day, day2: groups[groups.length-1].day}) : t("extras.report.ltQuestOtchetDen", {day: groups[0].day}));
  // ⏱ all practice of the day(s), by kind (js/activetime.js): presses + ≤ 1 min after each sign of life
  const tm = {}; groups.forEach(g=>{ const t = dayTime(g); Object.keys(t).forEach(k=>{ if (typeof t[k] === "number") tm[k] = (tm[k] || 0) + t[k]; }); });
  const mins = minsOf(tm.all || 0);
  L.push(all.length ? t("extras.report.tochnostXp", {length: all.length, lessonsWord: lessonsWord(all.length), correct: sm.correct, answered: sm.answered, pct: sm.pct, xp: sm.xp}) : t("extras.report.proydennyhUrokovNet"));
  if (mins) L.push(t("extras.report.vremyaZanyatiyMinProstoy", {mins, timeParts: timeParts(tm) ? ` — ${timeParts(tm)}` : ""}));
  const extra = [acts.length ? t("extras.report.vneUrokovVerno", {length: acts.length, ansWord: ansWord(acts.length), length2: acts.filter(e=>e.r!=="bad").length}) : "",
                 atts.length ? t("extras.report.nachatyhUrokov", {length: atts.length}) : ""].filter(Boolean);
  if (extra.length) L.push(extra.join(" · ").replace(/^./, c=>c.toUpperCase()));
  if (all.length){
    L.push("");
    groups.forEach(g=>{
      if (!g.sess.length) return;
      if (multi) L.push(`📅 ${g.day}:`);
      g.sess.forEach(s=>L.push(`- ${s.pack}${s.level?" ("+s.level+")":""} — ${s.pct}%${s.mistakesOnly?t("extras.report.povtorOshibok"):""}${s.sent?t("extras.report.uzheOtpravlyalsya"):""}${s.secs!=null?` · ⏱ ${fmtDur(s.secs)}`:""}`));
    });
  }
  // ---- B9: everything else the player did — warm-up, review, problems, word training, unfinished lessons; by day ----
  const act = groups.map(g=>[g.day, activityLines(g)]).filter(x=>x[1].length);
  if (act.length){
    L.push("");
    L.push(multi ? t("extras.report.aktivnostDnyam") : t("extras.report.aktivnostDen"));
    act.forEach(([day, lines])=>{ if (multi){ L.push(""); L.push(`📅 ${day}`); } L.push(...(multi ? lines : lines.slice(1))); });
  }
  if (all.length){
    L.push("");
    L.push(t("extras.report.osvoeno", {length: sm.mastered.length})); sm.mastered.forEach(e=>L.push(`- ${e.tg}`));
    if (sm.fixed.length){ L.push(""); L.push(t("extras.report.byliOshibkiNoIspravil", {length: sm.fixed.length})); sm.fixed.forEach(e=>L.push(errLine(e))); }
    if (sm.shaky.length){ L.push(""); L.push(t("extras.report.pochtiDiakritikaPodskazka", {length: sm.shaky.length})); sm.shaky.forEach(e=>L.push(errLine(e))); }
    if (sm.weak.length){ L.push(""); L.push(t("extras.report.oshibki", {length: sm.weak.length})); sm.weak.forEach(e=>L.push(errLine(e))); }
    L.push(""); L.push(t("extras.report.podrobnoUrokam"));
    groups.forEach(g=>{
      if (!g.sess.length) return;
      if (multi){ L.push(""); L.push(`📅 ${g.day}`); }
      g.sess.forEach((s,k)=>{ L.push(""); L.push(`#${k+1}${s.sent?t("extras.report.uzheOtpravlyalsya2"):""}`); L.push(lessonReport(s)); });
    });
  }
  L.push(""); L.push(multi ? t("extras.report.etoOtchetNeskolkoDney") : t("extras.report.updateProgress"));
  return L.join("\n");
}
function pushDayReport(day){
  if (!CLOUD) return;
  const g = dayGroup(day);
  if (groupEmpty(g)) return;
  const sm = summarize(g.sess);
  call("day-report", {day, text: reportFor([g]), lessons: g.sess.length, pct: sm.pct, mins: minsOf(daySecs(g)), xp: sm.xp,
    sent: groupSent(g)}).catch(()=>{});   // older backend without this endpoint → ignore
}
// what: day groups; a sessions array (one lesson's report) is taken as just those sessions
const asGroups = what => what.length && what[0].sess ? what : [{sess: what, acts: [], atts: []}];
function markSent(what){
  const now = new Date().toISOString(), AS = progress.attSent = progress.attSent || {};
  const gs = asGroups(what);
  gs.forEach(g=>{
    g.sess.forEach(s=>{ progress.sessions[s._i].sent = now; });
    g.acts.forEach(e=>{ e.s = Date.now(); });                  // a time: the later of «sent» / «unsent» wins (js/merge.js)
    g.atts.forEach(a=>{ AS[a.aid] = lessonAnswers(a); });
  });
  Object.keys(AS).forEach(aid=>{ if (!(AT.attempts||[]).some(a=>a.aid===aid)) delete AS[aid]; });   // gone attempts
  saveProgress();
  sentDays(gs).forEach(pushDayReport);
}
const sentDays = gs => [...new Set(gs.flatMap(g=>[g.day, ...g.sess.map(s=>s.day || dayOf(s.date))]).filter(Boolean))];
// B10: «📮 Отчёт не отправлен» — a copied report can be marked back as NOT sent
// (it was copied to the clipboard, but the player did not actually paste it into ChatGPT).
function markUnsent(what){
  const gs = asGroups(what), AS = progress.attSent || {};
  gs.forEach(g=>{
    g.sess.forEach(s=>{ const x = progress.sessions[s._i]; delete x.sent; x.unsent = new Date().toISOString(); });
    g.acts.forEach(e=>{ delete e.s; e.u = Date.now(); });     // «unsent» with its time: a merge doesn't bring «sent» back
    g.atts.forEach(a=>{ AS[a.aid] = 0; });
  });
  saveProgress();
  renderUnsent();                                              // the home «📮» card counts it again
  sentDays(gs).forEach(pushDayReport);
}
async function copyText(t){
  try { await navigator.clipboard.writeText(t); return true; }
  catch(e){
    const ta = document.createElement("textarea"); ta.value = t; ta.style.cssText = "position:fixed;opacity:0;top:0";
    document.body.appendChild(ta); ta.select(); let ok = false;
    try { ok = document.execCommand("copy"); } catch(_){}
    ta.remove(); return ok;
  }
}
// what: day groups (all their lessons / answers / attempts are marked sent) or a sessions array
async function copyAndMark(text, what, btn){
  const old = btn.textContent;
  const ok = await copyText(text);
  btn.textContent = ok ? t("extras.report.skopirovanoVstavChatgpt") : t("extras.report.skopirovalos");
  if (ok) markSent(what);
  setTimeout(()=>{ btn.textContent = old; }, 2200);
  return ok;
}
// every day with something not sent yet: only those lessons / answers / attempts (oldest first)
function unsentGroups(){
  return activeDays().map(d=>dayGroup(d, true)).filter(g=>!groupEmpty(g));
}
// «1 ответ / 2 ответа / 5 ответов»
const ansWord = n => tn("extras.report.answerWord", n);
function renderUnsent(){
  const card = $("#unsentCard"), groups = unsentGroups();
  if (!groups.length){ card.classList.add("hidden"); return; }
  const n = groups.reduce((a,g)=>a+g.sess.length,0), m = groups.reduce((a,g)=>a+g.acts.length,0),
        k = groups.reduce((a,g)=>a+g.atts.length,0);
  const ans = ansWord(m);
  const what = [n ? `${n} ${lessonsWord(n)}` : "", m ? t("extras.report.povtorah", {m, ans}) : "",
                k ? `${k} ${tn("extras.report.startedLessonWord", k)}` : ""].filter(Boolean);
  const days = groups.length, dw = tn("extras.report.dayWord", days);
  card.classList.remove("hidden");
  card.innerHTML = t("extras.report.otpravlenoChatgptVzyatVse", {days: days>1?` (${days} ${dw})`:"", join: what.map(w => `<span class="nw">${w}</span>`).join(", ")});
  $("#sendUnsentBtn").onclick = async e => { const gs = unsentGroups(); if (await copyAndMark(reportFor(gs), gs, e.target)) setTimeout(renderUnsent, 1500); };
}
// "🕐 10:05 → 10:17" (start → finish). Start = saved `started`; for older lessons it is worked out from the duration.
const hhmm = d => fmtTime(d, {hour:"2-digit",minute:"2-digit"});
function lessonWhen(s){
  const end = new Date(s.date);
  const start = s.started ? new Date(s.started) : s.secs != null ? new Date(end - s.secs*1000) : null;
  if (!start) return t("extras.report.zakonchen", {hhmm: hhmm(end)});
  const startDay = dayOf(start) !== dayOf(end) ? fmtDate(start, {day:"numeric",month:"short"}) + " " : "";
  return `🕐 ${startDay}${hhmm(start)} → ${hhmm(end)}`;
}
function renderHistory(){
  const box = $("#historyBox");
  const days = activeDays().reverse();
  if (!days.length){ box.innerHTML = t("extras.report.pokaPustoProydiPervyy"); return; }
  box.innerHTML = timeCard() + days.slice(0, 90).map(day=>{
    const g = dayGroup(day), sess = g.sess, sm = summarize(sess);
    const sent = groupSent(g), hasSent = groupHasSent(g);
    const bad = g.acts.filter(e=>e.r==="bad").length;
    const tm = dayTime(g), mins = minsOf(tm.all), parts = timeParts(tm);
    const kinds = actKinds().map(([k, label])=>({k, label, acts: g.acts.filter(e=>e.k===k), secs: tm[k] || 0})).filter(x=>x.acts.length);
    const what = [mins ? t("extras.report.minZanyatiy", {mins, parts: parts ? `<br><span style="font-size:13px">${parts}</span>` : ""}) : "",
      sess.length ? `${sess.length} ${lessonsWord(sess.length)} · ${sm.pct}%${sm.xp?` · +${sm.xp} XP`:""}` : "",
      g.acts.length ? t("extras.report.vneUrokov", {length: g.acts.length, phrWord: phrWord(g.acts.length), bad: bad?t("extras.report.oshibkoy", {bad}):""}) : "",
      g.atts.length ? t("extras.report.nachatoUrokov", {length: g.atts.length}) : ""].filter(Boolean).join("<br>");
    return t("extras.report.otchetDen", {dayLabel: esc(dayLabel(day)), day, what, sent: sent?"var(--green)":"var(--accent)", sent2: sent?t("extras.report.otpravleno"):t("extras.report.otpravleno2"), hasSent: hasSent ? t("extras.report.otchetOtpravlen", {day}) : "", length: sess.length ? t("extras.report.uroki", {length: sess.length, join: [...sess].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(s=>t("extras.report.pokazatOtchet", {pack: esc(s.pack), mistakesOnly: s.mistakesOnly?" 🎯":"", lessonWhen: lessonWhen(s), pct: s.pct, secs: s.secs!=null?` · ⏱ ${fmtDur(s.secs)}`:"", sent: s.sent?t("extras.report.otpravlen"):"", _i: s._i, sent2: s.sent ? t("extras.report.text", {_i: s._i}) : "", lessonReport: esc(lessonReport(s))})).join("")}) : "", length2: kinds.length ? t("extras.report.povtory", {length: kinds.length, join: kinds.map(x=>{ const n = new Set(x.acts.map(e=>e.tg)).size, bad = new Set(x.acts.filter(e=>e.r==="bad").map(e=>e.tg)).size,
                             sent = x.acts.every(e=>e.s), some = x.acts.some(e=>e.s);
          return t("extras.report.pokazatOtchet2", {label: esc(x.label), n, phrWord: phrWord(n), bad: bad ? t("extras.report.oshibkoy", {bad}) : "", secs: x.secs ? ` · ⏱ ${fmtDur(x.secs)}` : "", sent: sent ? t("extras.report.otpravlen") : "", day, k: x.k, some: some ? t("extras.report.text2", {day, k: x.k}) : "", kindReport: esc(kindReport(day, x.k))}); }).join("")}) : ""});
  }).join("");
  box.querySelectorAll("[data-copyday]").forEach(b=>b.onclick=async()=>{
    const g = dayGroup(b.dataset.copyday);
    if (await copyAndMark(reportFor([g]), [g], b)) setTimeout(renderHistory, 1500);
  });
  box.querySelectorAll("[data-copyles]").forEach(b=>b.onclick=async()=>{
    const i = +b.dataset.copyles, s = {...progress.sessions[i], _i:i};
    if (await copyAndMark(lessonReport(s) + "\n\n" + t("extras.report.updateProgress"), [s], b)) setTimeout(renderHistory, 1500);
  });
  // B10: mark an already-copied report back as «не отправлено»
  box.querySelectorAll("[data-unsentday]").forEach(b=>b.onclick=()=>{
    markUnsent([dayGroup(b.dataset.unsentday)]); renderHistory();
  });
  box.querySelectorAll("[data-unsentles]").forEach(b=>b.onclick=()=>{
    const i = +b.dataset.unsentles; markUnsent([{...progress.sessions[i], _i:i}]); renderHistory();
  });
  // one kind of a day (🔁 / ⚠️ / 🎯 / 🔥): its own report, marks only its answers
  const kindGroup = v => { const [day, k] = v.split("|"); return {day, sess: [], acts: dayGroup(day).acts.filter(e=>e.k===k), atts: []}; };
  box.querySelectorAll("[data-copykind]").forEach(b=>b.onclick=async()=>{
    const [day, k] = b.dataset.copykind.split("|");
    if (await copyAndMark(kindReport(day, k) + "\n\n" + t("extras.report.updateProgress"), [kindGroup(b.dataset.copykind)], b)) setTimeout(renderHistory, 1500);
  });
  box.querySelectorAll("[data-unsentkind]").forEach(b=>b.onclick=()=>{ markUnsent([kindGroup(b.dataset.unsentkind)]); renderHistory(); });
}
// ⏱ the top of History: all the time in the game + how it is counted (js/activetime.js)
function timeCard(){
  const tt = timeTotal();
  if (!tt.all) return "";
  return t("extras.report.timeTotal", {all: durShort(tt.all), days: tt.days, dw: tn("extras.report.dayWord", tt.days),
    first: esc(fmtDate(tt.first+"T12:00", {day:"numeric",month:"long",year:"numeric"}))});
}
// the report of one kind of a day: «📊 LT-QUEST: 🔁 Повторение · 2026-12-13», its time, its phrases (right / almost / wrong)
function kindReport(day, k){
  const g = dayGroup(day), label = (actKinds().find(x=>x[0]===k) || [k, k])[1], secs = dayTime(g)[k] || 0;
  const L = actLines(label, g.acts.filter(e=>e.k===k), secs);
  L[0] = `📊 LT-QUEST: ${label} · ${day}\n${L[0]}`;
  return L.join("\n");
}


// ---------- finish ----------
let repMode = "day";
function finish(){
  const stats = Object.values(G.stats);
  const pct = G.answered? Math.round(100*G.correct/G.answered):0;
  tick(); // finalize elapsed time
  // XP: only the first full completion of a lesson gets the XP collected by its answers (before clearSession(),
  // so the step save that goes with it already carries the new XP)
  if ((G.warm || []).length) warmPay(false);   // warm-up with a skipped phrase: its XP comes with the lesson
  const firstTime = !lessonFinished(G.pack);
  const xpGained = firstTime ? (G.xpPending || 0) : 0;
  if (xpGained) addXP(xpGained);
  // R1: ACTIVE exercise time — elapsedMs is accumulated by tick() (attempts.js) across active segments only and
  // is kept across resumes, so pauses between заходы are NOT counted. This is what gets persisted.
  const secs = Math.round(G.elapsedMs/1000);   // exact lesson time, open → finish (pauses while exited not counted)
  const mins = Math.max(1, Math.round(G.elapsedMs/60000));
  const visits = G.visits || 1;                // B12: заходы (resumeAttempt counts them)
  clearSession();
  const isSkipped = x => !x.ok && !x.bad;        // every exercise of the phrase was skipped («Закончить урок всё равно?»)
  const skipped = stats.filter(isSkipped);
  const mastered = stats.filter(x=>!isSkipped(x) && x.bad===0 && x.errors.length===0);
  const shaky = stats.filter(x=>x.bad===0 && x.errors.length>0);
  const weak = stats.filter(x=>x.bad>0).sort((a,b)=>b.bad-a.bad);
  G.weakIdx = [...weak,...shaky].map(x=>x.s.i);
  const now = new Date(), day = dayOf(now);

  const lines = [];
  lines.push(t("extras.report.urok2", {pack: G.pack.pack, level: G.pack.level?" ("+G.pack.level+")":"", author: G.pack.author?t("extras.report.avtor", {author: G.pack.author}):"", story: G.pack.story?t("extras.report.istoriya"):"", onlyMistakes: G.onlyMistakes?t("extras.report.povtorOshibok"):""}));
  lines.push(t("extras.report.vremyaUrokShelXp", {day, toLocaleTimeString: fmtTime(now, {hour:"2-digit",minute:"2-digit"}), fmtDur: fmtDur(secs), xpGained}));
  lines.push(t("extras.report.tochnost", {correct: G.correct, answered: G.answered, pct}));
  lines.push("");
  lines.push(t("extras.report.bezOshibok", {length: mastered.length}));
  mastered.forEach(x=>lines.push(`- ${x.s.tg}`));
  if (shaky.length){ lines.push(""); lines.push(t("extras.report.pochtiDiakritikaPodskazkoy", {length: shaky.length})); shaky.forEach(x=>lines.push(`- ${x.s.tg} — ${x.errors.join("; ")}`)); }
  if (weak.length){ lines.push(""); lines.push(t("extras.report.oshibki", {length: weak.length})); weak.forEach(x=>lines.push(`- ${x.s.tg} (${x.s.nt}) — ${x.errors.join("; ")}`)); }
  if (skipped.length){ lines.push(""); lines.push(t("extras.report.propuscheny", {length: skipped.length})); skipped.forEach(x=>lines.push(`- ${x.s.tg}`)); }
  // read-only phrases (lessonPlan, play.js): read, not drilled — no stats, not in progress.sentences / SRS from here
  const readOnly = G.onlyMistakes ? [] : G.pack.sentences.filter((s,i)=>!G.stats[i]);
  if (readOnly.length){ lines.push(""); lines.push(t("extras.report.tolkoChtenie", {length: readOnly.length})); readOnly.forEach(s=>lines.push(`- ${s.tg}`)); }
  const report = lines.join("\n");

  // ---- persist progress ----
  stats.forEach(x=>{
    const r = progress.sentences[x.s.tg] || {nt:x.s.nt, ok:0, bad:0, seen:0};
    r.nt = x.s.nt; r.ok += x.ok; r.bad += x.bad; r.seen++; r.last = day;
    if (isSkipped(x)) r.lastResult = r.lastResult || "";   // not answered: the result of an earlier lesson stays
    else r.lastResult = x.bad ? "ошибка" : x.errors.length ? "почти" : "ок";   // i18n-ignore: stored data (home.js compares "ок")
    progress.sentences[x.s.tg] = r;
  });
  progress.sessions.push({date:now.toISOString(), day, pack:G.pack.pack, lessonId:G.pack.id||"", level:G.pack.level||"",
    started: G.startedAt ? new Date(G.startedAt).toISOString() : "",
    correct:G.correct, answered:G.answered, pct, mins, secs, xpGained, mistakesOnly:!!G.onlyMistakes,
    weak: weak.map(x=>x.s.tg),
    results: stats.map(x=>({tg:x.s.tg, nt:x.s.nt, st: isSkipped(x) ? "skip" : x.bad ? "bad" : x.errors.length ? "meh" : "ok", errors:x.errors.slice(0,6)})),
    report});
  G.sessIndex = progress.sessions.length - 1;
  const key = G.pack.id || G.pack.pack;
  const ps = progress.packs[key] || {plays:0, best:0};
  ps.plays++; ps.best = Math.max(ps.best, pct); ps.last = day;
  progress.packs[key] = ps;
  const meta = lessons.find(l=>l.id===G.pack.id); if (meta) meta.plays = (meta.plays||0)+1;
  // SRS: after the usual progress — one result per sentence from the final build/type/match answers (srs.js lessonResults).
  // Goes to the sheet «SRS» with the pushProgress() below (guest: localStorage).
  // Warm-up steps are not lesson results (they were already answered to SRS) → left out (null keeps the indexes).
  try { SRS.recordLesson(G.queue.map(q=>q.warm ? null : q), G.answers, G.pack.id || "");
    skipped.forEach(x => SRS.addCard(x.s, G.pack.id || ""));
    if (!G.onlyMistakes) lostPhrases(G.pack).forEach(x => SRS.addCard(x, x.lesson || "")); } catch(e){ console.error("SRS", e); }   // skipped phrase: a card too, first review tomorrow
  // rid = id of this result: a retried save carries the same rid, so the server writes it only once
  const reportBody = {rid: G.aid + "-" + now.getTime().toString(36), lessonId:G.pack.id||"", pack:G.pack.pack, level:G.pack.level||"", text:report,
    game:{pct, correct:G.correct, answered:G.answered, mins, weak:weak.map(x=>x.s.tg)}};

  $("#doneEmoji").textContent = pct>=90?"🏆":pct>=70?"🎉":"💪";
  $("#doneTitle").textContent = langPraise().done[pct>=90 ? 0 : pct>=70 ? 1 : 2];   // Я9: in the learned language
  $("#doneSub").textContent = t("extras.report.pravilnyhPredlozheniyBez", {pct, length: mastered.length, length2: stats.length, length3: readOnly.length ? t("extras.report.tolkoChtenie2", {length: readOnly.length}) : "", firstTime: firstTime ? `+${xpGained} XP` : t("extras.report.povtornoeProhozhdenieBezXp")});
  // B12: the same active time as История / отчёт (sum of all заходы, idle time between them not counted)
  $("#doneTime").innerHTML = t("extras.report.urokProyden", {fmtDur: fmtDur(secs), visits: visits > 1 ? t("extras.report.obscheeVremyaVsehZahodov", {visits}) : ""});
  $("#doneSave").innerHTML = "";
  $("#mistakesBtn").classList.toggle("hidden", !G.weakIdx.length);
  // the author hid / deleted this lesson while the attempt was open: it was played to the end, but not again
  const gone = archivedWhy(G.pack.id);
  $("#againBtn").classList.toggle("hidden", !!gone);
  $("#doneGone").classList.toggle("hidden", !gone);
  $("#doneGone").textContent = gone ? t("extras.report.zanovoEgoNachatNo", {archText: archText(G.pack.id)}) : "";
  repMode = "day";
  resetRepFold();
  renderDoneReport();
  show("done"); if (pct>=70) confetti();

  // save the result: progress + lesson report. Shown in the result card; a retry re-sends only what failed.
  if (CLOUD){
    const sent = {progress:false, report:false};
    withLoader($("#doneSave"), t("extras.report.sohranyayuRezultat"), async () => {
      if (!sent.progress){ await pushProgress(); sent.progress = true; if (typeof glossSync === "function") glossSync(); }
      if (!sent.report){ await call("report", reportBody); sent.report = true; }
    }, {fail:t("extras.report.udalosSohranitRezultatPoprobuy"), okText:t("extras.report.rezultatSohranen"), wait:false, course: CURRENT_COURSE})
      .catch(e=>{ if (!e.net && !staleQuiet(e)) toast(t("extras.report.rezultatSohranilsya", {message: esc(e.message)})); });
  } else saveProgress();
  pushDayReport(day);
}
// 754 s → "12 мин 34 сек"
function fmtDur(secs){
  secs = Math.max(0, Math.round(secs||0));
  const h = Math.floor(secs/3600), m = Math.floor(secs%3600/60), s = secs%60;
  if (h) return t("extras.report.chMinSek", {h, m, s});
  return m ? t("extras.report.minSek", {m, s}) : t("extras.report.sek", {s});
}
function doneSessions(){
  const cur = {...progress.sessions[G.sessIndex], _i:G.sessIndex};
  const day = cur.day;
  const g = dayGroup(day);
  if (!g.sess.length) g.sess = [cur];
  return {cur, day, g, sess: g.sess};
}
function renderDoneReport(){
  const {cur, g, sess} = doneSessions();
  $("#dayCount").textContent = `${sess.length} ${lessonsWord(sess.length)}`;
  document.querySelectorAll("#repSwitch button").forEach(b=>b.className = "btn small" + (b.dataset.rep===repMode ? "" : " ghost"));
  $("#report").textContent = repMode==="day" ? reportFor([g]) : lessonReport(cur) + "\n\n" + t("extras.report.updateProgress");
  const sent = repMode==="day" ? groupSent(g) : !!cur.sent;
  $("#sentMark").textContent = sent ? (repMode==="day" ? t("extras.report.denUzheOtpravlen") : t("extras.report.urokUzheOtpravlen")) : "";
  // B10: after a copy the report is marked sent — «📮 Отчёт не отправлен» lets the player undo that
  $("#unsentBtn").classList.toggle("hidden", !sent);
}
document.querySelectorAll("#repSwitch button").forEach(b=>b.onclick=()=>{ repMode = b.dataset.rep; renderDoneReport(); });
$("#copyBtn").onclick = async () => {
  const {cur, g} = doneSessions();
  if (await copyAndMark($("#report").textContent, repMode==="day" ? [g] : [cur], $("#copyBtn"))) setTimeout(renderDoneReport, 2300);
};
// B10: «📮 Отчёт не отправлен» on the finish screen — mark the shown (day / lesson) report as not sent
$("#unsentBtn").onclick = () => {
  const {cur, g} = doneSessions();
  markUnsent(repMode==="day" ? [g] : [cur]);
  renderDoneReport();
};
$("#againBtn").onclick = () => startLesson(G.pack, $("#doneSave"));
$("#mistakesBtn").onclick = () => startGame(G.pack, G.weakIdx);
$("#doneHomeBtn").onclick = () => renderHome();
// B11: fold/unfold the report window («Отчёт для ChatGPT») — a toggle, so the big report can be hidden.
$("#repFoldBtn").onclick = () => {
  const folded = $("#report").classList.toggle("hidden");
  $("#repFoldBtn").textContent = folded ? t("extras.report.razvernut") : t("extras.report.svernut");
  $("#repFoldBtn").setAttribute("aria-expanded", String(!folded));
};
// R6 + B11 (2026-12-09): every new end-of-lesson screen starts with the report FOLDED («Развернуть ▾»), even if the
// player unfolded it on the previous end screen — so «Дальше» above it is on the screen; «📋 Скопировать» works folded too.
function resetRepFold(){
  $("#report").classList.add("hidden");
  $("#repFoldBtn").textContent = t("extras.report.razvernut");
  $("#repFoldBtn").setAttribute("aria-expanded", "false");
}
// Я4d: a language switch on the finish screen — the report text and the fold button follow (the rest of that screen is drawn once, by the lesson end)
onUiLang(() => {
  if (document.body.dataset.screen !== "done") return;
  renderDoneReport();
  $("#repFoldBtn").textContent = $("#report").classList.contains("hidden") ? t("extras.report.razvernut") : t("extras.report.svernut");
});
