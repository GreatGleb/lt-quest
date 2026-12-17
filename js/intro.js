// LT Quest — «🎓 Как играть»: 4 cards for a new player (decision 4): what the game is, how a lesson goes, how to add an
// own lesson, every day. Shown once by itself — the first visit in this browser with no finished lesson (an old player
// on a new phone doesn't get it), after the login / «Играть как гость» (never over the login form). «✕ Пропустить» on
// every card, Esc, a tap outside, the system «Назад» (js/nav.js) close it without asking; then it never comes by
// itself again (localStorage ltq_intro). Back any time: «👤 Я» → «🎓 Как играть», «➕ Новый» → «Как добавить урок?» (card 3).
// The last card starts «Урок 1» of «🧳 Svetimas lagaminas» (or, if finished / not there, the first open lesson).
// Test site: off unless tests/mksite.sh --popups (window.LTQ_QUIET_POPUPS).
const INTRO_KEY = "ltq_intro";
const INTRO_N = 4;                       // cards
// the cards are made when drawn (a language switch re-draws the open window): [title, body html]
const introCard = i => [t(`core.intro.card${i + 1}Title`), i === 2
  ? t("core.intro.card3Body", {note: CLOUD ? t("core.intro.noteCloud") : t("core.intro.noteLocal")})
  : t(`core.intro.card${i + 1}Body`)];
let introAt = 0;
// the lesson to start with: «Урок 1» of the site's own chapter, else the first open one
function introLesson(){
  const all = typeof allLessons === "function" ? allLessons() : [];
  const first = all.find(l => l.id === "lq-lagaminas-1");
  if (first && !lessonFinished(first)) return first;
  return typeof firstOpenLesson === "function" ? firstOpenLesson() : null;
}
function introDraw(){
  const [title, body] = introCard(introAt), last = introAt === INTRO_N - 1;
  $("#introTitle").textContent = title;
  $("#introBody").innerHTML = body;
  $("#introDots").innerHTML = [...Array(INTRO_N)].map((_, i) => `<i class="${i === introAt ? "on" : ""}"></i>`).join("");
  $("#introDots").setAttribute("aria-label", t("core.intro.kartochka", {n: introAt + 1, total: INTRO_N}));
  $("#introPrev").classList.toggle("hidden", introAt === 0);
  const L = last ? introLesson() : null;
  $("#introNext").textContent = !last ? t("core.intro.dalshe") : L ? t("core.intro.nachat", {lesson: L.id === "lq-lagaminas-1" ? t("core.intro.urok1SvetimasLagaminas") : (L.pack || t("core.intro.urok"))}) : t("core.intro.ponyatno");
}
let introFrom = null;
function openIntro(at = 0){
  introFrom = document.activeElement;
  store.set(INTRO_KEY, 1);                  // seen once → never again by itself (skipped too)
  introAt = Math.max(0, Math.min(INTRO_N - 1, at));
  introDraw();
  $("#introSheet").classList.remove("hidden");
  setTimeout(() => $("#introNext").focus(), 50);
}
onUiLang(() => { if (!$("#introSheet").classList.contains("hidden")) introDraw(); });
function closeIntro(){
  if ($("#introSheet").classList.contains("hidden")) return;
  $("#introSheet").classList.add("hidden");
  focusBack(introFrom);                     // the first visit: nothing was focused → the active tab (js/core.js)
}
// by itself: first visit in this browser and nothing finished yet
function introMaybe(){
  const local = store.get(ckey("ltq_progress"), null);   // a guest's progress in this browser (also an old guest who just signed up)
  if (window.LTQ_QUIET_POPUPS || store.get(INTRO_KEY, 0) || (progress.sessions || []).length || (local && (local.sessions || []).length)) return;
  if (document.querySelector(".sheet:not(.hidden)")) return;
  openIntro(0);
}
$("#introSkip").onclick = closeIntro;
$("#introAddBtn").onclick = () => openIntro(2);           // «➕ Новый» → straight to «Как добавить свой урок»
$("#introPrev").onclick = () => { if (introAt > 0){ introAt--; introDraw(); if (!introAt) $("#introNext").focus(); } };   // the key hides on card 1
$("#introNext").onclick = () => {
  if (introAt < INTRO_N - 1){ introAt++; introDraw(); return; }
  const L = introLesson(); closeIntro();
  if (L){ setTab("lessons"); playLesson(L, false); }
};
$("#introSheet").onclick = e => { if (e.target.id === "introSheet") closeIntro(); };
document.addEventListener("keydown", e => {
  if ($("#introSheet").classList.contains("hidden")) return;
  if (e.key === "Escape") closeIntro();
  else if (e.key === "Tab"){                       // the focus stays in the window (aria-modal)
    const f = [...$("#introSheet").querySelectorAll("button:not(.hidden)")].filter(b => b.offsetParent);
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === f.length - 1)){ e.preventDefault(); f[0].focus(); }
  }
  else if (e.key === "ArrowRight" && introAt < INTRO_N - 1){ introAt++; introDraw(); }
  else if (e.key === "ArrowLeft" && introAt > 0){ introAt--; introDraw(); }
});
