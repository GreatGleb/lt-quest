// LT Quest — «📲 Сохрани сайт» (decision 5): ask to bookmark / put the site on the home screen so the player comes back.
// When: after the first finished lesson (back on the home page), and when the player comes back after leaving in the
// middle of a lesson (the tab was closed / the browser killed it: a new visit finds the lesson mark of the last one, and
// its attempt is kept). Never: in a lesson / on the results, over an open window, when already installed
// (display-mode: standalone), on the test site unless mksite --popups (window.LTQ_QUIET_POPUPS).
// How often (answer 8): not more than once in 7 days; after «Да» never again; after «Нет» not before 30 days.
// «Да» → a guide for this device: Android — «📲 Установить» (beforeinstallprompt) or ⋮ → «Добавить на главный экран»;
// iPhone / iPad — Поделиться → «На экран „Домой“»; a PC — Ctrl+D / ⌘+D; Telegram / Instagram in-app browser — «open it in
// the browser» first. A guest: progress lives in this browser only → offer an account (answer 7), not force it.
// «Нет» → «Почему?» (several) + «Что сделать лучше?» → the sheet «Отказы» (gas/Code.gs, path decline; an older server
// answers «unknown path» → nothing is shown, the answer is just dropped).
const SAVE_KEY = "ltq_save", SAVE_LESSON = "ltq_inlesson", DAY = 864e5;
const DECLINE_OPTIONS = ["Не понял, как это сделать", "Сохраню потом сам", "Уже есть закладка", "Не буду сюда возвращаться", "Игра не понравилась", "Другое"];
let saveWhy = "", installEvt = null;
// the lesson mark of the LAST visit: still there = that visit ended inside a lesson (not by ✕ / the results).
// A live lesson keeps its mark fresh (every 30 s): a FRESH mark is another open tab, not a visit that ended.
const MARK_STALE = 2 * 60 * 1000;
const leftLesson = (() => { const m = store.get(SAVE_LESSON, null); if (!m || Date.now() - (m.at || 0) < MARK_STALE) return null; store.set(SAVE_LESSON, null); return m; })();
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });
addEventListener("appinstalled", () => { const s = store.get(SAVE_KEY, {}); s.yes = 1; store.set(SAVE_KEY, s); installEvt = null; });

const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ua = navigator.userAgent || "";
const device = () => /Telegram|FBAN|FBAV|Instagram|Line\/|; wv\)/.test(ua) ? "inapp"
  : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios"
  : /Android/.test(ua) ? "android" : "pc";
