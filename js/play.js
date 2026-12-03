// LT Quest — game flow: queue, steps, navigation, grading, XP

// ---------- game ----------
// warm: warm-up phrases from pickWarmup() (review.js) — put before the lesson as steps with warm:true
function startGame(pack, onlyIdx, warm){
  const sents = pack.sentences.map((s,i)=>({...s, i})).filter(s=>!onlyIdx||onlyIdx.includes(s.i));
  const queue = [];
  // 🎧 listening replaces "type" for every second sentence of 2+ words (the lesson keeps its length; build stays the
  // active answer for SRS). Not when the sound is off or listening is paused.
  let multi = 0;
  const listenNext = s => tokens(s.lt).length > 1 && multi++ % 2 === 1 && listenOn();
  if (pack.story && !onlyIdx){
    // story: read the whole thing first, then practise every sentence
    queue.push({type:"read"});
    const ex = [];
    sents.forEach(s=>{
      if (matchable(s, pack.sentences)) ex.push({type:"match", s});   // 🔗 pairs: only with ≥ 3 translated words
      if (tokens(s.lt).length>1) ex.push({type:"build", s});
      ex.push({type: listenNext(s) ? "listen" : "type", s});   // 🎧 instead of ⌨️ for every 2nd sentence of 2+ words
    });
    queue.push(...shuffle(ex));
  } else
  // learn cards in chunks of 4, each chunk followed by its exercises
  for (let c=0; c<sents.length; c+=4){
    const chunk = sents.slice(c,c+4);
    chunk.forEach(s=>queue.push({type:"learn", s}));
    const ex = [];
    chunk.forEach(s=>{
      if (matchable(s, pack.sentences)) ex.push({type:"match", s});   // 🔗 pairs: only with ≥ 3 translated words
      if (tokens(s.lt).length>1) ex.push({type:"build", s});
      ex.push({type: listenNext(s) ? "listen" : "type", s});   // 🎧 instead of ⌨️ for every 2nd sentence of 2+ words
    });
    queue.push(...shuffle(ex));
  }
  const own = new Set(pack.sentences.map(s=>s.lt));
  const W = onlyIdx ? [] : (warm || []).filter(s=>!own.has(s.lt));
  queue.unshift(...W.map(s=>({type: s.ex || (tokens(s.lt).length>1 ? "build" : "type"), s, warm:true})));
  G = { aid:"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,5), pack, queue, pos:0, total:queue.length, stats:{}, combo:0, correct:0, answered:0, startedAt:Date.now(), elapsedMs:0, segStart:Date.now(), xpStart:xp, xpPending:0, onlyMistakes:!!onlyIdx,
        warm:W, warmStats:{}, warmResults:{} };
  sents.forEach(s=>G.stats[s.i]={s, ok:0, bad:0, errors:[]});
  W.forEach(s=>G.warmStats[s.i]={s, ok:0, bad:0, errors:[]});   // warm-up: its own stats, never in the lesson's
  show("play"); next();
}

