// LT Quest — home screen: tabs, lesson list, rating, profile, adding a lesson

// ---------- home ----------
let filt = {level:"all", q:"", sort:"new"}, activeTab = "lessons";
function show(id){ actScreen(id);   // ⏱ active time (js/activetime.js)
  if (id !== "home" && activeTab === "dict") dictLeave(); if (typeof closeMore === "function") closeMore();
  if (typeof statPop === "function") statPop(false);   // 🔥 / 🎯 pop-over (js/streak.js)   // 📖 the place in the dictionary is kept (js/dict.js)
  ["auth","home","play","done"].forEach(s=>$("#"+s).classList.toggle("hidden",s!==id)); document.body.dataset.screen = id; if (id !== "play" && typeof vidLeave === "function") vidLeave(); window.scrollTo(0,0);
  if (id === "home" && typeof fitTabs === "function") fitTabs(); }   // js/langpick.js: a long language shrinks the tab labels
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
  $("#addHint").textContent = CLOUD ? t("core.home.novyyUrokLichnyyEgo")
                                    : t("core.home.urokSohranitsyaEtomBrauzere");
  $("#publishRow").classList.toggle("hidden", !CLOUD);
  renderOwnCard(); renderAppendTo();
  askOnHome();                               // «💬 Запросы» line under import, the poll after the 3rd import (js/asks.js)
  const rc = $("#resumeCard");
  const started = [...AT.attempts].filter(a=>AT.packs[a.key]).sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt)));
  if (started.length){
    const shown = started.slice(0, 3);             // compact: 3 rows at most, the rest are ▶ in the lesson list
    rc.innerHTML = t("core.home.nachatyeUroki", {join: shown.map((a,k)=>{
      const p = AT.packs[a.key];
      return t("core.home.text", {lessonEmoji: esc(lessonEmoji(p)), pack: ytIcon(p) + titleHTML(p.pack), attemptLine: esc(attemptLine(a)), attemptDate: esc(attemptDate(a)), archivedWhy: archivedWhy(a.key) ? t("core.home.mozhnoDoigrat", {archText: archText(a.key)}) : "", aid: a.aid, k: k===0?' id="resumeBtn"':""});
    }).join(""), length: started.length > 3 ? t("core.home.escheSpiskeUrokov", {length: started.length-3}) : ""});
    rc.classList.remove("hidden");
    rc.querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>resumeAttempt(b.dataset.res));
    rc.querySelectorAll("[data-delat]").forEach(b=>b.onclick=()=>{ if (confirm(t("core.home.udalitEtuPopytku"))){ dropAttempt(b.dataset.delat); renderHome(); } });
  } else rc.classList.add("hidden");
  renderUnsent();
  renderGoal();                              // 🔥 Серия + 🎯 Цель дня (js/streak.js)
  renderDue();
  $("#listenOffHome").innerHTML = listenOffHTML(); wireListenOff($("#listenOffHome"));
  setTab(activeTab);
}
// the interface language changed: home is drawn again in place (the tab, the scroll, the open sheets stay)
onUiLang(() => { if (document.body.dataset.screen !== "home") return; const y = scrollY; renderHome(); scrollTo(0, y); });
// SRS (js/review.js): "🔁 Повторить сегодня (N)" — phrases due today; "⚠️ Прогнать проблемные (N)" — phrases with
// mistakes whose last answer was not clean; under them, how many were reviewed today (progress.reviews).
// A button is hidden when its number is 0.
function renderDue(){
  const n = reviewDue().length, p = problemCards().length, done = reviewedToday(), el = $("#dueNote");
  const num = k => k > 99 ? "99+" : k;
  el.innerHTML = (n || p ? `<div class="due-row">${n ? t("core.home.povtoritSegodnya", {n: num(n)}) : ""}` +
      `${p ? t("core.home.prognatProblemnye", {p: num(p)}) : ""}</div>` : "") +
    (done ? t("core.home.povtorenoSegodnya", {done, phrasesWord: phrasesWord(done)}) : "");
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
  $("#levelChips").innerHTML = ["all","A1","A2","B1","B2"].map(l=>`<button data-l="${l}" class="${filt.level===l?"on":""}">${l==="all"?t("core.home.vseUrovni"):l}</button>`).join("");
  $("#levelChips").querySelectorAll("button[data-l]").forEach(b=>b.onclick=()=>{ filt.level=b.dataset.l; renderLessons(); });
  // Я6: lessons with a translation in another language than the interface's exist → «🌐 Все языки перевода» (otherwise no such key)
  if (hasOtherNt() || ntShowAll()){
    $("#levelChips").insertAdjacentHTML("beforeend", `<button data-ntall="1" class="${ntShowAll() ? "on" : ""}" aria-pressed="${ntShowAll()}">${t("core.home.vseYazykiPerevoda")}</button>`);
    $("#levelChips").querySelector("[data-ntall]").onclick = () => { store.set("ltq_ntall", !ntShowAll()); renderLessons(); };
  }
  // admin: «все (админ)» also lists the 🔒 private lessons of other players (to hide / delete them)
  const sel = $("#lessonSort"), adm = sel.querySelector('option[value="all"]');
  if (CLOUD && ADMIN && !adm) sel.insertAdjacentHTML("beforeend", t("core.home.vseAdmin"));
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
    : ls.some(l=>l.access==="private") ? t("core.home.text2", {ADMIN: ADMIN && !isMine(ls[0]) ? t("core.home.admin") : "", length: ls.length > 1 ? t("core.home.lichnaya") : t("core.home.lichnyy")})
    : t("core.home.text3", {length: ls.length > 1 ? t("core.home.obschaya") : t("core.home.obschiy")});
  // the label is shown only in the phone «⋯» menu; on a PC the key is the icon alone, as before
  const lbl = t => `<span class="pk-lbl">${t}</span>`;
  const accBtn = (attr, ls) => CLOUD && ls.some(canManage) ? (ls.some(l=>l.access==="private")
    ? t("core.home.text4", {attr, lbl: lbl(t("core.home.opublikovat"))})
    : t("core.home.text5", {attr, lbl: lbl(t("core.home.sdelatLichnym"))})) : "";
  // the tools of a row / chapter (↺ 🌐/🔒 🗑): on a PC in the row; on a phone behind one «⋯» (decision 3). Nothing → no «⋯».
  const more = items => items ? t("core.home.text6", {replace: items.replace(/<button /g, '<button role="menuitem" ')}) : "";
  const row = (g, l) => {
    const i = rows.push(l) - 1, st = myStat(l), att = attemptsFor(l), inCh = !!g.chapter, locked = lessonLocked(g, l);
    const mine = st ? t("core.home.nbspTvoyLuchshiy", {best: st.best}) : "";
    const contBy = inCh && isContinuation(l) ? t("core.home.nbspProdolzhenie", {authorChip: authorChip(l), accBadge: accBadge([l])}) : "";
    const info = inCh ? t("core.home.predl", {lessonCount: lessonCount(l), contBy, mine, locked: locked ? t("core.home.nbspSnachalaProydi", {bookPrev: g.bookPrev && !g.bookPrev.finished ? t("core.home.glavu", {bookNo: g.bookNo-1}) : t("core.home.urok", {_k: l._k-1})}) : ""})
      : t("core.home.predl2", {levelBadge: levelBadge(l.level), story: hasVideo(l) ? ytBadge() : l.story?t("core.home.istoriya"):"", accBadge: accBadge([l]), authorChip: authorChip(l), lessonCount: lessonCount(l), plays: l.plays?t("core.home.nbspSygrano", {plays: l.plays}):"", mine, locked: locked ? t("core.home.nbspSnachalaProydiGlavu", {bookNo: g.bookNo-1}) : ""});
    const head = inCh ? `<span class="pk-k">${st ? "✓" : locked ? "🔒" : l._k}</span>` : `<span style="font-size:26px">${esc(lessonEmoji(l))}</span>`;
    const btns = locked ? ""                       // 🔒 is on the left, the reason in the grey line
      : att.length ? t("core.home.text7", {i, pos: att[0].pos+1, length: att[0].queue.length, length2: att.length>1?` <span style="opacity:.7">+${att.length-1}</span>`:""})
      : `<button class="btn small${st?" ghost":""}" data-i="${i}">${st?"↻":t("core.home.igrat")}</button>`;
    // inside a chapter only a continuation (js/append.js) has its own tools: its author's 🌐/🔒 🗑, the chapter owner's 🗑
    const cont = inCh && isContinuation(l), own = (!inCh || cont) && canManage(l);
    const tools = (!locked && att.length ? t("core.home.text8", {i, lbl: lbl(t("core.home.nachatZanovo"))}) : "")
      + (!inCh || cont ? accBtn(`data-acc="${i}"`, [l]) : "")
      + (own ? t("core.home.text9", {i, lbl: lbl(t("core.home.udalitUrok"))})
        : canRemoveCont(l) ? t("core.home.text10", {i, lbl: lbl(t("core.home.udalitChuzhoyUrokGlavy"))}) : "");
    return `<div class="pk${locked?" locked":""}${st?" fin":""}"${l.id ? ` data-lid="${esc(l.id)}"` : ""}>${head}
      <div><b>${!inCh && st ? "✓ " : ""}${esc(inCh ? t("core.home.urok", {_k: l._k}) : l.pack)}</b><br><span class="muted" style="font-size:13px">${info}</span></div>
      ${btns}${more(tools)}</div>`;
  };
  // 📚 a book: its chapters inside (js/chapters.js bookGroups); the chapter to do now is open
  const book = (B, isCurrent) => {
    const n = B.chapters.length, open = B.key in chOpen ? chOpen[B.key] : (compact ? !!isCurrent : true);
    return t("core.home.kniga", {open: open?" open":"", finished: B.finished?" fin":"", key: esc(B.key), finished2: B.finished?"✓ ":"", title: titleHTML(B.title), join: B.levels.map(levelBadge).join("") + (B.lessons.some(hasVideo) ? ytBadge() : ""), authorChip: authorChip(B.lessons[0]), done: B.done, count: tn("core.home.glav", n), round: Math.round(100*B.done/n), join2: B.chapters.map(g=>group(g, g===B.cur)).join("")});
  };
  const group = (g, isCurrent) => {
    if (g.isBook) return book(g, isCurrent);
    if (!g.chapter) return row(g, g.lessons[0]);
    const n = g.lessons.length, l0 = g.lessons[0], story = g.lessons.some(l=>l.story);
    const inBook = !!g.bookKey, chLocked = !!(g.bookPrev && !g.bookPrev.finished);
    const open = g.key in chOpen ? chOpen[g.key] : (compact || inBook ? !!isCurrent : true);
    // the head's tools act on the chapter's OWN lessons only (never on the continuations of other players)
    const c = chs.push(g) - 1, own = g.lessons.filter(l => !isContinuation(l)).some(canManage);
    const who = inBook ? `<span class="nw">${g.done} / ${tn("core.home.urokov", n)}</span>${chLocked ? t("core.home.snachalaProydiGlavu", {bookNo: g.bookNo-1}) : ""}`
      : `<span class="nw">${authorChip(g.lessons[0])} · ${g.done} / ${tn("core.home.urokov", n)}</span>`;
    return t("core.home.chitatVsyuGlavu", {open: open?" open":"", finished: g.finished?" fin":"", chLocked: chLocked?" locked":"", key: esc(g.key), lessonEmoji: esc(lessonEmoji(l0)), finished2: g.finished?"✓ ":"", inBook: inBook ? t("core.home.glava", {bookNo: g.bookNo}) : "", title: titleHTML(g.title), levelBadge: levelBadge(g.level), story: g.lessons.some(hasVideo) ? ytBadge() : story && !inBook?t("core.home.istoriya"):"", accBadge: accBadge(g.lessons.filter(l => !isContinuation(l))), who, round: Math.round(100*g.done/n), own: own ? `<span class="ch-tools">${more(accBtn(`data-chacc="${c}"`, g.lessons) + t("core.home.text11", {c, lbl: lbl(t("core.home.udalitGlavu"))}))}</span>` : "", c, join: g.lessons.map(l=>row(g, l)).join("")});
  };
  const fold = (id, title, list, extra = "") => list.length || extra ? `<div class="fold${foldOpen[id]?" open":""}" data-fold="${id}">
      <div class="fold-head" role="button" tabindex="0">${title} <span class="ch-arrow">▸</span></div>
      <div class="fold-body">${list.map(g=>group(g)).join("")}${extra}</div></div>` : "";
  // a finished lesson / chapter its author hid or deleted: a grey line, no buttons (js/lessons.js archivedLines)
  // tap → what happened to it (js/gone.js)
  const archLine = a => t("core.home.nbspZanovoSygrat", {join: esc(a.items.map(x=>x.id).join(",")), title: esc(a.title), why: a.why === "deleted" ? "🗑" : "🔒", archText: archText(a.items[0].id) || ARCH_TEXT[a.why], n: a.n ? t("core.home.proydeno", {length: a.items.length, count: tn("core.home.urokovGen", a.n)}) : t("core.home.tvoyLuchshiy", {best: a.best})});
  let html;
  if (compact){
    const L = compactLayout(groups);
    const lv = L.advanced.map(g=>g.level).sort((a,b)=>levelRank(a)-levelRank(b));
    const span = lv.length ? (lv[0] === lv[lv.length-1] ? lv[0] : lv[0] + "–" + lv[lv.length-1]) : "";
    const arch = archivedLines();
    html = fold("earlier", t("core.home.proydenoRanee", {length: L.earlier.length + arch.length}), L.earlier, arch.map(archLine).join("")) +
      (L.last ? group(L.last) : "") + (L.current ? group(L.current, true) : "") + L.main.map(g=>group(g)).join("") +
      fold("advanced", t("core.home.prodvinutyeUrovni", {span, length: L.advanced.length}), L.advanced) + L.nolevel.map(g=>group(g)).join("");
  } else html = groups.map(g=>group(g)).join("");
  const box = $("#packList");
  box.innerHTML = html || (everything.length ? t("core.home.nichegoNashlosDobavSvoy")
    : t("core.home.pokaNetUrokovVstav", {CLOUD: CLOUD ? t("core.home.novyeUrokiLichnyeIh") : ""}));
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
  if (!CLOUD_URL){ box.textContent = t("core.home.reytingPoyavitsyaKogdaIgra"); return; }
  box.textContent = "";
  try {
    const {players} = await withLoader(box, t("core.home.zagruzhayuReyting"), () => call("leaderboard"));
    if (!players.length){ box.textContent = t("core.home.pokaNikogoBudPervym"); return; }
    const me = AUTH ? AUTH.nick : "";
    box.innerHTML = t("core.home.igrokXpIgrTochnost", {join: players.map((p,i)=>`<tr class="${p.nick===me?"me":""}"><td>${i<3?["🥇","🥈","🥉"][i]:i+1}</td><td>${esc(p.nick)}</td><td class="num">${p.xp}</td><td class="num">${p.games}</td><td class="num">${p.acc==null?"—":p.acc+"%"}</td><td class="num">${p.mastered}</td></tr>`).join("")});
  } catch(e){ box.textContent = "⚠️ " + e.message; }
}

