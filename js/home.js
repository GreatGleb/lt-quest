// LT Quest — home screen: tabs, lesson list, rating, profile, adding a lesson

// ---------- home ----------
let filt = {level:"all", q:"", sort:"new"}, activeTab = "lessons";
function show(id){ ["auth","home","play","done"].forEach(s=>$("#"+s).classList.toggle("hidden",s!==id)); document.body.dataset.screen = id; window.scrollTo(0,0) }
function setTab(t){
  activeTab = t;
  document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("on", b.dataset.tab===t));
  document.querySelectorAll(".tab").forEach(el=>el.classList.toggle("hidden", el.id!=="tab-"+t));
  if (t==="rating") renderRating();
  if (t==="history") renderHistory();
  if (t==="profile") renderProfile();
  if (t==="lessons") renderLessons();
}
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
$("#homeBtn").onclick = () => { if (!$("#auth").classList.contains("hidden")) return; renderHome(); };
// the logo (flag + "LT Quest") → home page, "Уроки" tab. A real link, so Ctrl/middle-click still opens a new tab.
$("#logoLink").onclick = e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  if (!$("#auth").classList.contains("hidden")) return;   // not logged in yet — stay on the login screen
  activeTab = "lessons"; renderHome();
};

function renderHome(){
  show("home");
  $("#lastBtn").classList.toggle("hidden", !lastInput);
  $("#addHint").textContent = CLOUD ? "Урок попадёт в общую базу: уровень определится автоматически, и им смогут пользоваться все игроки."
                                    : "Урок сохранится в этом браузере.";
  const rc = $("#resumeCard");
  const started = [...AT.attempts].filter(a=>AT.packs[a.key]).sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt)));
  if (started.length){
    const shown = started.slice(0, 5);
    rc.innerHTML = `<div class="task">⏸ Начатые уроки</div><div class="packlist">` + shown.map((a,k)=>{
      const p = AT.packs[a.key];
      return `<div class="pk"><span style="font-size:24px">${esc(lessonEmoji(p))}</span>
        <div><b>${esc(p.pack)}</b><br><span class="muted" style="font-size:13px">${esc(attemptLine(a))} · ${esc(attemptDate(a))}<span class="ld-inline" data-save="${a.aid}"></span></span></div>
        <button class="btn small"${k===0?' id="resumeBtn"':""} data-res="${a.aid}">▶</button>
        <button class="btn ghost small" data-delat="${a.aid}" title="Удалить попытку">✕</button></div>`;
    }).join("") + `</div>` + (started.length > 5 ? `<div class="muted" style="font-size:13px">и ещё ${started.length-5} — в списке уроков</div>` : "");
    rc.classList.remove("hidden");
    rc.querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>resumeAttempt(b.dataset.res));
    rc.querySelectorAll("[data-delat]").forEach(b=>b.onclick=()=>{ if (confirm("Удалить эту попытку?")){ dropAttempt(b.dataset.delat); renderHome(); } });
  } else rc.classList.add("hidden");
  renderUnsent();
  renderGoal();                              // 🔥 Серия + 🎯 Цель дня (js/streak.js)
  renderDue();
  $("#listenOffHome").innerHTML = listenOffHTML(); wireListenOff($("#listenOffHome"));
  setTab(activeTab);
}
// SRS (js/review.js): "🔁 Повторить сегодня (N)" — phrases due today; "⚠️ Прогнать проблемные (N)" — phrases with
// mistakes whose last answer was not clean; under them, how many were reviewed today (progress.reviews).
// A button is hidden when its number is 0.
function renderDue(){
  const n = reviewDue().length, p = problemCards().length, done = reviewedToday(), el = $("#dueNote");
  const num = k => k > 99 ? "99+" : k;
  el.innerHTML = (n || p ? `<div class="due-row">${n ? `<button class="due-btn" id="dueBtn">🔁 Повторить сегодня <b>(${num(n)})</b></button>` : ""}` +
      `${p ? `<button class="due-btn problems" id="problemsBtn">⚠️ Прогнать проблемные <b>(${num(p)})</b></button>` : ""}</div>` : "") +
    (done ? `<div class="due-done">✅ повторено сегодня: ${done} ${phrasesWord(done)}</div>` : "");
  el.classList.toggle("hidden", !n && !p && !done);
  if (n) $("#dueBtn").onclick = () => startReview();
  if (p) $("#problemsBtn").onclick = () => startReview(false, "problems");
}