const EXERCISE = {match:1, build:1, type:1, listen:1, translate:1};
// XP for a lesson is given only for its FIRST full completion: answers collect it in G.xpPending, finish() adds it
// if the lesson was never finished before. A dropped attempt gives nothing; a replay / mistakes run / 2nd attempt — 0.
const lessonFinished = p => { const ps = progress.packs || {}; return !!((p.id && ps[p.id]) || ps[p.pack]); };
const noXP = () => !!G && !G.review && lessonFinished(G.pack);
const STEP_ICON = {read:"📖", learn:"🆕", match:"🔗", build:"🧩", type:"⌨️", listen:"🎧", translate:"✍️"};
const STEP_NAME = {read:"Чтение истории", learn:"Новая фраза", match:"Пары", build:"Собери", type:"Впиши слово", listen:"На слух", translate:"Перевод"};
function next(){
  if (G.pos >= G.queue.length) return tryFinish();
  G.answers = G.answers || {}; G.seen = G.seen || {};
  const step = G.queue[G.pos];
  if (!G.seen[G.pos]) wordsSeen(step);       // 📖 «Прочитано»: first view of a learn card / story (js/vocab.js)
  G.seen[G.pos] = true;
  saveSession();
  renderPlaybar();
  window.scrollTo(0,0);
  if (step.type === "listen" && !listenOn() && !G.answers[G.pos]) listenFallback(step);   // 🔇 / paused → build / type
  if (G.review) reviewBeforeStep(step);     // review mode: distractor tiles for this phrase
  renderStep(step, () => ({read:renderRead, learn:renderLearn, match:renderMatch, build:renderBuild, type:renderType, listen:renderListen, translate:renderTranslate})[step.type](step.s));
  if (EXERCISE[step.type] && listenOffHTML()){ $("#stage").insertAdjacentHTML("afterbegin", listenOffHTML()); wireListenOff($("#stage")); }
  warmChip(step);                            // warm-up: "🔁 Разминка · фраза k из n" / "📘 Урок"
  if (G.pos === warmCount() && noXP()) $("#stage").insertAdjacentHTML("afterbegin", `<div class="revisit" id="noXpNote">🔁 Повторное прохождение — без XP</div>`);
  const prev = G.answers[G.pos];
  if (prev && EXERCISE[step.type]){
    $("#stage").insertAdjacentHTML("afterbegin", `<div class="revisit">↩ Ты уже отвечал здесь: ${prev.res==="ok"?"✅ верно":prev.res==="meh"?"🟡 почти":"❌ ошибка"}. Можно ответить ещё раз — засчитается новый ответ (без XP).</div>`);
  }
}
function advance(){ goTo(G.pos + 1); }
function goTo(i){
  // the phrase that is playing is NOT cut off: it plays to the end, or until the next card starts its own sound
  // (say() stops the previous audio itself). A story read-through stops after the current phrase.
  stopStory(); closeSteps();
  G.pendingAdvance = false;
  G.pos = Math.max(0, Math.min(i, G.queue.length));
  next();
}
function stepStatus(i){
  const a = G.answers && G.answers[i];
  if (a) return a.res;                       // ok | meh | bad
  return G.seen && G.seen[i] && !EXERCISE[G.queue[i].type] ? "seen" : "";
}
function renderPlaybar(){
  const n = G.queue.length;
  const cur = G.queue[G.pos] || {};
  $("#pbTitle").textContent = cur.warm ? `🔁 Разминка · ${G.pos+1}/${warmCount()}` : G.pack.pack + (noXP() ? " · без XP" : "");
  $("#stepsBtn").textContent = `${Math.min(G.pos+1, n)}/${n} ▾`;
  $("#prevStepBtn").disabled = G.pos <= 0;
  $("#segs").innerHTML = G.queue.map((s,i)=>`<div class="seg ${stepStatus(i)}${i===G.pos?" cur":""}${s.warm?" warm":""}${s.warm&&!(G.queue[i+1]||{}).warm?" warm-end":""}" data-i="${i}" title="${i+1}. ${s.warm?"Разминка · ":""}${STEP_NAME[s.type]}"></div>`).join("");
}
$("#segs").onclick = e => {
  const r = $("#segs").getBoundingClientRect();
  goTo(Math.floor((e.clientX - r.left) / r.width * G.queue.length));
};
$("#prevStepBtn").onclick = () => goTo(G.pos - 1);
$("#nextStepBtn").onclick = () => goTo(G.pos + 1);
$("#exitBtn").onclick = exitGame;
function exitGame(){
  if (G.review) return exitReview();          // review mode: no attempt to keep
  // warm-up SRS answers + day goal / streak → saved now (sessions don't change, «Прогресс» is not rebuilt)
  if (G.warmUnsaved || Object.keys(G.answers || {}).length){ G.warmUnsaved = false; reviewSave(); }
  stopStory(); stopSound(); closeSteps(); saveSession();
  if (!AT.attempts.some(a=>a.aid === G.aid)){
    const b = $("#banner"), note = "ℹ️ Ты не ответил ни на одно задание — эта попытка не сохранена.";
    banner(b.classList.contains("hidden") || !b.innerHTML ? note : b.innerHTML + "<br>" + note);
  }
  renderHome();
}
function openSteps(){
  $("#stepsList").innerHTML = G.queue.map((s,i)=>{
    const st = stepStatus(i);
    const mark = {ok:"✅", meh:"🟡", bad:"❌", seen:"👁"}[st] || "";
    // exercises show the Russian side only — the Lithuanian text would give the answer away
    const label = s.type==="read" ? STEP_NAME.read : s.type==="learn" ? `${STEP_NAME.learn}: ${s.s.lt}` : `${STEP_NAME[s.type]}: ${s.s.ru}`;
    return `<button class="step-item${i===G.pos?" cur":""}" data-i="${i}"><span class="si-n">${i+1}</span><span>${STEP_ICON[s.type]}</span><span class="si-t">${s.warm?"🔁 ":""}${esc(label)}${s.retry?" 🔁":""}</span><span>${mark}</span></button>`;
  }).join("");
  $("#stepsList").querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>goTo(+b.dataset.i));
  $("#stepsSheet").classList.remove("hidden");
  const cur = $("#stepsList .cur"); if (cur) cur.scrollIntoView({block:"center"});
}
function closeSteps(){ $("#stepsSheet").classList.add("hidden"); }
$("#stepsBtn").onclick = openSteps;
$("#attemptsClose").onclick = closeAttempts;
$("#attemptsSheet").onclick = e => { if (e.target.id === "attemptsSheet") closeAttempts(); };
$("#sheetClose").onclick = closeSteps;
$("#stepsSheet").onclick = e => { if (e.target.id === "stepsSheet") closeSteps(); };
$("#restartBtn").onclick = () => goTo(0);
$("#finishNowBtn").onclick = () => { closeSteps(); tryFinish(); };
function tryFinish(){
  if (G.review) return finishReview();        // review mode: its own end screen, never finish()
  const skipped = G.queue.map((s,i)=>i).filter(i=>EXERCISE[G.queue[i].type] && !G.answers[i]);
  if (skipped.length && !confirm(`Пропущено заданий: ${skipped.length}. Закончить урок всё равно?\n(Отмена — перейти к первому пропущенному)`)){
    G.pos = skipped[0]; return next();
  }
  stopStory(); closeSteps();
  G.pos = G.queue.length;
  finish();
}
document.addEventListener("keydown", e => {
  if ($("#play").classList.contains("hidden")) return;
  if (e.key === "Enter" && e.repeat){ e.preventDefault(); return; }   // held Enter must not skip steps
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === "ArrowLeft" && G.pos > 0) goTo(G.pos - 1);
  else if (e.key === "ArrowRight") goTo(G.pos + 1);
  else if (e.key === "Escape") { if (!$("#stepsSheet").classList.contains("hidden")) closeSteps(); else exitGame(); }
});