function renderProfile(){
  $("#adminCard").classList.toggle("hidden", !(CLOUD && ADMIN));
  renderYtq();                      // js/ytq.js: «🎬 Видео → уроки» (admin)
  renderAsksCard();
  const s = progress.sessions||[];
  const acc = s.length ? Math.round(s.reduce((a,x)=>a+(x.pct||0),0)/s.length) : null;
  // i18n-ignore: "ок" is the stored result code of an answer (data), not a text
  const mastered = Object.values(progress.sentences||{}).filter(x=>x.lastResult==="ок").length;
  const stats = t("core.home.xpIgrTochnostOsvoeno", {xp, length: s.length, acc: acc==null?"—":acc+"%", mastered});
  if (AUTH){
    $("#profileCard").innerHTML = t("core.home.akkauntKakIgratSohranit", {nick: esc(AUTH.nick), stats});
    $("#logoutBtn").onclick = logout;
  } else {
    $("#profileCard").innerHTML = t("core.home.gostProgressHranitsyaTolko", {stats, CLOUD_URL: CLOUD_URL?t("core.home.voytiSozdatAkkaunt"):""});
    const b = $("#toAuthBtn"); if (b) b.onclick = () => { store.set("ltq_guest", false); showAuth(); };
  }
  $("#introBtn").onclick = () => openIntro(0);
  renderLangCard();                 // js/langpick.js: «🌐 Языки» (the interface language, the course), only when there is a choice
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
  err.textContent = isText ? t("core.home.perevozhuIstoriyuCherezGoogle") : ""; $("#loadBtn").disabled = true;
  let added = [];
  try {
    if (isText){ const p = await packFromText(raw); err.textContent = ""; chs = [{title: p.pack, story: true, source: "text", sentences: p.sentences, total: p.total}]; }
    const used = Object.assign({}, ...chs.map(c => c.used || {}));             // 📌 which words of the list ChatGPT put in (js/pins.js)
    const pub = CLOUD && $("#publishNow").checked, target = $("#appendTo") ? $("#appendTo").value : "";
    if (target){          // «➕ В главу: …» (js/append.js)
      const res = await appendToChapter(target, chs, err);
      $("#packInput").value = ""; err.textContent = ""; $("#publishNow").checked = false; $("#appendTo").value = "";
      const L0 = res[0].lesson, k0 = chapterOf(L0);
      toast((res.oldServer ? t("core.home.serverIgryEscheObnovlen", {k0: esc(k0 ? k0.title : "")})
          : t("core.home.dobavlenoGlavu", {k0: esc(k0 ? k0.title : ""), count: tn("core.home.urokov", res.length), cont: isContinuation(L0) ? (CLOUD ? (L0.private ? t("core.home.lichnyyVidishTolkoTy") : t("core.home.obschiyVidyatVse")) : "") + t("core.home.otkroetsyaPosleUroka") : ""}))
        + (ownFix && ownFix.fixes.length ? ownFixesLine(ownFix.fixes) : "") + (ownFix && ownFix.note ? `<br>ℹ️ ${esc(ownFix.note)}` : "") + pinImport(res.map(x => x.lesson), used));
      if (ownFix && ownFix.done) ownFix.done();
      renderHome(); setTab("lessons"); return;
    }
    const packs = chs.flatMap(chapterLessons).map(p => ({...p, private: !pub}));
    // longer than one chapter (CH_MAX_SENTS = 120 phrases) — the rest was cut: invite to the «книга» poll (js/asks.js)
    const cut = (isText && chs[0].total > CH_MAX_SENTS) || chs.some(c => c.sentences.length > CH_MAX_SENTS);
    try { added = await addLessons(packs, err); }
    catch(e){ added = e.added || []; if (!added.length) throw e;
      $("#packInput").value = ""; err.textContent = "";
      // i18n-ignore (next line): /лимит/ looks for a word in the Russian error text of the server (no `code` yet — Я4d)
      toast(t("core.home.dobavlenoUrokovVstavTot", {length: added.length, length2: packs.length, message: esc(e.message), limit: (e.code ? e.code === "lesson_limit" : /лимит/.test(e.message)) ? askInvite("limit") : ""}) + pinImport(added.map(x => x.lesson), used));
      return startLesson(added[0].lesson, err); }
    $("#packInput").value = ""; err.textContent = ""; $("#publishNow").checked = false;
    const r = added[0], n = added.length, ch = chs.length === 1 && n > 1 ? chapterOf(r.lesson) : null;
    const where = !CLOUD ? "" : pub ? t("core.home.obschiyVidyatVse") : t("core.home.lichnyyVidishTolkoTy");
    toast((n > 1 ? (ch ? t("core.home.glavaDobavlenaUroven", {title: esc(ch.title), count: tn("core.home.urokov", n), levelBadge: levelBadge(packs[0].chLevel), where})
                       : t("core.home.dobavleno", {count: tn("core.home.urokov", n), count2: tn("core.home.glavah", chs.length), where}))
      : r.duplicate ? t("core.home.takoyUrokUzheEst", {pack: esc(r.lesson.pack), author: esc(r.lesson.author||"?")})
      : t("core.home.urokDobavlenUroven", {pack: esc(r.lesson.pack), levelBadge: levelBadge(r.lesson.level), where}))
      + (cut ? t("core.home.tekstDlinneeFrazVzyali", {CH_MAX_SENTS, askInvite: askInvite("long")}) : "")
      + (ownFix && ownFix.fixes.length ? ownFixesLine(ownFix.fixes) : "") + (ownFix && ownFix.note ? `<br>ℹ️ ${esc(ownFix.note)}` : "") + pinImport(added.map(x => x.lesson), used));
    if (ownFix && ownFix.done) ownFix.done();          // the own text is in → forget its source (js/owntext.js)
    askCountImport();
    // a chapter starts from its first lesson that is not finished yet (a re-import of a half-played chapter)
    const first = added.find(x => !lessonFinished(x.lesson)) || r;
    if (chapterOf(first.lesson)){ lessonGroups(allLessons()); const m = lessons.find(l => l.id === first.lesson.id); if (m) first.lesson.level = m.level; }
    await startLesson(first.lesson, err);
  } catch(e){ err.textContent = "⚠️ " + e.message; /* i18n-ignore: see above — the Russian server text */ if (e.code ? e.code === "lesson_limit" : /лимит/.test(e.message)) err.innerHTML += askInvite("limit"); }
  finally { $("#loadBtn").disabled = false; }
};
$("#fileInput").onchange = async e => {
  const f = e.target.files[0]; if(!f) return;
  $("#packInput").value = await f.text(); e.target.value = ""; $("#loadBtn").click();
};
$("#promptBtn").onclick = () => openPrompt();   // the sheet: js/prompt.js
