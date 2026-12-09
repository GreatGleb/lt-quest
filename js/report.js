// LT Quest — reports for ChatGPT, history, lesson finish screen

// ---------- reports & history ----------
// Every finished lesson is stored in progress.sessions with its full report (`report`) and
// per-sentence results (`results`). Day reports are built from them; `sent` marks what went to ChatGPT.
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
// groups: [[day, sessions[]], …] (oldest first)
function reportFor(groups){
  const all = groups.flatMap(g=>g[1]);
  const sm = summarize(all);
  const multi = groups.length > 1;
  const L = [];
  L.push(multi ? `📊 LT-QUEST: ОТЧЁТ ЗА ${groups.length} ДН. (${groups[0][0]} — ${groups[groups.length-1][0]})` : `📊 LT-QUEST: ОТЧЁТ ЗА ДЕНЬ ${groups[0][0]}`);
  L.push(`${all.length} ${lessonsWord(all.length)} · точность ${sm.correct}/${sm.answered} (${sm.pct}%) · ~${sm.mins} мин · +${sm.xp} XP`);
  L.push("");
  groups.forEach(([day, sess])=>{
    if (multi) L.push(`📅 ${day}:`);
    sess.forEach(s=>L.push(`- ${s.pack}${s.level?" ("+s.level+")":""} — ${s.pct}%${s.mistakesOnly?" · 🎯 повтор ошибок":""}${s.sent?" · 📨 уже отправлялся":""}`));
  });
  // ---- B9: the day's activity beyond finished lessons — repetitions, errors (problems), word trainings,
  //      unfinished (started, not passed) lessons. Added to the report, the finished-lesson part is unchanged. ----
  const kinds = progress.reviewKinds || {};
  const act = {reps:0, problems:0, words:0, attempts:[]};
  groups.forEach(([day, sess])=>{
    const k = kinds[day] || {};
    act.reps += k.review || 0;
    act.problems += k.problems || 0;
    act.words += k.words || 0;
    // R5: an attempt belongs to a lesson that was completed this day → not «непройденный».
    // Attempt key = lessonKey(pack) = pack.id || pack.pack; a finished session matches via lessonId || pack.
    // M2: a «🎯 только ошибки» session (mistakesOnly) does not pass the lesson — its full attempt stays «не пройденный».
    const done = new Set(sess.filter(s=>!s.mistakesOnly).map(s=>s.lessonId || s.pack));
    (AT.attempts||[]).forEach(a=>{ if (dayOf(a.savedAt || a.startedAt) === day && !done.has(a.key)) act.attempts.push({a, day}); });
  });
  if (act.reps || act.problems || act.words || act.attempts.length){
    L.push("");
    L.push("──────── Активность за день ────────");
    if (act.reps) L.push(`🔁 Повторение: ${act.reps} ${phrWord(act.reps)}`);
    if (act.problems) L.push(`⚠️ Ошибки (проблемные): ${act.problems} ${phrWord(act.problems)}`);
    if (act.words) L.push(`🎯 Тренировки слов: ${act.words} ${phrWord(act.words)}`);
    if (act.attempts.length){
      L.push(`⏸ Начатые, но не пройденные уроки (${act.attempts.length}):`);
      act.attempts.forEach(({a, day})=>{
        const p = AT.packs[a.key];
        const name = p ? `${p.pack}${p.level ? " (" + p.level + ")" : ""}` : a.key;
        L.push(`- ${name}${multi ? ` [${day}]` : ""}`);
      });
    }
  }
  const line = e => `- ${e.lt}${e.ru?" ("+e.ru+")":""}${e.errors.length?" — "+e.errors.slice(0,4).join("; "):""}`;
  L.push("");
  L.push(`✅ Освоено (${sm.mastered.length}):`); sm.mastered.forEach(e=>L.push(`- ${e.lt}`));
  if (sm.fixed.length){ L.push(""); L.push(`🔁 Были ошибки, но исправил (${sm.fixed.length}):`); sm.fixed.forEach(e=>L.push(line(e))); }
  if (sm.shaky.length){ L.push(""); L.push(`🟡 Почти (диакритика / подсказка) (${sm.shaky.length}):`); sm.shaky.forEach(e=>L.push(line(e))); }
  if (sm.weak.length){ L.push(""); L.push(`❌ Ошибки (${sm.weak.length}):`); sm.weak.forEach(e=>L.push(line(e))); }
  L.push(""); L.push("──────── Подробно по урокам ────────");
  groups.forEach(([day, sess])=>{
    if (multi){ L.push(""); L.push(`📅 ${day}`); }
    sess.forEach((s,k)=>{ L.push(""); L.push(`#${k+1}${s.sent?" (📨 уже отправлялся)":""}`); L.push(lessonReport(s)); });
  });
  L.push(""); L.push(multi ? "Это отчёт за несколько дней. Обнови мой прогресс и дай следующий урок." : "Обнови мой прогресс и дай следующий урок.");
  return L.join("\n");
}
function pushDayReport(day){
  if (!CLOUD) return;
  const sess = sessionsByDay().get(day) || [];
  if (!sess.length) return;
  const sm = summarize(sess);
  call("day-report", {day, text: reportFor([[day, sess]]), lessons: sess.length, pct: sm.pct, mins: sm.mins, xp: sm.xp,
    sent: sess.every(s=>s.sent)}).catch(()=>{});   // older backend without this endpoint → ignore
}
function markSent(sess){
  const now = new Date().toISOString();
  sess.forEach(s=>{ progress.sessions[s._i].sent = now; });
  saveProgress();
  [...new Set(sess.map(s=>s.day || dayOf(s.date)))].forEach(pushDayReport);
}
// B10: «📮 Отчёт не отправлен» — a copied report can be marked back as NOT sent
// (it was copied to the clipboard, but the player did not actually paste it into ChatGPT).
function markUnsent(sess){
  sess.forEach(s=>{ delete progress.sessions[s._i].sent; });
  saveProgress();
  [...new Set(sess.map(s=>s.day || dayOf(s.date)))].forEach(pushDayReport);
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
async function copyAndMark(text, sess, btn){
  const old = btn.textContent;
  const ok = await copyText(text);
  btn.textContent = ok ? "✅ Скопировано — вставь в ChatGPT" : "⚠️ не скопировалось";
  if (ok) markSent(sess);
  setTimeout(()=>{ btn.textContent = old; }, 2200);
  return ok;
}
function unsentGroups(){
  const m = sessionsByDay();
  return [...m.keys()].sort().map(d=>[d, m.get(d).filter(s=>!s.sent && !isLegacy(s))]).filter(g=>g[1].length);
}
function renderUnsent(){
  const card = $("#unsentCard"), groups = unsentGroups();
  const n = groups.reduce((a,g)=>a+g[1].length,0);
  if (!n){ card.classList.add("hidden"); return; }
  card.classList.remove("hidden");
  card.innerHTML = `<div class="row"><div class="us-txt">📮 <b>${n} ${lessonsWord(n)}</b>${groups.length>1?` за ${groups.length} дн.`:""} не отправлено в ChatGPT</div>
    <button class="btn small" id="sendUnsentBtn" title="Скопировать выжимку всех неотправленных отчётов для ChatGPT">📋 Взять все неотправленные</button></div>`;
  $("#sendUnsentBtn").onclick = async e => { if (await copyAndMark(reportFor(groups), groups.flatMap(g=>g[1]), e.target)) setTimeout(renderUnsent, 1500); };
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
  const box = $("#historyBox"), m = sessionsByDay();
  const days = [...m.keys()].sort().reverse();
  if (!days.length){ box.innerHTML = `<div class="card muted">Пока пусто — пройди первый урок 🙂</div>`; return; }
  box.innerHTML = days.slice(0, 90).map(day=>{
    const sess = m.get(day), sm = summarize(sess);
    const sent = sess.every(s=>s.sent || isLegacy(s));
    const hasSent = sess.some(s=>s.sent);
    return `<div class="card">
      <div class="row"><div style="flex:1"><b style="font-size:18px">${esc(dayLabel(day))}</b> <span class="muted" style="font-size:13px">${day}</span><br>
        <span class="muted" style="font-size:14px">${sess.length} ${lessonsWord(sess.length)} · ${sm.pct}% · ~${sm.mins} мин${sm.xp?` · +${sm.xp} XP`:""}</span></div>
        <span style="font-size:13px;color:${sent?"var(--green)":"var(--accent)"}">${sent?"✅ отправлено":"📮 не отправлено"}</span></div>
      <div class="row" style="margin-top:10px"><button class="btn small" data-copyday="${day}">📋 Отчёт за день</button>
        ${hasSent ? `<button class="btn ghost small" data-unsentday="${day}" title="Отметить, что отчёт не был отправлен в ChatGPT">📮 Отчёт не отправлен</button>` : ""}</div>
      <details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Уроки (${sess.length})</summary>
        ${[...sess].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(s=>`<div class="pk" style="margin-top:8px"><div><b>${esc(s.pack)}</b>${s.mistakesOnly?" 🎯":""}<br>
            <span class="muted" style="font-size:13px">${lessonWhen(s)} · ${s.pct}%${s.secs!=null?` · ⏱ ${fmtDur(s.secs)}`:""}${s.sent?" · 📨 отправлен":""}</span></div>
            <button class="btn ghost small" data-copyles="${s._i}" title="Скопировать отчёт урока">📋</button>
            ${s.sent ? `<button class="btn ghost small" data-unsentles="${s._i}" title="Отметить, что отчёт не был отправлен в ChatGPT">📮</button>` : ""}</div>
          <details><summary class="muted" style="cursor:pointer;font-size:13px">показать отчёт</summary><pre class="report">${esc(lessonReport(s))}</pre></details>`).join("")}
      </details></div>`;
  }).join("");
  box.querySelectorAll("[data-copyday]").forEach(b=>b.onclick=async()=>{
    const day = b.dataset.copyday, sess = sessionsByDay().get(day);
    if (await copyAndMark(reportFor([[day, sess]]), sess, b)) setTimeout(renderHistory, 1500);
  });
  box.querySelectorAll("[data-copyles]").forEach(b=>b.onclick=async()=>{
    const i = +b.dataset.copyles, s = {...progress.sessions[i], _i:i};
    if (await copyAndMark(lessonReport(s) + "\n\nОбнови мой прогресс и дай следующий урок.", [s], b)) setTimeout(renderHistory, 1500);
  });
  // B10: mark an already-copied report back as «не отправлено»
  box.querySelectorAll("[data-unsentday]").forEach(b=>b.onclick=()=>{
    markUnsent(sessionsByDay().get(b.dataset.unsentday) || []); renderHistory();
  });
  box.querySelectorAll("[data-unsentles]").forEach(b=>b.onclick=()=>{
    const i = +b.dataset.unsentles; markUnsent([{...progress.sessions[i], _i:i}]); renderHistory();
  });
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
  return {cur, day, sess: sessionsByDay().get(day) || [cur]};
}
function renderDoneReport(){
  const {cur, day, sess} = doneSessions();
  $("#dayCount").textContent = `${sess.length} ${lessonsWord(sess.length)}`;
  document.querySelectorAll("#repSwitch button").forEach(b=>b.className = "btn small" + (b.dataset.rep===repMode ? "" : " ghost"));
  $("#report").textContent = repMode==="day" ? reportFor([[day, sess]]) : lessonReport(cur) + "\n\nОбнови мой прогресс и дай следующий урок.";
  const sent = repMode==="day" ? sess.every(s=>s.sent) : !!cur.sent;
  $("#sentMark").textContent = sent ? (repMode==="day" ? "✅ день уже отправлен" : "✅ урок уже отправлен") : "";
  // B10: after a copy the report is marked sent — «📮 Отчёт не отправлен» lets the player undo that
  $("#unsentBtn").classList.toggle("hidden", !sent);
}
document.querySelectorAll("#repSwitch button").forEach(b=>b.onclick=()=>{ repMode = b.dataset.rep; renderDoneReport(); });
$("#copyBtn").onclick = async () => {
  const {cur, sess} = doneSessions();
  if (await copyAndMark($("#report").textContent, repMode==="day" ? sess : [cur], $("#copyBtn"))) setTimeout(renderDoneReport, 2300);
};
// B10: «📮 Отчёт не отправлен» on the finish screen — mark the shown (day / lesson) report as not sent
$("#unsentBtn").onclick = () => {
  const {cur, sess} = doneSessions();
  markUnsent(repMode==="day" ? sess : [cur]);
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