function grade(s, res, kind, got, hints=0){
  const W = !!G.queue[G.pos].warm;            // warm-up step: own stats, not in the lesson's accuracy / report
  const st = W ? G.warmStats[s.i] : G.stats[s.i];
  G.answers = G.answers || {};
  const prev = G.answers[G.pos];
  if (prev){                                   // answering this step again → undo the old answer
    if (!W){ G.answered--; if (prev.okd) G.correct--; }
    if (prev.okd) st.ok--; else st.bad--;
    if (prev.err){ const j = st.errors.indexOf(prev.err); if (j >= 0) st.errors.splice(j, 1); }
  }
  // a re-answer of an earlier step gives no XP and leaves the combo alone (no inflation, no restore, no reset)
  let err = null, okd = true, gain = 0, combo = G.combo;
  if (hints){ res = "meh"; combo = 0; gain = 4; err = `${kind}: ответил «${got}» с подсказкой`; }
  else if (res==="ok"){ combo++; gain = 10 + Math.min(combo,5)*2; }
  else if (res==="meh"){ combo = 0; gain = 5; err = `${kind}: «${got}» — забыл диакритику`; }
  else {
    okd = false; combo = 0; err = `${kind}: «${got}»`;
    // retry this sentence later in the round (once per step)
    const cur = G.queue[G.pos];
    if (!cur.retry && !cur.retryAdded && !cur.warm){ cur.retryAdded = true; G.queue.push({type:cur.type, s:cur.s, retry:true}); }
  }
  if (G.review){ gain = G.queue[G.pos].retry ? 0 : REVIEW_XP[hints ? "hint" : res]; combo = 0; }   // review: own XP, no combo
  if (W){ gain = REVIEW_XP[hints ? "hint" : res]; combo = G.combo; }   // warm-up: review XP, combo untouched
  if (!W){ G.answered++; if (okd) G.correct++; }
  if (okd) st.ok++; else st.bad++;
  if (err) st.errors.push(err);
  if (!prev){                                   // XP and combo only for the first answer of a step
    G.combo = combo;
    // XP waits for the end: lesson → finish(), review / problems round → finishReview(), warm-up → warmPay()
    if (gain){ if (W) G.warmXp = (G.warmXp||0) + gain; else G.xpPending = (G.xpPending||0) + gain; }
    goalTick();                                 // 🎯 day goal: one more exercise done today (js/streak.js)
    wordsRead(s.lt);                            // 📖 «Прочитано»: words of this phrase (js/vocab.js)
    if (res==="ok" && !hints && combo>=3) comboFlash(combo);
  }
  G.answers[G.pos] = {res, okd, err};
  if (G.review) reviewAnswered(s, res, hints, prev);   // review mode: the answer goes to SRS
  if (W) warmAnswered(s, res, hints, prev);             // warm-up: the same, inside the lesson
  renderPlaybar();
  G.pendingAdvance = true; saveSession();  // answer counted → on resume go to the next step
  const msg = {ok:["Teisingai! ✅","Puiku! 🎉","Šaunu! 💪","Labai gerai! ⭐"][Math.random()*4|0], meh: hints ? "Есть, с подсказкой 👍" : "Почти! Проверь буквы с хвостиками 😉", bad:"Ne visai… 😅"}[res];
  $("#fb").innerHTML = `<div class="feedback ${res}">${msg}<div class="sol"><b>${esc(s.lt)}</b> — ${esc(s.ru)}</div>${s.note&&res!=="ok"?`<div class="sol">💡 ${esc(s.note)}</div>`:""}</div>
    <div class="row" style="margin-top:12px">
      <button class="btn ghost sndbtn" id="sayBtn">🔊 Ещё раз</button>
      <button class="btn ghost sndbtn" id="slowBtn">🐢 Медленно</button>
      <button class="btn" id="contBtn">Дальше →</button></div>`;
  // sound buttons appear only after the answer — before it, hearing the phrase would give the answer away
  $("#sayBtn").onclick = () => say(s.lt);
  $("#slowBtn").onclick = () => say(s.lt, true);
  applySoundUI();
  // the result stays on screen until "Дальше" / a second Enter; a keyboard press arriving together with
  // the check itself (detail 0 = keyboard) is ignored, mouse/touch clicks always work
  const shownAt = Date.now();
  $("#contBtn").onclick = e => { if (e.detail === 0 && Date.now() - shownAt < 400) return; advance(); };
  $("#contBtn").focus();
}

function addXP(n){ xp+=n; $("#xp").textContent=xp; if (!CLOUD){ progress.xp=xp; store.set("ltq_progress", progress); } } // cloud: XP goes with the step save
function comboFlash(n){ const c=$("#combo"); c.textContent=`🔥 Комбо ×${n}`; c.classList.add("show"); setTimeout(()=>c.classList.remove("show"),900); }
function confetti(){ const e=["🎉","⭐","🇱🇹","✨","🥳","☕"]; for(let i=0;i<40;i++){ const d=document.createElement("div"); d.className="confetti"; d.textContent=e[i%e.length]; d.style.left=Math.random()*100+"vw"; d.style.animationDelay=Math.random()*.6+"s"; document.body.appendChild(d); setTimeout(()=>d.remove(),2400);} }
