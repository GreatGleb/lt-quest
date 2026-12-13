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
  if (day === todayKey()) return "Сегодня";
  if (day === dayOf(Date.now()-86400000)) return "Вчера";
  return new Date(day+"T12:00").toLocaleDateString("ru", {weekday:"short", day:"numeric", month:"long"});
}
const lessonsWord = n => n%10===1&&n%100!==11 ? "урок" : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? "урока" : "уроков";
const phrWord = n => n%10===1&&n%100!==11 ? "фраза" : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? "фразы" : "фраз";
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
const actRu = lt => (SRS.deck[lt] || {}).ru || ((progress.sentences || {})[lt] || {}).ru || "";
const ACT_KINDS = [["warm", "🔥 Разминка перед уроками"], ["review", "🔁 Повторение"],
                   ["problems", "⚠️ Ошибки (проблемные)"], ["words", "🎯 Тренировки слов"]];
// called by srsReviewed (js/review.js) from grade(): G.queue[G.pos] is the answered step, G.answers[G.pos] its answer
function logAct(lt, kind, r){
  if (!kind) return;
  const q = G && G.queue && G.queue[G.pos], a = G && G.answers && G.answers[G.pos];
  const e = {t: new Date().toISOString(), d: todayKey(), k: kind, lt: String(lt).slice(0, 160), r};
  if (r !== "ok"){
    const ru = q && q.s && q.s.lt === lt ? q.s.ru : "";
    if (ru && !actRu(lt)) e.ru = String(ru).slice(0, 100);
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
  return s.report || `📊 Урок: ${s.pack} · ${s.pct}% (${s.correct}/${s.answered})\n(подробностей нет — урок пройден до появления отчётов)`;
}
function summarize(sess){
  const sum = k => sess.reduce((a,s)=>a+(Number(s[k])||0),0);
  const correct = sum("correct"), answered = sum("answered");
  const by = new Map();
  sess.forEach(s=>(s.results||[]).forEach(r=>{
    const e = by.get(r.lt) || {lt:r.lt, ru:r.ru, hist:[], errors:[]};
    e.hist.push(r.st); (r.errors||[]).forEach(x=>{ if (!e.errors.includes(x)) e.errors.push(x); });
    by.set(r.lt, e);
  }));
  const cat = {mastered:[], fixed:[], shaky:[], weak:[]};
  by.forEach(e=>{
    const last = e.hist[e.hist.length-1];
    if (last==="bad") cat.weak.push(e);
    else if (last==="meh") cat.shaky.push(e);
    else if (e.hist.some(h=>h!=="ok")) cat.fixed.push(e);
    else cat.mastered.push(e);
  });
  return {correct, answered, pct: answered ? Math.round(100*correct/answered) : 0, mins: sum("mins"), xp: sum("xpGained"), ...cat};
}
const errLine = e => `- ${e.lt}${e.ru?" ("+e.ru+")":""}${e.errors.length?" — "+e.errors.slice(0,4).join("; "):""}`;
// one kind of answers outside lessons: «верно k из n», the right phrases in short, the mistakes in full
function actLines(label, acts, secs){
  const by = new Map();
  acts.forEach(x=>{
    const e = by.get(x.lt) || {lt:x.lt, ru:actRu(x.lt), rs:[], errors:[]};
    e.rs.push(x.r); if (x.ru) e.ru = x.ru; if (x.e && !e.errors.includes(x.e)) e.errors.push(x.e);
    by.set(x.lt, e);
  });
  // counted by PHRASE (a phrase answered in two rounds is one): верно = without a wrong answer = ✅ + 🟡
  const es = [...by.values()];
  const bad = es.filter(e=>e.rs.includes("bad")), meh = es.filter(e=>!e.rs.includes("bad") && e.rs.some(r=>r!=="ok")),
        okd = es.filter(e=>e.rs.every(r=>r==="ok")), n = es.length;
  const L = [`${label}: ${n} ${phrWord(n)} · верно ${n - bad.length} из ${n}${secs > 0 ? ` · ⏱ ${durShort(secs)}` : ""}`];
  if (okd.length) L.push(`✅ Верно (${okd.length}): ${okd.map(e=>e.lt).join(" · ")}`);
  if (meh.length){ L.push(`🟡 Почти (диакритика / подсказка) (${meh.length}):`); meh.forEach(e=>L.push(errLine(e))); }
  if (bad.length){ L.push(`❌ Ошибки (${bad.length}):`); bad.forEach(e=>L.push(errLine(e))); }
  return L;
}
// a started, not passed lesson: «ответил k из n» + its mistakes (AT.attempts: answers, stats.errors)
function attemptLines(a){
  const p = AT.packs[a.key], sents = p && p.sentences || [];
  const name = p ? `${p.pack}${p.level ? " (" + p.level + ")" : ""}` : a.key;
  const steps = (a.queue || []).map((q,i)=>({q,i})).filter(x=>!x.q.w && !x.q.r);
  const done = steps.filter(x=>(a.answers || {})[x.i]).length;
  const L = [`- ${name} — ответил ${done} из ${steps.length}${a.answered ? ` · верно ${a.correct||0} из ${a.answered}` : ""}`];
  Object.keys(a.stats || {}).forEach(i=>{
    const st = a.stats[i], s = sents[i];
    if (!s || !(st.errors || []).length) return;
    L.push(`  ${st.bad ? "❌" : "🟡"} ${s.lt}${s.ru?" ("+s.ru+")":""} — ${st.errors.slice(0,4).join("; ")}`);
  });
  return L;
}
// the activity of one day beyond finished lessons ([] = none)
function activityLines(g){
  const L = [], legacy = !g.part && (progress.reviewKinds || {})[g.day] || {}, tm = dayTime(g);
  ACT_KINDS.forEach(([k, label])=>{
    const acts = g.acts.filter(e=>e.k===k);
    if (acts.length) L.push("", ...actLines(label, acts, tm[k]));
    else if (legacy[k]) L.push("", `${label}: ${legacy[k]} ${phrWord(legacy[k])}`);   // a day from before the log: only the count
  });
  if (g.atts.length){
    L.push("", `⏸ Начатые, но не пройденные уроки (${g.atts.length}):`);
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
  L.push(multi ? `📊 LT-QUEST: ОТЧЁТ ЗА ${groups.length} ДН. (${groups[0].day} — ${groups[groups.length-1].day})` : `📊 LT-QUEST: ОТЧЁТ ЗА ДЕНЬ ${groups[0].day}`);
  // ⏱ all practice of the day(s), by kind (js/activetime.js): presses + ≤ 1 min after each sign of life
  const tm = {}; groups.forEach(g=>{ const t = dayTime(g); Object.keys(t).forEach(k=>{ if (typeof t[k] === "number") tm[k] = (tm[k] || 0) + t[k]; }); });
  const mins = minsOf(tm.all || 0);
  L.push(all.length ? `${all.length} ${lessonsWord(all.length)} · точность ${sm.correct}/${sm.answered} (${sm.pct}%) · +${sm.xp} XP` : "Пройденных уроков нет");
  if (mins) L.push(`⏱ Время занятий: ~${mins} мин${timeParts(tm) ? ` — ${timeParts(tm)}` : ""} (простой дольше минуты не считается)`);
  const extra = [acts.length ? `вне уроков ${acts.length} ${ansWord(acts.length)} (верно ${acts.filter(e=>e.r!=="bad").length})` : "",
                 atts.length ? `начатых уроков: ${atts.length}` : ""].filter(Boolean);
  if (extra.length) L.push(extra.join(" · ").replace(/^./, c=>c.toUpperCase()));
  if (all.length){
    L.push("");
    groups.forEach(g=>{
      if (!g.sess.length) return;
      if (multi) L.push(`📅 ${g.day}:`);
      g.sess.forEach(s=>L.push(`- ${s.pack}${s.level?" ("+s.level+")":""} — ${s.pct}%${s.mistakesOnly?" · 🎯 повтор ошибок":""}${s.sent?" · 📨 уже отправлялся":""}${s.secs!=null?` · ⏱ ${fmtDur(s.secs)}`:""}`));
    });
  }
  // ---- B9: everything else the player did — warm-up, review, problems, word training, unfinished lessons; by day ----
  const act = groups.map(g=>[g.day, activityLines(g)]).filter(x=>x[1].length);
  if (act.length){
    L.push("");
    L.push(multi ? "──────── Активность по дням ────────" : "──────── Активность за день ────────");
    act.forEach(([day, lines])=>{ if (multi){ L.push(""); L.push(`📅 ${day}`); } L.push(...(multi ? lines : lines.slice(1))); });
  }
  if (all.length){
    L.push("");
    L.push(`✅ Освоено (${sm.mastered.length}):`); sm.mastered.forEach(e=>L.push(`- ${e.lt}`));
    if (sm.fixed.length){ L.push(""); L.push(`🔁 Были ошибки, но исправил (${sm.fixed.length}):`); sm.fixed.forEach(e=>L.push(errLine(e))); }
    if (sm.shaky.length){ L.push(""); L.push(`🟡 Почти (диакритика / подсказка) (${sm.shaky.length}):`); sm.shaky.forEach(e=>L.push(errLine(e))); }
    if (sm.weak.length){ L.push(""); L.push(`❌ Ошибки (${sm.weak.length}):`); sm.weak.forEach(e=>L.push(errLine(e))); }
    L.push(""); L.push("──────── Подробно по урокам ────────");
    groups.forEach(g=>{
      if (!g.sess.length) return;
      if (multi){ L.push(""); L.push(`📅 ${g.day}`); }
      g.sess.forEach((s,k)=>{ L.push(""); L.push(`#${k+1}${s.sent?" (📨 уже отправлялся)":""}`); L.push(lessonReport(s)); });
    });
  }
  L.push(""); L.push(multi ? "Это отчёт за несколько дней. Обнови мой прогресс и дай следующий урок." : "Обнови мой прогресс и дай следующий урок.");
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
  btn.textContent = ok ? "✅ Скопировано — вставь в ChatGPT" : "⚠️ не скопировалось";
  if (ok) markSent(what);
  setTimeout(()=>{ btn.textContent = old; }, 2200);
  return ok;
}
// every day with something not sent yet: only those lessons / answers / attempts (oldest first)
function unsentGroups(){
  return activeDays().map(d=>dayGroup(d, true)).filter(g=>!groupEmpty(g));
}
// «1 ответ / 2 ответа / 5 ответов»
const ansWord = n => n%10===1&&n%100!==11 ? "ответ" : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? "ответа" : "ответов";
function renderUnsent(){
  const card = $("#unsentCard"), groups = unsentGroups();
  if (!groups.length){ card.classList.add("hidden"); return; }
  const n = groups.reduce((a,g)=>a+g.sess.length,0), m = groups.reduce((a,g)=>a+g.acts.length,0),
        k = groups.reduce((a,g)=>a+g.atts.length,0);
  const ans = ansWord(m);
  const what = [n ? `${n} ${lessonsWord(n)}` : "", m ? `${m} ${ans} в повторах` : "",
                k ? `${k} ${k%10===1&&k%100!==11 ? "начатый урок" : "начатых " + lessonsWord(k)}` : ""].filter(Boolean);
  const days = groups.length, dw = days%10===1&&days%100!==11 ? "день" : [2,3,4].includes(days%10)&&![12,13,14].includes(days%100) ? "дня" : "дней";
  card.classList.remove("hidden");
  card.innerHTML = `<div class="row"><div class="us-txt">📮 Не отправлено в ChatGPT${days>1?` (${days} ${dw})`:""}: <b>${what.map(w => `<span class="nw">${w}</span>`).join(", ")}</b></div>
    <button class="btn small" id="sendUnsentBtn" title="Скопировать выжимку всех неотправленных отчётов для ChatGPT">📋 Взять все неотправленные</button></div>`;
  $("#sendUnsentBtn").onclick = async e => { const gs = unsentGroups(); if (await copyAndMark(reportFor(gs), gs, e.target)) setTimeout(renderUnsent, 1500); };
}
// "🕐 10:05 → 10:17" (start → finish). Start = saved `started`; for older lessons it is worked out from the duration.
const hhmm = d => new Date(d).toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"});
function lessonWhen(s){
  const end = new Date(s.date);
  const start = s.started ? new Date(s.started) : s.secs != null ? new Date(end - s.secs*1000) : null;
  if (!start) return `🕐 закончен в ${hhmm(end)}`;
  const startDay = dayOf(start) !== dayOf(end) ? start.toLocaleDateString("ru",{day:"numeric",month:"short"}) + " " : "";
  return `🕐 ${startDay}${hhmm(start)} → ${hhmm(end)}`;
}
function renderHistory(){
  const box = $("#historyBox");
  const days = activeDays().reverse();
  if (!days.length){ box.innerHTML = `<div class="card muted">Пока пусто — пройди первый урок 🙂</div>`; return; }
  box.innerHTML = timeCard() + days.slice(0, 90).map(day=>{
    const g = dayGroup(day), sess = g.sess, sm = summarize(sess);
    const sent = groupSent(g), hasSent = groupHasSent(g);
    const bad = g.acts.filter(e=>e.r==="bad").length;
    const tm = dayTime(g), mins = minsOf(tm.all), parts = timeParts(tm);
    const kinds = ACT_KINDS.map(([k, label])=>({k, label, acts: g.acts.filter(e=>e.k===k), secs: tm[k] || 0})).filter(x=>x.acts.length);
    const what = [mins ? `⏱ ~${mins} мин занятий${parts && !tm.old ? `<br><span style="font-size:13px">${parts}</span>` : ""}` : "",
      sess.length ? `${sess.length} ${lessonsWord(sess.length)} · ${sm.pct}%${sm.xp?` · +${sm.xp} XP`:""}` : "",
      g.acts.length ? `🔁 ${g.acts.length} ${phrWord(g.acts.length)} вне уроков${bad?` · ❌ ${bad} с ошибкой`:""}` : "",
      g.atts.length ? `⏸ начато уроков: ${g.atts.length}` : ""].filter(Boolean).join("<br>");
    return `<div class="card">
      <div class="row"><div style="flex:1"><b style="font-size:18px">${esc(dayLabel(day))}</b> <span class="muted" style="font-size:13px">${day}</span><br>
        <span class="muted" style="font-size:14px">${what}</span></div>
        <span style="font-size:13px;color:${sent?"var(--green)":"var(--accent)"}">${sent?"✅ отправлено":"📮 не отправлено"}</span></div>
      <div class="row" style="margin-top:10px"><button class="btn small" data-copyday="${day}">📋 Отчёт за день</button>
        ${hasSent ? `<button class="btn ghost small" data-unsentday="${day}" title="Отметить, что отчёт не был отправлен в ChatGPT">📮 Отчёт не отправлен</button>` : ""}</div>
      ${sess.length ? `<details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Уроки (${sess.length})</summary>
        ${[...sess].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(s=>`<div class="pk" style="margin-top:8px"><div><b>${esc(s.pack)}</b>${s.mistakesOnly?" 🎯":""}<br>
            <span class="muted" style="font-size:13px">${lessonWhen(s)} · ${s.pct}%${s.secs!=null?` · ⏱ ${fmtDur(s.secs)}`:""}${s.sent?" · 📨 отправлен":""}</span></div>
            <button class="btn ghost small" data-copyles="${s._i}" title="Скопировать отчёт урока">📋</button>
            ${s.sent ? `<button class="btn ghost small" data-unsentles="${s._i}" title="Отметить, что отчёт не был отправлен в ChatGPT">📮</button>` : ""}</div>
          <details><summary class="muted" style="cursor:pointer;font-size:13px">показать отчёт</summary><pre class="report">${esc(lessonReport(s))}</pre></details>`).join("")}
      </details>` : ""}
      ${kinds.length ? `<details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Повторы (${kinds.length})</summary>
        ${kinds.map(x=>{ const n = new Set(x.acts.map(e=>e.lt)).size, bad = new Set(x.acts.filter(e=>e.r==="bad").map(e=>e.lt)).size,
                             sent = x.acts.every(e=>e.s), some = x.acts.some(e=>e.s);
          return `<div class="pk" style="margin-top:8px"><div><b>${esc(x.label)}</b><br>
            <span class="muted" style="font-size:13px">${n} ${phrWord(n)}${bad ? ` · ❌ ${bad} с ошибкой` : ""}${x.secs ? ` · ⏱ ${fmtDur(x.secs)}` : ""}${sent ? " · 📨 отправлен" : ""}</span></div>
            <button class="btn ghost small" data-copykind="${day}|${x.k}" title="Скопировать отчёт: ${esc(x.label)}">📋</button>
            ${some ? `<button class="btn ghost small" data-unsentkind="${day}|${x.k}" title="Отметить, что отчёт не был отправлен в ChatGPT">📮</button>` : ""}</div>
          <details><summary class="muted" style="cursor:pointer;font-size:13px">показать отчёт</summary><pre class="report">${esc(kindReport(day, x.k))}</pre></details>`; }).join("")}
      </details>` : ""}</div>`;
  }).join("");
  box.querySelectorAll("[data-copyday]").forEach(b=>b.onclick=async()=>{
    const g = dayGroup(b.dataset.copyday);
    if (await copyAndMark(reportFor([g]), [g], b)) setTimeout(renderHistory, 1500);
  });
  box.querySelectorAll("[data-copyles]").forEach(b=>b.onclick=async()=>{
    const i = +b.dataset.copyles, s = {...progress.sessions[i], _i:i};
    if (await copyAndMark(lessonReport(s) + "\n\nОбнови мой прогресс и дай следующий урок.", [s], b)) setTimeout(renderHistory, 1500);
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
    if (await copyAndMark(kindReport(day, k) + "\n\nОбнови мой прогресс и дай следующий урок.", [kindGroup(b.dataset.copykind)], b)) setTimeout(renderHistory, 1500);
  });
  box.querySelectorAll("[data-unsentkind]").forEach(b=>b.onclick=()=>{ markUnsent([kindGroup(b.dataset.unsentkind)]); renderHistory(); });
}
// ⏱ the top of History: all the time in the game + how it is counted (js/activetime.js)
function timeCard(){
  const t = timeTotal();
  if (!t.all) return "";
  const dw = n => n%10===1&&n%100!==11 ? "день" : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? "дня" : "дней";
  return `<div class="card" id="timeTotal">
    <div class="row"><div style="flex:1"><b style="font-size:18px">⏱ Всего в игре: ${durShort(t.all)}</b><br>
      <span class="muted" style="font-size:14px">${t.days} ${dw(t.days)} занятий · с ${esc(new Date(t.first+"T12:00").toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric"}))}</span></div></div>
    <div class="muted" style="font-size:13px;margin-top:8px">Считается только время в уроках и упражнениях — разминка, 🔁 повторение,
      ⚠️ проблемные, 🎯 слова. Главная, словарь и история не считаются. Если больше минуты нет никаких действий
      (ни нажатий, ни ввода, ни движения мыши или пальца), дальше время не идёт. До 13 декабря 2026 — только время уроков.</div></div>`;
}
// the report of one kind of a day: «📊 LT-QUEST: 🔁 Повторение · 2026-12-13», its time, its phrases (right / almost / wrong)
function kindReport(day, k){
  const g = dayGroup(day), label = (ACT_KINDS.find(x=>x[0]===k) || [k, k])[1], secs = dayTime(g)[k] || 0;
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
  const mastered = stats.filter(x=>x.bad===0 && x.errors.length===0);
  const shaky = stats.filter(x=>x.bad===0 && x.errors.length>0);
  const weak = stats.filter(x=>x.bad>0).sort((a,b)=>b.bad-a.bad);
  G.weakIdx = [...weak,...shaky].map(x=>x.s.i);
  const now = new Date(), day = dayOf(now);

  const lines = [];
  lines.push(`📊 Урок: ${G.pack.pack}${G.pack.level?" ("+G.pack.level+")":""}${G.pack.author?" · автор "+G.pack.author:""}${G.pack.story?" · 📖 история":""}${G.onlyMistakes?" · 🎯 повтор ошибок":""}`);
  lines.push(`Время: ${day} ${now.toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit"})} · урок шёл ${fmtDur(secs)} · +${xpGained} XP`);
  lines.push(`Точность: ${G.correct}/${G.answered} (${pct}%)`);
  lines.push("");
  lines.push(`✅ Без ошибок (${mastered.length}):`);
  mastered.forEach(x=>lines.push(`- ${x.s.lt}`));
  if (shaky.length){ lines.push(""); lines.push(`🟡 Почти (диакритика или с подсказкой) (${shaky.length}):`); shaky.forEach(x=>lines.push(`- ${x.s.lt} — ${x.errors.join("; ")}`)); }
  if (weak.length){ lines.push(""); lines.push(`❌ Ошибки (${weak.length}):`); weak.forEach(x=>lines.push(`- ${x.s.lt} (${x.s.ru}) — ${x.errors.join("; ")}`)); }
  // read-only phrases (lessonPlan, play.js): read, not drilled — no stats, not in progress.sentences / SRS from here
  const readOnly = G.onlyMistakes ? [] : G.pack.sentences.filter((s,i)=>!G.stats[i]);
  if (readOnly.length){ lines.push(""); lines.push(`📖 только чтение (${readOnly.length}):`); readOnly.forEach(s=>lines.push(`- ${s.lt}`)); }
  const report = lines.join("\n");

  // ---- persist progress ----
  stats.forEach(x=>{
    const r = progress.sentences[x.s.lt] || {ru:x.s.ru, ok:0, bad:0, seen:0};
    r.ru = x.s.ru; r.ok += x.ok; r.bad += x.bad; r.seen++; r.last = day;
    r.lastResult = x.bad ? "ошибка" : x.errors.length ? "почти" : "ок";
    progress.sentences[x.s.lt] = r;
  });
  progress.sessions.push({date:now.toISOString(), day, pack:G.pack.pack, lessonId:G.pack.id||"", level:G.pack.level||"",
    started: G.startedAt ? new Date(G.startedAt).toISOString() : "",
    correct:G.correct, answered:G.answered, pct, mins, secs, xpGained, mistakesOnly:!!G.onlyMistakes,
    weak: weak.map(x=>x.s.lt),
    results: stats.map(x=>({lt:x.s.lt, ru:x.s.ru, st: x.bad ? "bad" : x.errors.length ? "meh" : "ok", errors:x.errors.slice(0,6)})),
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
  try { SRS.recordLesson(G.queue.map(q=>q.warm ? null : q), G.answers, G.pack.id || ""); } catch(e){ console.error("SRS", e); }
  // rid = id of this result: a retried save carries the same rid, so the server writes it only once
  const reportBody = {rid: G.aid + "-" + now.getTime().toString(36), lessonId:G.pack.id||"", pack:G.pack.pack, level:G.pack.level||"", text:report,
    game:{pct, correct:G.correct, answered:G.answered, mins, weak:weak.map(x=>x.s.lt)}};

  $("#doneEmoji").textContent = pct>=90?"🏆":pct>=70?"🎉":"💪";
  $("#doneTitle").textContent = pct>=90?"Puiku!":pct>=70?"Gerai!":"Dar kartą!";
  $("#doneSub").textContent = `${pct}% правильных · ${mastered.length}/${stats.length} предложений без ошибок${readOnly.length ? ` · 📖 ${readOnly.length} только чтение` : ""} · ${firstTime ? `+${xpGained} XP` : "повторное прохождение — без XP"}`;
  // B12: the same active time as История / отчёт (sum of all заходы, idle time between them not counted)
  $("#doneTime").innerHTML = `⏱ Урок пройден за ${fmtDur(secs)}${visits > 1 ? `<span class="muted" style="display:block;font-size:13px;font-weight:600">— общее время всех ${visits} заходов</span>` : ""}`;
  $("#doneSave").innerHTML = "";
  $("#mistakesBtn").classList.toggle("hidden", !G.weakIdx.length);
  // the author hid / deleted this lesson while the attempt was open: it was played to the end, but not again
  const gone = archivedWhy(G.pack.id);
  $("#againBtn").classList.toggle("hidden", !!gone);
  $("#doneGone").classList.toggle("hidden", !gone);
  $("#doneGone").textContent = gone ? `${archText(G.pack.id)} — заново его не начать, но результат сохранён` : "";
  repMode = "day";
  resetRepFold();
  renderDoneReport();
  show("done"); if (pct>=70) confetti();

  // save the result: progress + lesson report. Shown in the result card; a retry re-sends only what failed.
  if (CLOUD){
    const sent = {progress:false, report:false};
    withLoader($("#doneSave"), "сохраняю результат…", async () => {
      if (!sent.progress){ await pushProgress(); sent.progress = true; }
      if (!sent.report){ await call("report", reportBody); sent.report = true; }
    }, {fail:"Не удалось сохранить результат, попробуй ещё раз", okText:"☁️ Результат сохранён", wait:false})
      .catch(e=>{ if (!e.net) toast("⚠️ Результат не сохранился: "+esc(e.message)); });
  } else saveProgress();
  pushDayReport(day);
}
// 754 s → "12 мин 34 сек"
function fmtDur(secs){
  secs = Math.max(0, Math.round(secs||0));
  const h = Math.floor(secs/3600), m = Math.floor(secs%3600/60), s = secs%60;
  if (h) return `${h} ч ${m} мин ${s} сек`;
  return m ? `${m} мин ${s} сек` : `${s} сек`;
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
  $("#report").textContent = repMode==="day" ? reportFor([g]) : lessonReport(cur) + "\n\nОбнови мой прогресс и дай следующий урок.";
  const sent = repMode==="day" ? groupSent(g) : !!cur.sent;
  $("#sentMark").textContent = sent ? (repMode==="day" ? "✅ день уже отправлен" : "✅ урок уже отправлен") : "";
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
  $("#repFoldBtn").textContent = folded ? "Развернуть ▾" : "Свернуть ▴";
  $("#repFoldBtn").setAttribute("aria-expanded", String(!folded));
};
// R6 + B11 (2026-12-09): every new end-of-lesson screen starts with the report FOLDED («Развернуть ▾»), even if the
// player unfolded it on the previous end screen — so «Дальше» above it is on the screen; «📋 Скопировать» works folded too.
function resetRepFold(){
  $("#report").classList.add("hidden");
  $("#repFoldBtn").textContent = "Развернуть ▾";
  $("#repFoldBtn").setAttribute("aria-expanded", "false");
}