function renderLessons(){
  $("#levelChips").innerHTML = ["all","A1","A2","B1","B2"].map(l=>`<button data-l="${l}" class="${filt.level===l?"on":""}">${l==="all"?"Все уровни":l}</button>`).join("");
  $("#levelChips").querySelectorAll("button").forEach(b=>b.onclick=()=>{ filt.level=b.dataset.l; renderLessons(); });
  const myStat = l => (progress.packs||{})[l.id] || (progress.packs||{})[l.pack];
  let list = [...lessons];
  if (!list.some(x=>x.id==="starter" || sentKey(x)===sentKey(STARTER))) list.push({...STARTER, ...assessLevel(STARTER.sentences)});
  if (filt.level!=="all") list = list.filter(l=>l.level===filt.level);
  const q = filt.q.toLowerCase();
  if (q) list = list.filter(l=>(l.pack+" "+(l.author||"")).toLowerCase().includes(q));
  if (filt.sort==="popular") list.sort((a,b)=>(b.plays||0)-(a.plays||0));
  if (filt.sort==="mine") list = list.filter(isMine);
  if (filt.sort==="todo") list = list.filter(l=>!myStat(l));
  $("#packList").innerHTML = list.length ? list.map((l,i)=>{
    const st = myStat(l);
    const att = attemptsFor(l);
    const mine = st ? ` · <span style="color:var(--green)">твой лучший ${st.best}%</span>` : "";
    return `<div class="pk"><span style="font-size:26px">${esc(lessonEmoji(l))}</span>
      <div><b>${esc(l.pack)}</b><br><span class="muted" style="font-size:13px">${levelBadge(l.level)}${l.story?` <span class="lv lv-story">📖 история</span>`:""} ${esc(l.author||"")} · ${lessonCount(l)} предл.${l.plays?` · сыграно ${l.plays}×`:""}${mine}</span></div>
      ${att.length ? `<button class="btn small" data-i="${i}" title="Продолжить">▶ ${att[0].pos+1}/${att[0].queue.length}${att.length>1?` <span style="opacity:.7">+${att.length-1}</span>`:""}</button>
        <button class="btn ghost small" data-new="${i}" title="Начать заново (старая попытка сохранится)">↺</button>`
        : `<button class="btn small" data-i="${i}">Играть</button>`}
      ${isMine(l)?`<button class="btn ghost small" data-del="${i}" title="Удалить урок из базы">🗑</button>`:""}</div>`;
  }).join("") : `<div class="muted">Ничего не нашлось. Добавь свой урок во вкладке «➕ Новый».</div>`;
  $("#packList").querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>playLesson(list[+b.dataset.i], false, statusBox(b.closest(".pk"))));
  $("#packList").querySelectorAll("[data-new]").forEach(b=>b.onclick=()=>playLesson(list[+b.dataset.new], true, statusBox(b.closest(".pk"))));
  $("#packList").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>deleteLesson(list[+b.dataset.del]));
}
$("#lessonSearch").oninput = e => { filt.q = e.target.value; renderLessons(); };
$("#lessonSort").onchange = e => { filt.sort = e.target.value; renderLessons(); };

async function renderRating(){
  const box = $("#lbBox");
  if (!CLOUD_URL){ box.textContent = "Рейтинг появится, когда игра подключена к общей таблице."; return; }
  box.textContent = "";
  try {
    const {players} = await withLoader(box, "загружаю рейтинг…", () => call("leaderboard"));
    if (!players.length){ box.textContent = "Пока никого — будь первым!"; return; }
    const me = AUTH ? AUTH.nick : "";
    box.innerHTML = `<table class="lb"><tr><th>#</th><th>Игрок</th><th class="num">XP</th><th class="num">Игр</th><th class="num">Точность</th><th class="num">Освоено</th></tr>
      ${players.map((p,i)=>`<tr class="${p.nick===me?"me":""}"><td>${i<3?["🥇","🥈","🥉"][i]:i+1}</td><td>${esc(p.nick)}</td><td class="num">${p.xp}</td><td class="num">${p.games}</td><td class="num">${p.acc==null?"—":p.acc+"%"}</td><td class="num">${p.mastered}</td></tr>`).join("")}</table>`;
  } catch(e){ box.textContent = "⚠️ " + e.message; }
}

