// LT Quest — language choice (Я6): the interface language and the course (the language that is learned).
// - «🌐 Языки» card in «👤 Я» (made here, shown only when there is something to choose):
//     · interface language — every language of I18N.langs that is not a test one (js/i18n.js i18nPickable), applied at once
//       (setUiLang, no reload, nothing lost), saved in ltq_ui; hidden with only one language;
//     · course «Какой язык учишь» — every config LANGS.<code> with `available: true` (js/langs/<code>.js); hidden with only one.
// - The logo flag in the header follows the course — only when more than one course exists (with one, the header is as before).
// - First visit with more than one course (no ltq_course saved): a window «Какой язык учишь?» after the start.
// - setCourse(code): another course = another set of data (progress, SRS, lessons, dictionary, attempts) — the module state
//   is reset and init() (js/auth.js) loads the course again with a loading line, NO page reload. An attempt in progress belongs to
//   its course (saved with it) and is there when the player comes back. Not while a lesson is on screen.
// Adding a language needs no logic: a config js/langs/<code>.js (+ its <script> in index.html) and content/<code>/<ntLang>/.
const langFlag = c => (c && c.flag) || "🏳️";
const uiLangList = () => i18nPickable().map(c => ({code: c, ...I18N.langs[c]}));
const courseChoices = () => courseList();

// ---------- the course ----------
let courseBusy = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function courseReset(){                      // the module state that belongs to a course (everything else init() loads again)
  Object.keys(lessonCache).forEach(k => delete lessonCache[k]);
  if (typeof reviewLessons === "object") Object.keys(reviewLessons).forEach(k => delete reviewLessons[k]);
  [typeof reviewSkip !== "undefined" && reviewSkip, typeof problemsShown !== "undefined" && problemsShown,
   typeof wordsShown !== "undefined" && wordsShown, typeof wordsDone !== "undefined" && wordsDone].forEach(x => { if (x) x.clear(); });
  if (typeof wordsScope !== "undefined") wordsScope = null;
  if (typeof wsMergedFor !== "undefined") wsMergedFor = null;
  if (typeof attemptsOf !== "undefined") attemptsOf = null;
  if (typeof pushLastSnap !== "undefined") pushLastSnap = "";
  if (typeof dict === "object" && dict) dict.back = false;
}
async function setCourse(code){
  if (!courseAvailable(code) || courseBusy) return false;
  if (code === CURRENT_COURSE){ store.set("ltq_course", code); return true; }
  if (document.body.dataset.screen === "play") return false;          // a lesson is on screen: its attempt stays in ITS course
  courseBusy = true;
  try {
    for (let i = 0; i < 50 && CALLS > 0; i++) await sleep(100);       // a save on its way goes to the course it was made in
    // Я8 (B1): still on its way after 5 s → no switch (its answer would land in the new course)
    if (CALLS > 0 || UNSAVED.size){ toast(t("core.langpick.snachalaSohranenie")); return false; }
    if (CLOUD && typeof actDirty !== "undefined" && actDirty) await saveProgress();
    CURRENT_COURSE = code; LANG = window.LANGS[code]; store.set("ltq_course", code);
    courseReset();
    applyStatic(document, true);
    courseMark(); if (typeof applyTheme === "function") applyTheme();   // Я9: the course's colours (+ the browser bar colour)                                      // Я9: «литовский» → the name of the new course in the static texts
    if (!$("#home").classList.contains("hidden")){
      $("#packList").innerHTML = `<span class="ld"><i class="spin"></i>${t("core.langpick.zagruzhayuKurs", {name: esc(LANG.name)})}</span>`;
      $("#resumeCard").classList.add("hidden"); $("#dueNote").classList.add("hidden");
    }
    renderLangUi();
    await init();
    renderLangUi();
    if (typeof pushSendState === "function") pushSendState(true);
    return true;
  } finally { courseBusy = false; }
}

// ---------- a long language: the tab labels shrink together until they fit (a longer word was cut: «ловарь») ----------
// Nothing happens when they fit (Russian: no style is set).
function fitTabs(){
  const bs = [...document.querySelectorAll("#tabs button")];
  bs.forEach(b => b.style.removeProperty("font-size"));
  if (!bs.length || !bs[0].getClientRects().length) return;
  const base = parseFloat(getComputedStyle(bs[0]).fontSize);
  let fs = base;
  while (fs > 8 && bs.some(b => b.scrollWidth > b.clientWidth + 1)){ fs -= 0.5; bs.forEach(b => b.style.setProperty("font-size", fs + "px", "important")); }
}
onUiLang(() => setTimeout(fitTabs, 0));
addEventListener("resize", fitTabs);

// ---------- the header flag ----------
function renderCourseFlag(){
  const a = $("#logoLink"), n = a && a.firstChild;
  if (!n || n.nodeType !== 3) return;
  const multi = courseChoices().length > 1;
  if (multi){ if (!a.dataset.flag0) a.dataset.flag0 = n.nodeValue; n.nodeValue = langFlag(LANG); a.dataset.course = CURRENT_COURSE; }
  else if (a.dataset.flag0){ n.nodeValue = a.dataset.flag0; delete a.dataset.flag0; delete a.dataset.course; }   // back to the flag of index.html
}

