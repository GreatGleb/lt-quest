// LT Quest — «📲 Сохрани сайт» (decision 5, task 11а): ask to install / bookmark the site so the player comes back.
// When: after the first finished lesson (back on the home page), when the player comes back after leaving in the middle
// of a lesson (the tab was closed / the browser killed it: a new visit finds the lesson mark of the last one, and its
// attempt is kept), and again after «Не сейчас» (see below). Never: in a lesson / on the results, over an open window,
// when already installed (display-mode: standalone), on the test site unless mksite --popups (window.LTQ_QUIET_POPUPS).
// Buttons (task 11, answer 2а): the main one — «📲 Установить» when the browser allows installing by a button
// (beforeinstallprompt: Chrome / Edge / Samsung…; our tap + the browser's own «Установить»), otherwise «Да, покажи как»
// → a guide for this device; and «Не сейчас». A checkbox «Больше не спрашивать» turns «Не сейчас» into «never» + the
// survey «Почему?» → the sheet «Отказы» (gas/Code.gs, path decline; an older server answers «unknown path» → dropped).
// Repeat: the first «Не сейчас» (or ✕ / Esc) → again after the 5th lesson or in 30 days, whichever comes first, but not
// the same day; later ones → in 30 days. The window says when. After «Да» / installed / «never» — not again. The first
// «Не сейчас» and «never» show a short toast: where to find it yourself («👤 Я» → «📲 Сохранить сайт»).
// Guides: Android — ⋮ → «Добавить на главный экран»; Firefox Android — ⋮ → «Установить»; iPhone / iPad — Поделиться →
// «На экран „Домой“»; Mac Safari — Файл → «Добавить в Dock»; a PC — Ctrl+D / ⌘+D; Telegram / Instagram in-app browser —
// «open it in the browser» first. A guest: progress lives in this browser only → offer an account (answer 7).
// Task 11б: the question carries the block «🔔 Напоминать заниматься?» (js/push.js pushSaveBlock; iPhone in Safari — a note
// «only from the icon»). Ticked: the main button / «Не сейчас» turn reminders on (the permission from that tap); with
// «📲 Установить» the install is a second tap (stage "install"). Not ticked → js/push.js asks after the next lesson.
const SAVE_KEY = "ltq_save", SAVE_LESSON = "ltq_inlesson", DAY = 864e5, SAVE_AGAIN_DAYS = 30, SAVE_AGAIN_LESSON = 5;
const DECLINE_OPTIONS = ["Не понял, как это сделать", "Сохраню потом сам", "Уже есть закладка", "Не буду сюда возвращаться", "Игра не понравилась", "Другое"];
let saveWhy = "", installEvt = null, saveStage = "";       // saveStage: "ask" | "install" | "guide" | "survey" — what the window shows
// the lesson mark of the LAST visit: still there = that visit ended inside a lesson (not by ✕ / the results).
// A live lesson keeps its mark fresh (every 30 s): a FRESH mark is another open tab, not a visit that ended.
const MARK_STALE = 2 * 60 * 1000;
const leftLesson = (() => { const m = store.get(SAVE_LESSON, null); if (!m || Date.now() - (m.at || 0) < MARK_STALE) return null; store.set(SAVE_LESSON, null); return m; })();
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; saveProfileBtn(); });
addEventListener("appinstalled", () => saveInstalled());
// installed from this browser: no more questions, and the «👤 Я» button hides (this tab is not standalone itself)
function saveInstalled(){ const s = store.get(SAVE_KEY, {}); s.yes = 1; s.installed = 1; store.set(SAVE_KEY, s); installEvt = null; saveProfileBtn(); }

const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ua = navigator.userAgent || "";
const device = () => /Telegram|FBAN|FBAV|Instagram|Line\/|; wv\)/.test(ua) ? "inapp"
  : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios"
  : /Android/.test(ua) ? (/Firefox\//.test(ua) ? "firefox" : "android")
  : /Macintosh/.test(ua) && /Version\/[\d.]+ Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua) ? "macsafari" : "pc";
