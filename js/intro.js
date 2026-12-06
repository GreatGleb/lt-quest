// LT Quest — «🎓 Как играть»: 4 cards for a new player (decision 4): what the game is, how a lesson goes, how to add an
// own lesson, every day. Shown once by itself — the first visit in this browser with no finished lesson (an old player
// on a new phone doesn't get it), after the login / «Играть как гость» (never over the login form). «✕ Пропустить» on
// every card, Esc, a tap outside, the system «Назад» (js/nav.js) close it without asking; then it never comes by
// itself again (localStorage ltq_intro). Back any time: «👤 Я» → «🎓 Как играть», «➕ Новый» → «Как добавить урок?» (card 3).
// The last card starts «Урок 1» of «🧳 Svetimas lagaminas» (or, if finished / not there, the first open lesson).
// Test site: off unless tests/mksite.sh --popups (window.LTQ_QUIET_POPUPS).
const INTRO_KEY = "ltq_intro";
const INTRO = [
  {t: "👋 Sveiki!", h: `<p><b>LT Quest</b> — литовский по коротким историям. Каждый урок — кусочек истории из 6–10 фраз
      с картинками и озвучкой.</p><p>Уроки собраны в главы: следующий откроется, когда пройдёшь предыдущий.</p>`},
  {t: "📖 Как проходить урок", h: `<ol><li><b>Читаешь историю.</b> Нажми на любое слово — увидишь перевод и услышишь, как оно звучит.</li>
      <li><b>Задания</b> по тем же фразам: собери фразу 🧩, впиши слово ⌨️, переведи ✍️, найди пары 🔗.</li>
      <li><b>Итог:</b> XP 🔥, а фразы с ошибками вернутся в повторении 🔁.</li></ol>`},
  {t: "➕ Как добавить свой урок", h: `<ol><li>Вкладка «➕ Новый» → «📋 Промпт для ChatGPT» → «Скопировать».</li>
      <li>Вставь промпт в ChatGPT и напиши тему — например, «покупка билета».</li>
      <li>ChatGPT пришлёт урок (JSON) — вставь его в поле и нажми «▶ Добавить и играть».</li></ol>
      <p class="muted">Новый урок видишь только ты, пока не опубликуешь.</p>`},
  {t: "🎯 Каждый день понемногу", h: `<p>Цель дня и серия 🔥 — на главной. Слова, которые пора повторить, ждут в 🔁.
      Все твои слова — в «📖 Словаре».</p><p class="muted">Это обучение всегда можно открыть снова: «👤 Я» → «🎓 Как играть».</p>`}
];
let introAt = 0;
// the lesson to start with: «Урок 1» of the site's own chapter, else the first open one
function introLesson(){
  const all = typeof allLessons === "function" ? allLessons() : [];
  const first = all.find(l => l.id === "lq-lagaminas-1");
  if (first && !lessonFinished(first)) return first;
  return typeof firstOpenLesson === "function" ? firstOpenLesson() : null;
}
function introDraw(){
  const c = INTRO[introAt], last = introAt === INTRO.length - 1;
  $("#introTitle").textContent = c.t;
  $("#introBody").innerHTML = c.h;
  $("#introDots").innerHTML = INTRO.map((_, i) => `<i class="${i === introAt ? "on" : ""}"></i>`).join("");
  $("#introDots").setAttribute("aria-label", `Карточка ${introAt + 1} из ${INTRO.length}`);
  $("#introPrev").classList.toggle("hidden", introAt === 0);
  const L = last ? introLesson() : null;
  $("#introNext").textContent = !last ? "Дальше ›" : L ? `▶ Начать: ${L.id === "lq-lagaminas-1" ? "Урок 1 Svetimas lagaminas" : (L.pack || "урок")}` : "Понятно";
}
function openIntro(at = 0){
  store.set(INTRO_KEY, 1);                  // seen once → never again by itself (skipped too)
  introAt = Math.max(0, Math.min(INTRO.length - 1, at));
  introDraw();
  $("#introSheet").classList.remove("hidden");
  setTimeout(() => $("#introNext").focus(), 50);
}
function closeIntro(){ $("#introSheet").classList.add("hidden"); }
// by itself: first visit in this browser and nothing finished yet
function introMaybe(){
  if (window.LTQ_QUIET_POPUPS || store.get(INTRO_KEY, 0) || (progress.sessions || []).length) return;
  if (document.querySelector(".sheet:not(.hidden)")) return;
  openIntro(0);
}
$("#introSkip").onclick = closeIntro;
$("#introAddBtn").onclick = () => openIntro(2);           // «➕ Новый» → straight to «Как добавить свой урок»
$("#introPrev").onclick = () => { if (introAt > 0){ introAt--; introDraw(); } };
$("#introNext").onclick = () => {
  if (introAt < INTRO.length - 1){ introAt++; introDraw(); return; }
  const L = introLesson(); closeIntro();
  if (L){ setTab("lessons"); playLesson(L, false); }
};
$("#introSheet").onclick = e => { if (e.target.id === "introSheet") closeIntro(); };
document.addEventListener("keydown", e => {
  if ($("#introSheet").classList.contains("hidden")) return;
  if (e.key === "Escape") closeIntro();
  else if (e.key === "ArrowRight" && introAt < INTRO.length - 1){ introAt++; introDraw(); }
  else if (e.key === "ArrowLeft" && introAt > 0){ introAt--; introDraw(); }
});
