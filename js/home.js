// LT Quest — home screen: tabs, lesson list, rating, profile, adding a lesson

// ---------- home ----------
let filt = {level:"all", q:"", sort:"new"}, activeTab = "lessons";
function show(id){ actScreen(id);   // ⏱ active time (js/activetime.js)
  if (id !== "home" && activeTab === "dict") dictLeave(); if (typeof closeMore === "function") closeMore();
  if (typeof statPop === "function") statPop(false);   // 🔥 / 🎯 pop-over (js/streak.js)   // 📖 the place in the dictionary is kept (js/dict.js)
  ["auth","home","play","done"].forEach(s=>$("#"+s).classList.toggle("hidden",s!==id)); document.body.dataset.screen = id; window.scrollTo(0,0) }
function setTab(t){
  if (activeTab === "dict" && t !== "dict") dictLeave();   // 📖 keep the place in the dictionary (js/dict.js)
  if (t !== "lessons") dict.back = false;                   // «← В словарь» only right after «в списке»
  $("#dictBackBtn").classList.toggle("hidden", !(t === "lessons" && dict.back));
  activeTab = t;
  if (typeof statPop === "function") statPop(false);
  document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("on", b.dataset.tab===t));
  document.querySelectorAll(".tab").forEach(el=>el.classList.toggle("hidden", el.id!=="tab-"+t));
  if (t==="rating") renderRating();
  if (t==="history") renderHistory();
  if (t==="profile") renderProfile();
  if (t==="lessons") renderLessons();
  if (t==="dict") renderDict();             // 📖 Словарь (js/dict.js)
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
  if (activeTab === "dict") dictLeave();     // a re-draw of home keeps the place in the dictionary
  show("home");
  $("#lastBtn").classList.toggle("hidden", !lastInput);
  $("#addHint").textContent = CLOUD ? "Новый урок — 🔒 личный: его видишь только ты. Опубликовать для всех можно галочкой выше или потом кнопкой 🌐 в списке уроков. Уровень — заявленный в JSON (A1–C2), иначе определится автоматически."
                                    : "Урок сохранится в этом браузере — его видишь только ты.";
  $("#publishRow").classList.toggle("hidden", !CLOUD);
  renderOwnCard(); renderAppendTo();
  askOnHome();                               // «💬 Запросы» line under import, the poll after the 3rd import (js/asks.js)
  const rc = $("#resumeCard");
  const started = [...AT.attempts].filter(a=>AT.packs[a.key]).sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt)));
  if (started.length){
    const shown = started.slice(0, 3);             // compact: 3 rows at most, the rest are ▶ in the lesson list
    rc.innerHTML = `<div class="task">⏸ Начатые уроки</div><div class="packlist">` + shown.map((a,k)=>{
      const p = AT.packs[a.key];
      return `<div class="pk"><span style="font-size:24px">${esc(lessonEmoji(p))}</span>
        <div><b>${titleHTML(p.pack)}</b><br><span class="muted" style="font-size:13px">${esc(attemptLine(a))} · ${esc(attemptDate(a))}${archivedWhy(a.key) ? ` · ${archText(a.key)} — можно доиграть` : ""}<span class="ld-inline" data-save="${a.aid}"></span></span></div>
        <button class="btn small"${k===0?' id="resumeBtn"':""} data-res="${a.aid}">▶</button>
        <button class="btn ghost small" data-delat="${a.aid}" title="Удалить попытку">✕</button></div>`;
    }).join("") + `</div>` + (started.length > 3 ? `<div class="muted rc-more">и ещё ${started.length-3} — ▶ в списке уроков</div>` : "");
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

// The lesson list = chapters and single lessons together (js/chapters.js groups them). Default view (all levels, no
// search, «по порядку») is compact: «✅ Пройдено ранее (N)» folded on top, the last finished one, the current chapter
// open, the rest of this CEFR band, higher bands folded, no level last. A filter / search / other sort → a plain list.
// Lesson rows keep the old markup (#packList .pk … [data-i]) — the tests click them.
const foldOpen = {earlier: false, advanced: false};
function renderLessons(){
  $("#levelChips").innerHTML = ["all","A1","A2","B1","B2"].map(l=>`<button data-l="${l}" class="${filt.level===l?"on":""}">${l==="all"?"Все уровни":l}</button>`).join("");
  $("#levelChips").querySelectorAll("button").forEach(b=>b.onclick=()=>{ filt.level=b.dataset.l; renderLessons(); });
  // admin: «все (админ)» also lists the 🔒 private lessons of other players (to hide / delete them)
  const sel = $("#lessonSort"), adm = sel.querySelector('option[value="all"]');
  if (CLOUD && ADMIN && !adm) sel.insertAdjacentHTML("beforeend", `<option value="all">все (админ)</option>`);
  if (!(CLOUD && ADMIN) && adm){ adm.remove(); if (filt.sort === "all") filt.sort = "new"; }
  sel.value = filt.sort;
  const myStat = l => (progress.packs||{})[l.id] || (progress.packs||{})[l.pack];
  const everything = allLessons(filt.sort === "all");
  let groups = bookGroups(lessonGroups(everything));      // a book = one unit, its chapters inside
  const q = filt.q.toLowerCase();
  const compact = filt.level === "all" && !q && filt.sort === "new";
  if (filt.level!=="all") groups = groups.filter(g=>unitParts(g).some(c=>c.level===filt.level));
  if (q) groups = groups.filter(g=>(g.isBook && g.title.toLowerCase().includes(q)) || g.lessons.some(l=>(l.pack+" "+(l.author||"")).toLowerCase().includes(q)));
  if (filt.sort==="mine") groups = groups.filter(g=>isMine(g.lessons[0]));
  if (filt.sort==="todo") groups = groups.filter(g=>!g.finished);
  if (filt.sort==="popular") groups.sort((a,b)=>b.lessons.reduce((n,l)=>n+(l.plays||0),0)-a.lessons.reduce((n,l)=>n+(l.plays||0),0));
  else if (!compact) groups = baseSort(groups);
  const chOpen = store.get(ckey("ltq_chopen"), {});
  const rows = [], chs = [];             // data-i → lesson, data-ch* → chapter group
  // 🔒 личный / 🌐 общий — shown on lessons I may manage (mine; the admin: all)
  const accBadge = ls => !CLOUD || !ls.some(canManage) ? ""
    : ls.some(l=>l.access==="private") ? ` <span class="lv lv-priv" title="Видишь только ты${ADMIN && !isMine(ls[0]) ? " (и админ)" : ""}">🔒 ${ls.length > 1 ? "личная" : "личный"}</span>`
    : ` <span class="lv lv-pub" title="Видят все игроки и гости">🌐 ${ls.length > 1 ? "общая" : "общий"}</span>`;
  // the label is shown only in the phone «⋯» menu; on a PC the key is the icon alone, as before
  const lbl = t => `<span class="pk-lbl">${t}</span>`;
  const accBtn = (attr, ls) => CLOUD && ls.some(canManage) ? (ls.some(l=>l.access==="private")
    ? `<button class="btn ghost small pk-tool" ${attr} data-act="publish" title="Опубликовать: увидят все игроки и гости">🌐${lbl("Опубликовать")}</button>`
    : `<button class="btn ghost small pk-tool" ${attr} data-act="hide" title="Скрыть: сделать личным">🔒${lbl("Сделать личным")}</button>`) : "";
  // the tools of a row / chapter (↺ 🌐/🔒 🗑): on a PC in the row; on a phone behind one «⋯» (decision 3). Nothing → no «⋯».
  const more = items => items ? `<span class="pk-more"><button class="btn ghost small pk-tool pk-dots" type="button" aria-haspopup="menu" aria-expanded="false" title="Ещё" aria-label="Ещё действия">⋯</button><span class="pk-menu" role="menu">${items.replace(/<button /g, '<button role="menuitem" ')}</span></span>` : "";
  const row = (g, l) => {
    const i = rows.push(l) - 1, st = myStat(l), att = attemptsFor(l), inCh = !!g.chapter, locked = lessonLocked(g, l);
    const mine = st ? `&nbsp;· <span style="color:var(--green)"><span class="nw">твой лучший ${st.best}%</span></span>` : "";
    const contBy = inCh && isContinuation(l) ? `&nbsp;· <span class="nw">продолжение: ${authorChip(l)}</span>${accBadge([l])}` : "";
    const info = inCh ? `<span class="nw">${lessonCount(l)} предл.</span>${contBy}${mine}${locked ? `&nbsp;· сначала пройди ${g.bookPrev && !g.bookPrev.finished ? `главу ${g.bookNo-1}` : `Урок ${l._k-1}`}` : ""}`
      : `${levelBadge(l.level)}${l.story?` <span class="lv lv-story">📖 история</span>`:""}${accBadge([l])} <span class="nw">${authorChip(l)} · ${lessonCount(l)} предл.</span>${l.plays?`&nbsp;· <span class="nw">сыграно ${l.plays}×</span>`:""}${mine}${locked ? `&nbsp;· <span class="nw">🔒 сначала пройди главу ${g.bookNo-1}</span>` : ""}`;
    const head = inCh ? `<span class="pk-k">${st ? "✓" : locked ? "🔒" : l._k}</span>` : `<span style="font-size:26px">${esc(lessonEmoji(l))}</span>`;
    const btns = locked ? ""                       // 🔒 is on the left, the reason in the grey line
      : att.length ? `<button class="btn small" data-i="${i}" title="Продолжить">▶ ${att[0].pos+1}/${att[0].queue.length}${att.length>1?` <span style="opacity:.7">+${att.length-1}</span>`:""}</button>`
      : `<button class="btn small${st?" ghost":""}" data-i="${i}">${st?"↻":"Играть"}</button>`;
    // inside a chapter only a continuation (js/append.js) has its own tools: its author's 🌐/🔒 🗑, the chapter owner's 🗑
    const cont = inCh && isContinuation(l), own = (!inCh || cont) && canManage(l);
    const tools = (!locked && att.length ? `<button class="btn ghost small" data-new="${i}" title="Начать заново (старая попытка сохранится)">↺${lbl("Начать заново")}</button>` : "")
      + (!inCh || cont ? accBtn(`data-acc="${i}"`, [l]) : "")
      + (own ? `<button class="btn ghost small pk-tool" data-del="${i}" title="Удалить урок">🗑${lbl("Удалить урок")}</button>`
        : canRemoveCont(l) ? `<button class="btn ghost small pk-tool" data-del="${i}" title="Удалить этот урок другого игрока из моей главы (он удалится совсем)">🗑${lbl("Удалить чужой урок из главы")}</button>` : "");
    return `<div class="pk${locked?" locked":""}${st?" fin":""}"${l.id ? ` data-lid="${esc(l.id)}"` : ""}>${head}
      <div><b>${!inCh && st ? "✓ " : ""}${esc(inCh ? `Урок ${l._k}` : l.pack)}</b><br><span class="muted" style="font-size:13px">${info}</span></div>
      ${btns}${more(tools)}</div>`;
  };
  // 📚 a book: its chapters inside (js/chapters.js bookGroups); the chapter to do now is open
  const book = (B, isCurrent) => {
    const n = B.chapters.length, open = B.key in chOpen ? chOpen[B.key] : (compact ? !!isCurrent : true);
    return `<div class="ch bk${open?" open":""}${B.finished?" fin":""}" data-ch="${esc(B.key)}">
      <div class="ch-head" role="button" tabindex="0"><span style="font-size:26px">📚</span>
        <div><b>${B.finished?"✓ ":""}${titleHTML(B.title)}</b><br><span class="muted" style="font-size:13px">${B.levels.map(levelBadge).join("")} <span class="lv lv-book">📚 книга</span> <span class="nw">${authorChip(B.lessons[0])} · ${B.done} / ${n} ${plural(n,"глава","главы","глав")}</span></span>
          <span class="ch-bar"><i style="width:${Math.round(100*B.done/n)}%"></i></span></div>
        <span class="ch-arrow">▸</span></div>
      <div class="ch-body">${B.chapters.map(g=>group(g, g===B.cur)).join("")}</div></div>`;
  };
  const group = (g, isCurrent) => {
    if (g.isBook) return book(g, isCurrent);
    if (!g.chapter) return row(g, g.lessons[0]);
    const n = g.lessons.length, l0 = g.lessons[0], story = g.lessons.some(l=>l.story);
    const inBook = !!g.bookKey, chLocked = !!(g.bookPrev && !g.bookPrev.finished);
    const open = g.key in chOpen ? chOpen[g.key] : (compact || inBook ? !!isCurrent : true);
    // the head's tools act on the chapter's OWN lessons only (never on the continuations of other players)
    const c = chs.push(g) - 1, own = g.lessons.filter(l => !isContinuation(l)).some(canManage);
    const who = inBook ? `<span class="nw">${g.done} / ${n} ${plural(n,"урок","урока","уроков")}</span>${chLocked ? `<span class="bk-lock">🔒 сначала пройди главу ${g.bookNo-1}</span>` : ""}`
      : `<span class="nw">${authorChip(g.lessons[0])} · ${g.done} / ${n} ${plural(n,"урок","урока","уроков")}</span>`;
    return `<div class="ch${open?" open":""}${g.finished?" fin":""}${chLocked?" locked":""}" data-ch="${esc(g.key)}">
      <div class="ch-head" role="button" tabindex="0"><span style="font-size:26px">${esc(lessonEmoji(l0))}</span>
        <div><b>${g.finished?"✓ ":""}${inBook ? `<span class="bk-no">Глава ${g.bookNo}.</span> ` : ""}${titleHTML(g.title)}</b><br><span class="muted" style="font-size:13px">${levelBadge(g.level)}${story && !inBook?` <span class="lv lv-story">📖 история</span>`:""}${accBadge(g.lessons.filter(l => !isContinuation(l)))} ${who}</span>
          <span class="ch-bar"><i style="width:${Math.round(100*g.done/n)}%"></i></span></div>
        ${own ? `<span class="ch-tools">${more(accBtn(`data-chacc="${c}"`, g.lessons) + `<button class="btn ghost small pk-tool" data-chdel="${c}" title="Удалить главу">🗑${lbl("Удалить главу")}</button>`)}</span>` : ""}
        <span class="ch-arrow">▸</span></div>
      <div class="ch-body"><div class="ch-read"><button class="btn ghost small" data-chread="${c}" title="Весь текст главы на одном экране: озвучка и перевод, без заданий">📖 Читать всю главу</button></div>${g.lessons.map(l=>row(g, l)).join("")}</div></div>`;
  };
  const fold = (id, title, list, extra = "") => list.length || extra ? `<div class="fold${foldOpen[id]?" open":""}" data-fold="${id}">
      <div class="fold-head" role="button" tabindex="0">${title} <span class="ch-arrow">▸</span></div>
      <div class="fold-body">${list.map(g=>group(g)).join("")}${extra}</div></div>` : "";
  // a finished lesson / chapter its author hid or deleted: a grey line, no buttons (js/lessons.js archivedLines)
  // tap → what happened to it (js/gone.js)
  const archLine = a => `<div class="pk arch" data-arch="${esc(a.items.map(x=>x.id).join(","))}" data-arch-title="${esc(a.title)}" role="button" tabindex="0" aria-label="${esc(a.title)}: что с уроком"><span style="font-size:26px">${a.why === "deleted" ? "🗑" : "🔒"}</span>
      <div><b>✓ ${esc(a.title)}</b><br><span class="muted" style="font-size:13px"><span class="nw">${archText(a.items[0].id) || ARCH_TEXT[a.why]} ·</span> ${a.n ? `пройдено ${a.items.length} из ${a.n} ${plural(a.n,"урока","уроков","уроков")}` : `<span class="nw">твой лучший ${a.best}%</span>`}&nbsp;· <span class="nw">заново не сыграть</span></span></div></div>`;
  let html;
  if (compact){
    const L = compactLayout(groups);
    const lv = L.advanced.map(g=>g.level).sort((a,b)=>levelRank(a)-levelRank(b));
    const span = lv.length ? (lv[0] === lv[lv.length-1] ? lv[0] : lv[0] + "–" + lv[lv.length-1]) : "";
    const arch = archivedLines();
    html = fold("earlier", `✅ Пройдено ранее (${L.earlier.length + arch.length})`, L.earlier, arch.map(archLine).join("")) +
      (L.last ? group(L.last) : "") + (L.current ? group(L.current, true) : "") + L.main.map(g=>group(g)).join("") +
      fold("advanced", `⬆ Продвинутые уровни ${span} (${L.advanced.length})`, L.advanced) + L.nolevel.map(g=>group(g)).join("");
  } else html = groups.map(g=>group(g)).join("");
  const box = $("#packList");
  box.innerHTML = html || (everything.length ? `<div class="muted">Ничего не нашлось. Добавь свой урок во вкладке «➕ Новый».</div>`
    : `<div class="empty-state" id="emptyState"><div class="big">📭</div><b>Пока нет уроков</b>
        <p class="muted">Вставь литовский текст или урок от ChatGPT — игра сделает из него упражнения.${CLOUD ? " Новые уроки личные: их видишь только ты, пока не опубликуешь." : ""}</p>
        <div class="row" style="justify-content:center"><button class="btn" id="emptyAdd">➕ Добавить урок</button>
        <button class="btn ghost" id="emptyPrompt">📋 Промпт для ChatGPT</button></div></div>`);
  if ($("#emptyAdd")){
    $("#emptyAdd").onclick = () => { setTab("add"); $("#packInput").focus(); };
    $("#emptyPrompt").onclick = () => openPrompt();
  }
  box.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>playLesson(rows[+b.dataset.i], false, statusBox(b.closest(".pk")), b));
  box.querySelectorAll("[data-new]").forEach(b=>b.onclick=()=>playLesson(rows[+b.dataset.new], true, statusBox(b.closest(".pk")), b));
  box.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{ closeMore(); deleteLesson(rows[+b.dataset.del]); });
  box.querySelectorAll("[data-acc]").forEach(b=>b.onclick=()=>{ closeMore(); const l = rows[+b.dataset.acc]; lessonsAccess([l], b.dataset.act, l.pack); });
  box.querySelectorAll(".pk-dots").forEach(b=>b.onclick=e=>{ e.stopPropagation(); toggleMore(b.parentElement); });
  box.querySelectorAll(".pk-menu").forEach(m=>m.onclick=e=>e.stopPropagation());   // its padding / gaps: not the chapter head
  // chapter buttons sit in its head: the click must not fold / unfold it
  const chList = g => g.lessons.filter(l => canManage(l) && !isContinuation(l));
  box.querySelectorAll("[data-chacc]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); closeMore(); const g = chs[+b.dataset.chacc]; lessonsAccess(chList(g), b.dataset.act, g.title); });
  box.querySelectorAll("[data-chread]").forEach(b=>b.onclick=()=>openChapterReader(chs[+b.dataset.chread], statusBox(b.parentElement)));
  box.querySelectorAll("[data-chdel]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); closeMore(); const g = chs[+b.dataset.chdel]; lessonsAccess(chList(g), "delete", g.title); });
  const key = (el, fn) => { el.onclick = fn; el.onkeydown = e => { if (e.target === el && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); fn(); } }; };
  box.querySelectorAll(".ch-head").forEach(h=>key(h, ()=>{
    const c = h.parentElement, open = c.classList.toggle("open"), m = store.get(ckey("ltq_chopen"), {});
    m[c.dataset.ch] = open; store.set(ckey("ltq_chopen"), m);
  }));
  box.querySelectorAll(".pk.arch").forEach(r=>key(r, ()=>openGone(r.dataset.arch.split(","), r.dataset.archTitle)));
  box.querySelectorAll(".fold-head").forEach(h=>key(h, ()=>{ const f = h.parentElement; foldOpen[f.dataset.fold] = f.classList.toggle("open"); }));
}
// ---------- «⋯» of a lesson row / chapter head (phone): a small menu under it (over it near the bottom / the tab pill);
// closes on a tap outside, Esc, an action (↺ keeps it open: its own spinner shows there while the lesson loads)
function closeMore(){
  document.querySelectorAll(".pk-more.open").forEach(m => { m.classList.remove("open", "up"); m.querySelector(".pk-dots").setAttribute("aria-expanded", "false"); });
  document.querySelectorAll(".more-open").forEach(r => r.classList.remove("more-open"));
}
function toggleMore(m){
  const was = m.classList.contains("open"); closeMore(); if (was) return;
  m.classList.add("open"); m.querySelector(".pk-dots").setAttribute("aria-expanded", "true");
  // its row / chapter rises above the tab pill and the island: by :has(.pk-more.open) in CSS, and by this class where :has is missing
  for (let a = m.parentElement; a; a = a.parentElement) if (a.matches(".ch, .pk, .fold")) a.classList.add("more-open");
  // the floor: the tab pill (phone) and the ‹ › island, when they are on screen
  const r = m.querySelector(".pk-menu").getBoundingClientRect(), t = $("#tabs").getBoundingClientRect(), isl = $("#navIsland");
  let floor = getComputedStyle($("#tabs")).position === "fixed" && t.height ? t.top : innerHeight;
  if (isl && isl.offsetParent && !isl.matches(".away, .kbd, .cover")){ const ir = isl.getBoundingClientRect(); if (ir.left < r.right) floor = Math.min(floor, ir.top); }
  if (r.bottom > floor - 8 && m.getBoundingClientRect().top - r.height - 8 > 0) m.classList.add("up");
}
// a tap outside an open menu only closes it (does not also press what is under the finger)
document.addEventListener("click", e => {
  const m = document.querySelector(".pk-more.open");
  if (!m || m.contains(e.target)) return;
  closeMore(); if (m.offsetParent){ e.stopPropagation(); e.preventDefault(); }
}, true);
// Tab out of the menu closes it (keyboard only: a press moves the focus on pointerdown, before the click above decides)
let morePress = false;
document.addEventListener("pointerdown", () => { morePress = true; }, true);
document.addEventListener("pointerup", () => setTimeout(() => { morePress = false; }), true);
document.addEventListener("keydown", () => { morePress = false; }, true);
document.addEventListener("focusout", e => {
  const m = e.target.closest && e.target.closest(".pk-more.open");
  if (m && !morePress && e.relatedTarget && !m.contains(e.relatedTarget)) closeMore();
});
document.addEventListener("keydown", e => {
  const m = e.key === "Escape" && document.querySelector(".pk-more.open");
  if (!m) return;
  if (!m.offsetParent){ closeMore(); return; }   // left behind on a hidden screen (↺ started a lesson): Esc is the lesson's
  closeMore(); m.querySelector(".pk-dots").focus(); e.stopPropagation(); e.preventDefault();
}, true);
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
  renderAsksCard();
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
      <div class="row"><button class="btn ghost small" id="introBtn">🎓 Как играть</button><button class="btn ghost small" id="saveSiteBtn">📲 Сохранить сайт</button><button class="btn ghost small hidden" id="pushBtn">🔔 Напоминания</button><button class="btn ghost small" id="logoutBtn">Выйти</button></div>`;
    $("#logoutBtn").onclick = logout;
  } else {
    $("#profileCard").innerHTML = `<div class="task">Гость</div><div class="muted">Прогресс хранится только в этом браузере.</div>${stats}
      <div class="row">${CLOUD_URL?`<button class="btn small" id="toAuthBtn">Войти или создать аккаунт</button>`:""}<button class="btn ghost small" id="introBtn">🎓 Как играть</button><button class="btn ghost small" id="saveSiteBtn">📲 Сохранить сайт</button><button class="btn ghost small hidden" id="pushBtn">🔔 Напоминания</button></div>`;
    const b = $("#toAuthBtn"); if (b) b.onclick = () => { store.set("ltq_guest", false); showAuth(); };
  }
  $("#introBtn").onclick = () => openIntro(0);
  saveProfileBtn();                 // js/savesite.js: «📲 Установить приложение» / «📲 Сохранить сайт», hidden when installed
  if (typeof pushProfileBtn === "function") pushProfileBtn();   // js/push.js: «🔔 Напоминания», hidden when not offered
}

// ---------- add lesson ----------
$("#lastBtn").onclick = () => { $("#packInput").value = lastInput; };
// JSON / plain text → chapter specs → lessons (a long one is cut into a chapter «… · Урок k/n», js/chapters.js)
$("#packInput").addEventListener("input", () => { if (typeof ownForce !== "undefined") ownForce = false; });
$("#loadBtn").onclick = async () => {
  const raw = $("#packInput").value;
  if (!raw.trim()) return;
  saveLastInput(raw);
  let chs;
  const isText = !looksLikeJson(raw), err = $("#loadErr");
  let ownFix = null;
  if (!isText){
    try { chs = parseImport(raw); } catch(e){ err.textContent = "⚠️ " + e.message; return; }
    ownFix = ownImport(raw, chs);           // «📝 Мой текст»: the check against the source, parts (js/owntext.js)
    if (!ownFix) return;
    chs = ownFix.chs;
  }
  err.textContent = isText ? "⏳ перевожу историю через Google…" : ""; $("#loadBtn").disabled = true;
  let added = [];
  try {
    if (isText){ const p = await packFromText(raw); err.textContent = ""; chs = [{title: p.pack, story: true, source: "text", sentences: p.sentences, total: p.total}]; }
    const pub = CLOUD && $("#publishNow").checked, target = $("#appendTo") ? $("#appendTo").value : "";
    if (target){          // «➕ В главу: …» (js/append.js)
      const res = await appendToChapter(target, chs, err);
      $("#packInput").value = ""; err.textContent = ""; $("#publishNow").checked = false; $("#appendTo").value = "";
      const L0 = res[0].lesson, k0 = chapterOf(L0);
      toast((res.oldServer ? `⚠️ Сервер игры ещё не обновлён: урок добавлен отдельной главой «${esc(k0 ? k0.title : "")}».`
          : `✅ Добавлено в главу «${esc(k0 ? k0.title : "")}»: ${res.length} ${plural(res.length, "урок", "урока", "уроков")}`
        + (isContinuation(L0) ? (CLOUD ? (L0.private ? " · 🔒 личный: видишь только ты" : " · 🌐 общий: видят все") : "") + "<br>Откроется после последнего урока главы." : ""))
        + (ownFix && ownFix.fixes.length ? ownFixesLine(ownFix.fixes) : "") + (ownFix && ownFix.note ? `<br>ℹ️ ${esc(ownFix.note)}` : ""));
      if (ownFix && ownFix.done) ownFix.done();
      renderHome(); setTab("lessons"); return;
    }
    const packs = chs.flatMap(chapterLessons).map(p => ({...p, private: !pub}));
    // longer than one chapter (CH_MAX_SENTS = 120 phrases) — the rest was cut: invite to the «книга» poll (js/asks.js)
    const cut = (isText && chs[0].total > CH_MAX_SENTS) || chs.some(c => c.sentences.length > CH_MAX_SENTS);
    try { added = await addLessons(packs, err); }
    catch(e){ added = e.added || []; if (!added.length) throw e;
      $("#packInput").value = ""; err.textContent = "";
      toast(`⚠️ Добавлено ${added.length} из ${packs.length} уроков: ${esc(e.message)}. Вставь тот же текст ещё раз позже — добавятся остальные.`
        + (/лимит/.test(e.message) ? askInvite("limit") : ""));
      return startLesson(added[0].lesson, err); }
    $("#packInput").value = ""; err.textContent = ""; $("#publishNow").checked = false;
    const r = added[0], n = added.length, ch = chs.length === 1 && n > 1 ? chapterOf(r.lesson) : null;
    const where = !CLOUD ? "" : pub ? " · 🌐 общий: видят все" : " · 🔒 личный: видишь только ты";
    toast((n > 1 ? (ch ? `✅ Глава «${esc(ch.title)}» добавлена: ${n} ${plural(n,"урок","урока","уроков")} · уровень ${levelBadge(packs[0].chLevel)}${where}`
                       : `✅ Добавлено ${n} ${plural(n,"урок","урока","уроков")} в ${chs.length} ${plural(chs.length,"главе","главах","главах")}${where}`)
      : r.duplicate ? `ℹ️ Такой урок уже есть: «${esc(r.lesson.pack)}» (автор ${esc(r.lesson.author||"?")}) — используем его.`
      : `✅ Урок «${esc(r.lesson.pack)}» добавлен · уровень ${levelBadge(r.lesson.level)}${where}`)
      + (cut ? `<br>✂️ Текст длиннее ${CH_MAX_SENTS} фраз — взяли первые ${CH_MAX_SENTS}.` + askInvite("long") : "")
      + (ownFix && ownFix.fixes.length ? ownFixesLine(ownFix.fixes) : "") + (ownFix && ownFix.note ? `<br>ℹ️ ${esc(ownFix.note)}` : ""));
    if (ownFix && ownFix.done) ownFix.done();          // the own text is in → forget its source (js/owntext.js)
    askCountImport();
    // a chapter starts from its first lesson that is not finished yet (a re-import of a half-played chapter)
    const first = added.find(x => !lessonFinished(x.lesson)) || r;
    if (chapterOf(first.lesson)){ lessonGroups(allLessons()); const m = lessons.find(l => l.id === first.lesson.id); if (m) first.lesson.level = m.level; }
    await startLesson(first.lesson, err);
  } catch(e){ err.textContent = "⚠️ " + e.message; if (/лимит/.test(e.message)) err.innerHTML += askInvite("limit"); }
  finally { $("#loadBtn").disabled = false; }
};
$("#fileInput").onchange = async e => {
  const f = e.target.files[0]; if(!f) return;
  $("#packInput").value = await f.text(); e.target.value = ""; $("#loadBtn").click();
};
$("#promptBtn").onclick = () => openPrompt();   // the sheet: js/prompt.js