// the browser lets us open its own «install» dialog from our button (not on iPhone / in-app browsers)
const canInstall = () => !!installEvt && !["inapp", "ios"].includes(device());
// dayOf (js/report.js) = the local day «YYYY-MM-DD»; plural (js/streak.js)
const lessonsDone = () => (typeof progress !== "undefined" && progress && progress.sessions || []).length;
function saveState(){
  const s = store.get(SAVE_KEY, {});
  if (s.noAt && !s.declines){ s.declines = 1; s.nextAt = s.noAt + SAVE_AGAIN_DAYS * DAY; }   // the old «Нет» → 30 days
  return s;
}
// is it time to ask again after «Не сейчас»? (the 5th lesson — only after the first one, never the same day)
function saveDue(s, now = Date.now()){
  if (!s.declines) return true;
  if (s.nextAt && now >= s.nextAt) return true;
  return !!s.afterLesson && lessonsDone() >= s.afterLesson && dayOf(now) !== dayOf(s.noAt || 0);
}
function saveAllowed(){
  if (window.LTQ_QUIET_POPUPS || installed()) return false;
  const s = saveState(), now = Date.now();
  if (s.yes || s.never) return false;                             // «Да» / installed / «Больше не спрашивать» → never again
  if (s.shownAt && dayOf(now) === dayOf(s.shownAt)) return false; // not twice a day
  return saveDue(s, now);
}
const saveFree = () => document.body.dataset.screen === "home" && !document.querySelector(".sheet:not(.hidden), .wpop.open");
// a reason waits in ltq_save.pending until a free home page (the results → «Ещё раз», a closed tab, the next lesson…)
// force: replace a reason that is still waiting (its time has not come yet) — «again» is due now, the old text is stale
function savePend(why, force){ const s = store.get(SAVE_KEY, {}); if (!s.yes && !s.never && (force || !s.pending)){ s.pending = why; s.pendingAt = Date.now(); store.set(SAVE_KEY, s); } }
function saveTryPending(){
  const s = store.get(SAVE_KEY, {});
  if (s.pending && Date.now() - (s.pendingAt || 0) > 7 * DAY){ delete s.pending; store.set(SAVE_KEY, s); return; }   // a week later it is stale
  if (!s.pending || !saveAllowed() || !saveFree()) return;
  const why = s.pending; delete s.pending; store.set(SAVE_KEY, s); openSave(why);
}
// why: "first" — the first lesson is done; "left" — came back after leaving in the middle of a lesson; "again" — the
// time after «Не сейчас» has come (the 5th lesson / 30 days)
function saveSiteMaybe(why){
  if (!saveAllowed()) return false;
  if (!saveFree()){ setTimeout(() => { if (saveFree() && saveAllowed()) openSave(why); }, 1500); return false; }
  openSave(why); return true;
}
const fmtDay = t => new Date(t).toLocaleDateString("ru-RU", {day: "numeric", month: "long"});
// the line under the buttons: when we ask next if «Не сейчас» is pressed now
function saveNextText(){
  const s = saveState(), at = fmtDay(Date.now() + SAVE_AGAIN_DAYS * DAY);
  return !s.declines && lessonsDone() < SAVE_AGAIN_LESSON ? `«Не сейчас» — спросим ещё раз после ${SAVE_AGAIN_LESSON}-го урока или ${at}.`
    : `«Не сейчас» — спросим снова через месяц, ${at}.`;
}
function openSave(why){
  saveWhy = why; saveStage = "ask";
  const s = store.get(SAVE_KEY, {}); s.shownAt = Date.now(); store.set(SAVE_KEY, s);
  const n = lessonsDone();
  $("#saveTitle").textContent = why === "left" ? "👋 С возвращением!" : "📲 Сохрани сайт";
  $("#saveBody").innerHTML = `<p>${why === "left" ? "В прошлый раз ты вышел посреди урока — сохрани сайт, чтобы легко вернуться и продолжить."
    : why === "again" ? (n >= 2 ? `Ты прошёл уже ${n} ${plural(n, "урок", "урока", "уроков")}! Сохрани сайт, чтобы легко возвращаться.`
      : "Сохрани сайт, чтобы легко возвращаться к урокам.")
    : "Первый урок пройден! Сохрани сайт, чтобы легко вернуться завтра."}</p>`
    + (canInstall() ? `<p class="muted" style="font-size:14px">Значок игры появится на экране — открывается как приложение.</p>` : "")
    + (typeof pushSaveBlock === "function" ? pushSaveBlock() : "");          // 🔔 «Напоминать заниматься?» (js/push.js)
  $("#saveActs").innerHTML = `<button class="btn" id="saveYes" type="button">${canInstall() ? "📲 Установить" : "Да, покажи как"}</button><button class="btn ghost" id="saveNo" type="button">Не сейчас</button>
    <div class="save-later"><p class="muted" id="saveNext">${saveNextText()}</p>
    <label class="save-never"><input type="checkbox" id="saveNever"><span>Больше не спрашивать <span class="muted">(сохранить можно в «👤 Я»)</span></span></label></div>`;
  // 🔔 ticked: the browser's permission question comes from THIS tap; the install dialog then needs its own tap
  // (never two system questions from one tap) → the window shows «📲 Установить» once more
  $("#saveYes").onclick = () => {
    if (pushTicked()){ pushFromSave(); if (canInstall()) return saveInstallStep(); }
    canInstall() ? saveInstall() : saveGuide();
  };
  $("#saveNo").onclick = () => { if (pushTicked()) pushFromSave(); $("#saveNever").checked ? saveNever() : saveLater(); };
  if (typeof pushSaveWire === "function") pushSaveWire();
  $("#saveNever").onchange = e => { $("#saveNo").textContent = e.target.checked ? "Закрыть" : "Не сейчас"; $("#saveNext").classList.toggle("hidden", e.target.checked); };
  $("#saveSheet").classList.remove("hidden");
  setTimeout(() => $("#saveYes").focus(), 50);
}
const pushTicked = () => typeof pushSaveTicked === "function" && pushSaveTicked();
// after «🔔 + Установить»: reminders are being turned on (the line: empty while the browser asks, then the loading, then
// ✅ / ⚠️ — js/push.js pushSaveShow / pushFromSave), the install is one more tap
function saveInstallStep(){
  saveStage = "install";
  $("#saveBody").innerHTML = `<p id="savePushMsg" class="push-msg hidden"></p><p>Теперь установи игру — значок появится на экране, открывается как приложение.</p>`;
  $("#saveActs").innerHTML = `<button class="btn" id="saveInstall" type="button">📲 Установить</button><button class="btn ghost" id="saveNo" type="button">Не сейчас</button>`;
  $("#saveInstall").onclick = saveInstall;
  $("#saveNo").onclick = saveLater;
  pushSaveShow();
  setTimeout(() => $("#saveInstall").focus(), 50);
}
const saveWhere = () => `«👤 Я» → «${canInstall() ? "📲 Установить приложение" : "📲 Сохранить сайт"}»`;
// «Не сейчас» / ✕ / Esc on the question: ask again later (the first time: the 5th lesson or 30 days)
function saveLater(){
  const s = saveState(), now = Date.now();
  s.declines = (s.declines || 0) + 1; s.noAt = now; s.nextAt = now + SAVE_AGAIN_DAYS * DAY;
  s.afterLesson = s.declines === 1 && lessonsDone() < SAVE_AGAIN_LESSON ? SAVE_AGAIN_LESSON : 0;
  store.set(SAVE_KEY, s); closeSave();
  if (s.declines === 1) toast(`👌 Хорошо. Сохранить можно в ${saveWhere()}.`, {ms: 4000});
}
// the browser's own install dialog straight from our button; «Отмена» there = «Не сейчас»
async function saveInstall(){
  const e = installEvt; installEvt = null; saveProfileBtn();
  if (!e){ saveGuide(); return; }
  const fromAsk = saveStage === "ask" || saveStage === "install"; closeSave();
  let outcome = "";
  try { e.prompt(); outcome = ((await e.userChoice) || {}).outcome; } catch(err){}
  if (outcome === "accepted"){ saveInstalled(); toast("✅ Готово — значок игры на экране."); }
  else if (outcome === "dismissed" && fromAsk) saveLater();
}
// 🔔 still turning on → its loading moves to a ⏳ toast (js/push.js)
function closeSave(){ $("#saveSheet").classList.add("hidden"); saveStage = ""; if (typeof pushSaveShow === "function") pushSaveShow(); }
// ✕ / Esc / a tap outside: on the question it counts as «Не сейчас»; on the guide / the survey just closes
function dismissSave(){
  if (saveStage === "install") saveLater();
  else if (saveStage === "ask"){
    const nv = $("#saveNever");
    if (nv && nv.checked){ const s = saveState(); s.never = 1; s.noAt = Date.now(); store.set(SAVE_KEY, s); saveSurveyClose(); }   // the tick stays: never, no survey
    else saveLater();
  }
  else if (saveStage === "survey") saveSurveyClose();
  else closeSave();
}
function saveGuide(){
  saveStage = "guide";
  const s = store.get(SAVE_KEY, {}); s.yes = 1; store.set(SAVE_KEY, s);
  const d = device(), mac = /Mac/.test(navigator.platform || ua);
  const how = {
    inapp: `<p>Ты открыл игру внутри приложения (Telegram, Instagram…) — здесь сайт не сохранить.</p>
      <ol><li>Нажми <b>⋯</b> или <b>⋮</b> вверху.</li><li>Выбери <b>«Открыть в браузере»</b>.</li><li>Там открой это окно снова: «👤 Я» → «📲 Сохранить сайт».</li></ol>`,
    ios: `<ol><li>Внизу Safari нажми <b>Поделиться</b> <span aria-hidden="true">⬆️</span>.</li><li>Выбери <b>«На экран „Домой“»</b> → «Добавить».</li></ol>
      <p class="muted">Значок на экране «Домой» — отдельная память: без аккаунта прогресс из браузера туда не перейдёт.</p>`,
    android: installEvt ? `<p>Нажми кнопку — значок игры появится на экране телефона.</p>`
      : `<ol><li>В Chrome нажми <b>⋮</b> вверху справа.</li><li>Выбери <b>«Добавить на главный экран»</b> (или «Установить приложение»).</li></ol>`,
    firefox: `<ol><li>В Firefox нажми <b>⋮</b> (справа вверху или внизу).</li><li>Выбери <b>«Установить»</b> (или «Добавить на главный экран»).</li></ol>`,
    macsafari: `<ol><li>В Safari открой меню <b>Файл</b>.</li><li>Выбери <b>«Добавить в Dock»</b> — игра откроется как приложение.</li></ol>
      <p class="muted">Или просто закладка: <b>⌘ + D</b>.</p>`,
    pc: `<p>Нажми <b>${mac ? "⌘ + D" : "Ctrl + D"}</b> — сайт сохранится в закладки.</p>${installEvt ? `<p>Или установи игру как приложение — кнопкой ниже.</p>` : ""}`
  }[d];
  const guest = !AUTH ? `<div class="save-guest"><p>👤 Ты играешь как гость — прогресс хранится только в этом браузере. Создай аккаунт, чтобы не потерять его.</p>
      ${CLOUD_URL ? `<button class="btn ghost small" id="saveAcc" type="button">Создать аккаунт</button>` : ""}</div>` : "";
  $("#saveTitle").textContent = "📲 Как сохранить сайт";
  // «🔔 + Да, покажи как»: the reminders' loading / result line on top of the guide
  const pushLine = typeof PUSH !== "undefined" && PUSH.saving ? `<p id="savePushMsg" class="push-msg hidden"></p>` : "";
  $("#saveBody").innerHTML = pushLine + how + guest + `<p class="muted" style="font-size:13px">Без интернета игра не откроется — нужна сеть.</p>`;
  $("#saveActs").innerHTML = (canInstall() ? `<button class="btn" id="saveInstall" type="button">📲 Установить</button>` : "")
    + `<button class="btn ${canInstall() ? "ghost" : ""}" id="saveDone" type="button">Готово</button>`;
  $("#saveDone").onclick = closeSave;
  const i = $("#saveInstall");
  if (i) i.onclick = saveInstall;
  const a = $("#saveAcc");
  if (a) a.onclick = () => { closeSave(); store.set("ltq_guest", false); showAuth(); };
  if (pushLine) pushSaveShow();
}
// «Больше не спрашивать» → never again + «Почему?» (the sheet «Отказы»)
function saveNever(){
  const s = saveState(); s.never = 1; s.noAt = Date.now(); store.set(SAVE_KEY, s);
  saveSurvey();
}
// the survey closed without sending: still say where to find it
function saveSurveyClose(){ const b = $("#saveBetter"); if (b) b.value = ""; closeSave(); toast(`👌 Хорошо, больше не спросим. Сохранить можно в ${saveWhere()}.`, {ms: 4000}); }
function saveSurvey(){
  saveStage = "survey";
  $("#saveTitle").textContent = "Почему не хочешь сохранить?";
  $("#saveBody").innerHTML = `<p class="muted" style="margin-top:0">Можно выбрать несколько — это поможет сделать игру лучше.</p>
    <div class="save-opts">${DECLINE_OPTIONS.map((o, i) => `<label class="save-opt"><input type="checkbox" value="${esc(o)}" data-o="${i}"> ${esc(o)}</label>`).join("")}</div>
    <div class="task" style="margin:12px 0 6px">Что сделать лучше?</div>
    <textarea id="saveBetter" maxlength="1000" rows="3" placeholder="по желанию"></textarea><div class="muted" id="saveMsg" style="min-height:20px"></div>`;
  $("#saveActs").innerHTML = `<button class="btn" id="saveSend" type="button">Отправить</button><button class="btn ghost" id="saveLater" type="button">Не сейчас</button>`;
  $("#saveLater").onclick = saveSurveyClose;
  $("#saveSend").onclick = async () => {
    const why = [...document.querySelectorAll("#saveSheet .save-opt input:checked")].map(x => x.value), better = $("#saveBetter").value.trim();
    if (!why.length && !better){ $("#saveMsg").textContent = "Отметь причину или напиши пару слов — или нажми «Не сейчас»."; return; }
    $("#saveBetter").value = ""; closeSave();
    const where = `Сохранить сайт можно в ${saveWhere()}.`;
    if (!CLOUD_URL){ toast(`👌 ${where}`); return; }
    const body = {why, better, from: saveWhy, device: device()};
    if (!AUTH) body.guest = guestCode();
    try { await call("decline", body); toast(`🙏 Спасибо! Ответ отправлен. ${where}`); }
    catch(e){ if (!/unknown path/.test(e.message || "")) toast("⚠️ Не отправилось: " + esc(e.message)); else toast(`👌 ${where}`); }
  };
}
// «👤 Я»: «📲 Установить приложение» when the browser can install by a button, else «📲 Сохранить сайт» (the guide);
// hidden when the game is already installed
function saveProfileBtn(){
  const b = document.getElementById("saveSiteBtn");
  if (!b) return;
  b.classList.toggle("hidden", installed() || !!store.get(SAVE_KEY, {}).installed);
  b.textContent = canInstall() ? "📲 Установить приложение" : "📲 Сохранить сайт";
  b.onclick = () => { saveWhy = "profile"; if (canInstall()) saveInstall(); else { $("#saveSheet").classList.remove("hidden"); saveGuide(); } };
}
$("#saveClose").onclick = dismissSave;
$("#saveSheet").onclick = e => { if (e.target.id === "saveSheet") dismissSave(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#saveSheet").classList.contains("hidden")) dismissSave(); });

// the lesson mark: set while a lesson is on screen, cleared when it ends on purpose (✕ / Esc / «Назад» → home, the results)
(function(){
  let last = document.body.dataset.screen;
  new MutationObserver(() => {
    const now = document.body.dataset.screen;
    if (now === last) return;
    const was = last; last = now;
    if (now === "play") markLesson();
    else if (was === "play") store.set(SAVE_LESSON, null);
    // the first finished lesson: the reason waits for the first free home page
    if (now === "done" && (progress.sessions || []).length === 1 && !store.get(SAVE_KEY, {}).firstSeen){
      const s = store.get(SAVE_KEY, {}); s.firstSeen = 1; store.set(SAVE_KEY, s); savePend("first"); }
    // after «Не сейчас»: a finished lesson may be the 5th one (or 30 days are over) → ask again on the home page
    else if (now === "done" && saveState().declines && saveDue(saveState())) savePend("again", true);
    if (now === "home") setTimeout(saveTryPending, 600);
  }).observe(document.body, {attributes: true, attributeFilter: ["data-screen"]});
  // the page goes away inside a lesson: keep the mark (with the time) for the next visit; a live lesson refreshes it
  addEventListener("pagehide", () => { if (document.body.dataset.screen === "play") markLesson(); });
  setInterval(() => { if (document.body.dataset.screen === "play") markLesson(); }, 30000);
  // the same tab: away for more than 30 min in the middle of a lesson (answer 8) → ask on the next free home page
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden"){ hiddenAt = Date.now(); if (document.body.dataset.screen === "play") markLesson(); return; }
    if (document.body.dataset.screen === "play"){ markLesson(); if (hiddenAt && Date.now() - hiddenAt > 30 * 60 * 1000) savePend("left"); }
    hiddenAt = 0;
  });
})();
function markLesson(){ store.set(SAVE_LESSON, {aid: typeof G !== "undefined" && G ? G.aid : "", at: Date.now()}); }
// called at the end of init(): a new visit after leaving a lesson in the middle (its attempt is still kept; a reload
// within 2 min doesn't count), or a reason still waiting from the last visit (the first lesson, the results tab closed)
function saveSiteStart(){
  const kept = leftLesson && typeof AT !== "undefined" && AT.attempts.some(a => a.aid === leftLesson.aid);
  if (kept) savePend("left");
  else if (saveState().declines && saveDue(saveState())) savePend("again", true);   // 30 days after «Не сейчас» are over
  setTimeout(saveTryPending, 300);
}