function renderProfile(){
  $("#adminCard").classList.toggle("hidden", !(CLOUD && ADMIN));
  const s = progress.sessions||[];
  const acc = s.length ? Math.round(s.reduce((a,x)=>a+(x.pct||0),0)/s.length) : null;
  const mastered = Object.values(progress.sentences||{}).filter(x=>x.lastResult==="ок").length;
  const stats = `<div class="row" style="gap:18px;margin:10px 0">
      <div><div class="muted" style="font-size:13px">XP</div><b style="font-size:22px">${xp}</b></div>
      <div><div class="muted" style="font-size:13px">Игр</div><b style="font-size:22px">${s.length}</b></div>
      <div><div class="muted" style="font-size:13px">Точность</div><b style="font-size:22px">${acc==null?"—":acc+"%"}</b></div>
      <div><div class="muted" style="font-size:13px">Освоено фраз</div><b style="font-size:22px">${mastered}</b></div></div>`;
  if (AUTH){
    $("#profileCard").innerHTML = `<div class="task">Аккаунт</div><b style="font-size:20px">👤 ${esc(AUTH.nick)}</b>${stats}
      <button class="btn ghost small" id="logoutBtn">Выйти</button>`;
    $("#logoutBtn").onclick = logout;
  } else {
    $("#profileCard").innerHTML = `<div class="task">Гость</div><div class="muted">Прогресс хранится только в этом браузере.</div>${stats}
      ${CLOUD_URL?`<button class="btn small" id="toAuthBtn">Войти или создать аккаунт</button>`:""}`;
    const b = $("#toAuthBtn"); if (b) b.onclick = () => { store.set("ltq_guest", false); showAuth(); };
  }
}

// ---------- add lesson ----------
$("#lastBtn").onclick = () => { $("#packInput").value = lastInput; };
$("#loadBtn").onclick = async () => {
  const raw = $("#packInput").value;
  if (!raw.trim()) return;
  saveLastInput(raw);
  let p;
  const isText = !looksLikeJson(raw);
  if (!isText){ try { p = parsePack(raw); } catch(e){ $("#loadErr").textContent = "⚠️ " + e.message; return; } }
  $("#loadErr").textContent = isText ? "⏳ перевожу историю через Google…" : ""; $("#loadBtn").disabled = true;
  try {
    if (isText){ p = await packFromText(raw); $("#loadErr").textContent = ""; }
    const r = await withLoader($("#loadErr"), "добавляю урок…", () => addLesson(p));
    $("#packInput").value = ""; $("#loadErr").textContent = "";
    banner(r.duplicate
      ? `ℹ️ Такой урок уже есть: «${esc(r.lesson.pack)}» (автор ${esc(r.lesson.author||"?")}) — используем его.`
      : `✅ Урок «${esc(r.lesson.pack)}» добавлен${CLOUD?" в общую базу":""} · уровень ${levelBadge(r.lesson.level)}`);
    await startLesson(r.lesson, $("#loadErr"));
  } catch(e){ $("#loadErr").textContent = "⚠️ " + e.message; }
  finally { $("#loadBtn").disabled = false; }
};
$("#fileInput").onchange = async e => {
  const f = e.target.files[0]; if(!f) return;
  $("#packInput").value = await f.text(); e.target.value = ""; $("#loadBtn").click();
};
$("#promptBtn").onclick = async () => {
  try {
    const r = await fetch("PLAYER_PROMPT.md"); if (!r.ok) throw 0;
    const t = await r.text();
    const box = $("#promptBox"); box.value = t; box.classList.remove("hidden");
    try { await navigator.clipboard.writeText(t); $("#promptBtn").textContent = "✅ Скопировано — вставь в ChatGPT"; }
    catch(e){ box.select(); $("#promptBtn").textContent = "Выделено — нажми Ctrl+C"; }
  } catch(e){ $("#promptBtn").textContent = "⚠️ не получилось загрузить промпт"; }
};