// ---------- the card in «👤 Я» ----------
function renderLangCard(){
  const uis = uiLangList(), cs = courseChoices(), prof = $("#tab-profile"), theme = $("#themeSeg");
  let card = $("#langCard");
  if (uis.length < 2 && cs.length < 2){ if (card) card.remove(); return; }
  if (!card){
    card = document.createElement("div"); card.className = "card"; card.id = "langCard";
    prof.insertBefore(card, theme ? theme.closest(".card") : null);
  }
  const seg = (attr, items, cur, label) => `<div class="seg-sw lang-sw" role="group" aria-label="${esc(label)}">` +
    items.map(x => `<button type="button" ${attr}="${esc(x.code)}" class="${x.code === cur ? "on" : ""}" aria-pressed="${x.code === cur}">${langFlag(x)} ${esc(x.name)}</button>`).join("") + `</div>`;
  card.innerHTML =
    (uis.length > 1 ? `<div class="theme-row lang-row"><div><div class="task" style="margin:0">${t("core.langpick.yazykInterfeysa")}</div></div>${seg("data-ui", uis, UI_LANG, t("core.langpick.yazykInterfeysa"))}</div>` : "") +
    (cs.length > 1 ? `<div class="theme-row lang-row"><div><div class="task" style="margin:0">${t("core.langpick.kakoyYazykUchish")}</div><div class="muted" style="font-size:13px">${t("core.langpick.dannyeKursaSvoi")}</div></div>${seg("data-course", cs, CURRENT_COURSE, t("core.langpick.kakoyYazykUchish"))}</div>` : "");
  card.querySelectorAll("[data-ui]").forEach(b => b.onclick = async () => { await setUiLang(b.dataset.ui); renderLangCard(); });
  card.querySelectorAll("[data-course]").forEach(b => b.onclick = async () => { await setCourse(b.dataset.course); });
}
// Я9: what depends on the course outside the redraws: the static texts naming the language (a start in another course; a switch
// does it in setCourse) and the note about our own voice in «Aa» (only a course with ttsOwn has one)
// and the sign-in sheet: the course's flag + greeting («🇸🇰 Ahoj!»)
function renderCourseBits(){
  const v = $("#rsVoice"); if (v) v.classList.toggle("hidden", !LANG.ttsOwn);
  const f = document.querySelector("#authSheet .big"), h = $("#authTitle");
  if (f && LANG.flag) f.textContent = LANG.flag;
  if (h && LANG.hello) h.textContent = LANG.hello;
  const lg = document.querySelector(".tz-logo"), n = lg && lg.firstChild;     // the start screen's logo flag (the brand text stays)
  if (n && n.nodeType === 3 && LANG.flag) n.nodeValue = n.nodeValue.replace(/^\S+/, LANG.flag);
  if (typeof teaserCourse === "function") teaserCourse();
}
document.addEventListener("DOMContentLoaded", () => { if (CURRENT_COURSE !== HTML_COURSE) applyStatic(document, true); renderCourseFlag(); renderCourseBits(); });
function renderLangUi(){ renderCourseFlag(); renderCourseBits(); if (activeTab === "profile" && !$("#home").classList.contains("hidden")) renderLangCard(); }
onUiLang(renderLangUi);

// ---------- the first visit: «Какой язык учишь?» (only with more than one course) ----------
function courseAskNeeded(){
  let saved = null; try { saved = localStorage.getItem("ltq_course"); } catch(e){}
  return courseChoices().length > 1 && saved === null;
}
function courseAskDraw(sh){
  sh.querySelector("#courseAskTitle").textContent = t("core.langpick.kakoyYazykUchish2");
  sh.querySelector("#courseAskBody").innerHTML = courseChoices().map(c =>
    `<button type="button" class="btn ghost course-opt" data-course="${esc(c.code)}">${langFlag(c)} ${esc(c.name)}</button>`).join("");
  sh.querySelectorAll("[data-course]").forEach(b => b.onclick = () => courseAskClose(b.dataset.course));
}
function courseAskClose(code){
  const sh = $("#courseAsk"); if (sh) sh.remove();
  Promise.resolve(setCourse(code || CURRENT_COURSE)).then(() => { if (typeof introMaybe === "function") introMaybe(); });   // saves ltq_course: never asked again
}
// Я9: a player who already played (xp / learned phrases in this course) is not asked — a Lithuanian player from before the second
// course keeps lt without a question (the choice is saved quietly; another course is in «👤 Я → 🌐 Языки»)
const coursePlayed = () => typeof progress === "object" && !!progress && ((progress.xp || 0) > 0 || Object.keys(progress.sentences || {}).length > 0);
function courseAsk(){
  if (courseAskNeeded() && coursePlayed()) store.set("ltq_course", CURRENT_COURSE);
  if (!courseAskNeeded() || $("#courseAsk") || document.querySelector(".sheet:not(.hidden)")) return;
  const sh = document.createElement("div");
  sh.className = "sheet"; sh.id = "courseAsk"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); sh.setAttribute("aria-labelledby", "courseAskTitle");
  sh.innerHTML = `<div class="sheet-card save-card"><h2 id="courseAskTitle" style="margin:4px 0 12px"></h2><div class="course-opts" id="courseAskBody"></div></div>`;
  document.body.appendChild(sh);
  courseAskDraw(sh);
  sh.onclick = e => { if (e.target === sh) courseAskClose(); };
  setTimeout(() => { const b = sh.querySelector("[data-course]"); if (b) b.focus(); }, 50);
}
onUiLang(() => { const sh = $("#courseAsk"); if (sh) courseAskDraw(sh); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#courseAsk")) courseAskClose(); });