function saveAllowed(){
  if (window.LTQ_QUIET_POPUPS || installed()) return false;
  const s = store.get(SAVE_KEY, {}), now = Date.now();
  if (s.yes) return false;                                        // «Да» → never again
  if (s.noAt && now - s.noAt < 30 * DAY) return false;           // «Нет» → not before 30 days
  if (s.shownAt && now - s.shownAt < 7 * DAY) return false;      // at most once in 7 days
  return true;
}
const saveFree = () => document.body.dataset.screen === "home" && !document.querySelector(".sheet:not(.hidden), .wpop.open");
// a reason waits in ltq_save.pending until a free home page (the results → «Ещё раз», a closed tab, the next lesson…)
function savePend(why){ const s = store.get(SAVE_KEY, {}); if (!s.yes && !s.pending){ s.pending = why; s.pendingAt = Date.now(); store.set(SAVE_KEY, s); } }
function saveTryPending(){
  const s = store.get(SAVE_KEY, {});
  if (s.pending && Date.now() - (s.pendingAt || 0) > 7 * DAY){ delete s.pending; store.set(SAVE_KEY, s); return; }   // a week later it is stale
  if (!s.pending || !saveAllowed() || !saveFree()) return;
  const why = s.pending; delete s.pending; store.set(SAVE_KEY, s); openSave(why);
}
// why: "first" — the first lesson is done; "left" — came back after leaving in the middle of a lesson
function saveSiteMaybe(why){
  if (!saveAllowed()) return false;
  if (!saveFree()){ setTimeout(() => { if (saveFree() && saveAllowed()) openSave(why); }, 1500); return false; }
  openSave(why); return true;
}
function openSave(why){
  saveWhy = why;
  const s = store.get(SAVE_KEY, {}); s.shownAt = Date.now(); store.set(SAVE_KEY, s);
  $("#saveTitle").textContent = why === "left" ? "👋 С возвращением!" : "📲 Сохрани сайт";
  $("#saveBody").innerHTML = `<p>${why === "left" ? "В прошлый раз ты вышел посреди урока — сохрани сайт, чтобы легко вернуться и продолжить."
    : "Первый урок пройден! Сохрани сайт, чтобы легко вернуться завтра."}</p>`;
  $("#saveActs").innerHTML = `<button class="btn" id="saveYes" type="button">Да, покажи как</button><button class="btn ghost" id="saveNo" type="button">Нет</button>`;
  $("#saveYes").onclick = saveGuide; $("#saveNo").onclick = saveSurvey;
  $("#saveSheet").classList.remove("hidden");
  setTimeout(() => $("#saveYes").focus(), 50);
}
function closeSave(){ $("#saveSheet").classList.add("hidden"); }
function saveGuide(){
  const s = store.get(SAVE_KEY, {}); s.yes = 1; store.set(SAVE_KEY, s);
  const d = device();
  const how = {
    inapp: `<p>Ты открыл игру внутри приложения (Telegram, Instagram…) — здесь сайт не сохранить.</p>
      <ol><li>Нажми <b>⋯</b> или <b>⋮</b> вверху.</li><li>Выбери <b>«Открыть в браузере»</b>.</li><li>Там открой это окно снова: «👤 Я» → «📲 Сохранить сайт».</li></ol>`,
    ios: `<ol><li>Внизу Safari нажми <b>Поделиться</b> <span aria-hidden="true">⬆️</span>.</li><li>Выбери <b>«На экран „Домой“»</b> → «Добавить».</li></ol>
      <p class="muted">Значок на экране «Домой» — отдельная память: без аккаунта прогресс из браузера туда не перейдёт.</p>`,
    android: installEvt ? `<p>Нажми кнопку — значок игры появится на экране телефона.</p>`
      : `<ol><li>В Chrome нажми <b>⋮</b> вверху справа.</li><li>Выбери <b>«Добавить на главный экран»</b> (или «Установить приложение»).</li></ol>`,
    pc: `<p>Нажми <b>${/Mac/.test(navigator.platform || ua) ? "⌘ + D" : "Ctrl + D"}</b> — сайт сохранится в закладки.</p>${installEvt ? `<p>Или установи игру как приложение — кнопкой ниже.</p>` : ""}`
  }[d];
  const guest = !AUTH ? `<div class="save-guest"><p>👤 Ты играешь как гость — прогресс хранится только в этом браузере. Создай аккаунт, чтобы не потерять его.</p>
      ${CLOUD_URL ? `<button class="btn ghost small" id="saveAcc" type="button">Создать аккаунт</button>` : ""}</div>` : "";
  $("#saveTitle").textContent = "📲 Как сохранить сайт";
  $("#saveBody").innerHTML = how + guest + `<p class="muted" style="font-size:13px">Без интернета игра не откроется — нужна сеть.</p>`;
  $("#saveActs").innerHTML = (installEvt && d !== "inapp" && d !== "ios" ? `<button class="btn" id="saveInstall" type="button">📲 Установить</button>` : "")
    + `<button class="btn ${installEvt && d !== "inapp" && d !== "ios" ? "ghost" : ""}" id="saveDone" type="button">Готово</button>`;
  $("#saveDone").onclick = closeSave;
  const i = $("#saveInstall");
  if (i) i.onclick = async () => { const e = installEvt; installEvt = null; try { e.prompt(); await e.userChoice; } catch(err){} closeSave(); };
  const a = $("#saveAcc");
  if (a) a.onclick = () => { closeSave(); store.set("ltq_guest", false); showAuth(); };
}
function saveSurvey(){
  const s = store.get(SAVE_KEY, {}); s.noAt = Date.now(); store.set(SAVE_KEY, s);
  $("#saveTitle").textContent = "Почему не хочешь сохранить?";
  $("#saveBody").innerHTML = `<p class="muted" style="margin-top:0">Можно выбрать несколько — это поможет сделать игру лучше.</p>
    <div class="save-opts">${DECLINE_OPTIONS.map((o, i) => `<label class="save-opt"><input type="checkbox" value="${esc(o)}" data-o="${i}"> ${esc(o)}</label>`).join("")}</div>
    <div class="task" style="margin:12px 0 6px">Что сделать лучше?</div>
    <textarea id="saveBetter" maxlength="1000" rows="3" placeholder="по желанию"></textarea><div class="muted" id="saveMsg" style="min-height:20px"></div>`;
  $("#saveActs").innerHTML = `<button class="btn" id="saveSend" type="button">Отправить</button><button class="btn ghost" id="saveLater" type="button">Не сейчас</button>`;
  $("#saveLater").onclick = () => { $("#saveBetter").value = ""; closeSave(); };
  $("#saveSend").onclick = async () => {
    const why = [...document.querySelectorAll("#saveSheet .save-opt input:checked")].map(x => x.value), better = $("#saveBetter").value.trim();
    if (!why.length && !better){ $("#saveMsg").textContent = "Отметь причину или напиши пару слов — или нажми «Не сейчас»."; return; }
    $("#saveBetter").value = ""; closeSave();
    if (!CLOUD_URL) return;
    const body = {why, better, from: saveWhy, device: device()};
    if (!AUTH) body.guest = guestCode();
    try { await call("decline", body); toast("🙏 Спасибо! Ответ отправлен."); }
    catch(e){ if (!/unknown path/.test(e.message || "")) toast("⚠️ Не отправилось: " + esc(e.message)); }
  };
}
$("#saveClose").onclick = closeSave;
$("#saveSheet").onclick = e => { if (e.target.id === "saveSheet") closeSave(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#saveSheet").classList.contains("hidden")) closeSave(); });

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
  setTimeout(saveTryPending, 300);
}
