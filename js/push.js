// LT Quest — 🔔 напоминания (task 11б): the player turns reminders on (how often + what time), the server keeps the
// subscription and a snapshot (gas/Code.gs: push-info / push-subscribe / push-state / push-off, sheet «Пуши»).
// Sending is task 11в (an hourly trigger + Firebase Cloud Messaging); here nothing is sent.
// Shown only when: FIREBASE + FCM_VAPID are filled in (js/config.js; empty → no 🔔 anywhere), the server knows push-info
// (an older one answers «unknown path» → no 🔔), and the browser can: Notification + service worker + PushManager;
// iPhone / iPad only from the home-screen icon (in Safari → «works only from the icon»); in-app browsers → no.
// Tests: window.LTQ_FAKE_PUSH = {token: "fake-…"} → no Firebase; permission "default" until asked, then granted;
// {deny: true} → the browser says no; {granted: true} → already allowed (a later visit). The token can change between
// visits → the next start sends the new one (old row replaced).
// Firebase: lazy import() of the pinned ESM build from gstatic, only when turning on / refreshing the token; never in the
// page head, never in sw.js (sw.js shows the push itself — js comments there).
// Where the player meets it:
//  • the «📲 Сохрани сайт» window (js/savesite.js) — block «🔔 Напоминать заниматься?» (tick + how often + time);
//  • its own window (ltq_push): the game is installed (the first start, after the login and «Как играть»), or the save
//    window was answered without the tick → after the next finished lesson; «Позже» → after the 5th lesson or in 30
//    days (not the same day), then every 30 days; «Больше не спрашивать» → never; ✕ / Esc / «Назад» = «Позже»;
//  • «👤 Я» → «🔔 Напоминания»: on / off, how often, time, «Следующее: …», blocked → how to unblock.
// The snapshot (no nick, no lesson texts): tz, the last day of practice, phrases due per day for 30 days, the next
// lesson's title, the streak, «all done». Sent when turning on, at the start (if on) and after a lesson / review.
const PUSH_KEY = "ltq_push", PUSH_SUB = "ltq_pushsub", PUSH_AGAIN_DAYS = 30, PUSH_AGAIN_LESSON = 5;
const FB_VER = "13.4.0", FB_URL = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
const PUSH_FREQS = [["3d", "3 раза в день"], ["1d", "Каждый день"], ["2d", "Через день"], ["2w", "2 раза в неделю"],
                    ["1w", "Раз в неделю"], ["2m", "2 раза в месяц"], ["1m", "Раз в месяц"]];
const PUSH_HOURS = [[9, "Утром, 9:00"], [14, "Днём, 14:00"], [19, "Вечером, 19:00"]];
const PUSH = {server: null, info: null, mode: "", stage: "", busy: false, saving: false, granted: false};   // server: true / false (old) / null (unknown)
const pushFake = () => window.LTQ_FAKE_PUSH || null;
const pushSub = () => store.get(PUSH_SUB, {}) || {};
const pushSubSet = s => store.set(PUSH_SUB, s);
const pushAskState = () => store.get(PUSH_KEY, {}) || {};
const pushAskSet = s => store.set(PUSH_KEY, s);
const pushTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch(e){ return "UTC"; } };

// ---------- can we? ----------
const pushConfigured = () => !!pushFake() || !!(typeof FIREBASE !== "undefined" && FIREBASE.apiKey && FIREBASE.projectId
  && FIREBASE.messagingSenderId && FIREBASE.appId && typeof FCM_VAPID !== "undefined" && FCM_VAPID);
// "ok" | "ios-browser" (iPhone not from the icon) | "no"
function pushEnv(){
  if (!pushConfigured() || !CLOUD_URL) return "no";
  const d = device();
  if (d === "inapp") return "no";
  if (d === "ios" && !installed()) return "ios-browser";
  if (pushFake()) return "ok";
  return "Notification" in window && "serviceWorker" in navigator && "PushManager" in window ? "ok" : "no";
}
// 🔔 is offered at all (the server knows push-info)
const pushShown = () => PUSH.server === true && pushEnv() !== "no";
const pushCan = () => PUSH.server === true && pushEnv() === "ok";
function pushPerm(){
  const f = pushFake();
  if (f) return f.deny ? "denied" : f.granted ? "granted" : "default";
  return typeof Notification !== "undefined" ? Notification.permission : "denied";
}
// ask the browser — ONLY from a tap (the call must start inside the click handler)
function pushAskPerm(){
  const f = pushFake();
  if (f) return Promise.resolve(f.deny ? "denied" : (f.granted = true, "granted"));
  try { return Promise.resolve(Notification.requestPermission()); } catch(e){ return Promise.resolve("default"); }
}
let fbMsg = null;
async function pushFirebase(){
  if (fbMsg) return fbMsg;
  const [app, msg] = await Promise.all([import(FB_URL + "firebase-app.js"), import(FB_URL + "firebase-messaging.js")]);
  if (!(await msg.isSupported())) throw new Error("этот браузер не умеет напоминания");
  const a = app.getApps().length ? app.getApp() : app.initializeApp(FIREBASE);
  return (fbMsg = {msg, m: msg.getMessaging(a)});
}
// the device's FCM token, with OUR service worker (sw.js: the voice cache + push; not firebase-messaging-sw.js)
async function pushToken(){
  const f = pushFake();
  if (f) return f.token;
  const reg = await navigator.serviceWorker.register("sw.js");
  await navigator.serviceWorker.ready;
  const {msg, m} = await pushFirebase();
  const t = await msg.getToken(m, {vapidKey: FCM_VAPID, serviceWorkerRegistration: reg});
  if (!t) throw new Error("нет токена");
  return t;
}

// ---------- the snapshot ----------
function pushSnap(){
  const t = todayKey(), idx = {}, due = Array(30).fill(0);
  for (let i = 0; i < 30; i++) idx[SRS.addDays(t, i)] = i;
  Object.values(SRS.deck).forEach(c => {
    const d = c.next_review; if (!d) return;
    const i = d <= t ? 0 : idx[d];
    if (i != null) due[i]++;
  });
  const st = typeof streakState === "function" ? streakState() : {};
  const days = (progress.sessions || []).map(s => s.day || (s.date ? dayOf(s.date) : "")).filter(Boolean);
  if (st.last) days.push(st.last);
  if (progress.dayGoal && progress.dayGoal.done > 0) days.push(progress.dayGoal.day);
  const L = typeof goalLesson === "function" ? goalLesson() : null;
  const snap = {tz: pushTz(), last: days.sort().pop() || "", due, streak: {count: typeof streakShown === "function" ? streakShown() : 0, last: st.last || ""},
    allDone: !L && !due[0]};
  if (L) snap.next = {title: String(L.pack || "").slice(0, 120)};
  return snap;
}

// ---------- server ----------
async function pushProbe(){
  if (!pushConfigured() || !CLOUD_URL || pushEnv() === "no") return;
  try { PUSH.info = await call("push-info", {fcm: pushSub().fcm || ""}, 8000); PUSH.server = true; }
  catch(e){ if (/unknown path/.test(e.message || "")) PUSH.server = false; }      // no network → the last answer stays
  pushProfileBtn();
}
async function pushSubscribe(fcm, freq, hour){
  const s = pushSub();
  const r = await call("push-subscribe", {fcm, old: s.fcm && s.fcm !== fcm ? s.fcm : "", freq, hour, tz: pushTz(), snap: pushSnap()});
  pushSubSet({on: 1, fcm, freq: r.freq, hour: r.hour, next: r.next, at: Date.now()});
  return r;
}
let pushLastSnap = "";
async function pushSendState(force){
  const s = pushSub();
  if (!s.on || !s.fcm || PUSH.server !== true) return;
  const snap = pushSnap(), key = JSON.stringify(snap);
  if (!force && key === pushLastSnap) return;
  pushLastSnap = key;
  try {
    const r = await call("push-state", {fcm: s.fcm, snap});
    if (r.missing) await pushSubscribe(s.fcm, s.freq, s.hour);     // the row is gone (sheet cleaned) → subscribe again
    else pushSubSet({...pushSub(), next: r.next, freq: r.freq, hour: r.hour});
  } catch(e){ pushLastSnap = ""; }
}
// «Выйти»: the row loses the nick (AUTH is already null → the request goes without the login token)
function pushLogout(){ pushLastSnap = ""; return pushSendState(true); }
// turn on (from a tap): permission → token → server. Returns {ok, next} or {err: "denied" | "dismissed" | "fail", msg}
// onGranted: called right after the browser allowed — the UI shows the loading state for the ~10 s registration.
// B13: the token (service worker, Firebase from gstatic, getToken) has no time limit of its own → token + server get
// PUSH_WAIT_MS together, then «⚠️ … нет ответа» (the loading and the lock end). If it still succeeds later, the
// reminders ARE on (the server has the row) → a toast «✅ … всё-таки включились» corrects the ⚠️ (and «👤 Я» redraws).
const PUSH_WAIT_MS = 30000;
async function pushEnable(freq, hour, onGranted){
  const perm = await pushAskPerm().catch(() => "default");
  if (perm !== "granted") return {err: perm === "denied" ? "denied" : "dismissed"};
  if (onGranted) onGranted();
  const work = (async () => { const r = await pushSubscribe(await pushToken(), freq, hour); pushProfileBtn(); return {ok: 1, next: r.next}; })()
    .catch(e => ({err: "fail", msg: e.message || String(e)}));
  const r = await Promise.race([work, new Promise(res => setTimeout(res, window.LTQ_PUSH_WAIT_MS || PUSH_WAIT_MS, null))]);
  if (r) return r;
  work.then(x => {
    if (!x.ok) return;
    toast(`✅ Напоминания всё-таки включились. Следующее — ${pushWhen(x.next, "в")}.`, {ms: 6000});
    if (PUSH.mode === "settings" && !PUSH.busy && !$("#pushSheet").classList.contains("hidden")) pushDraw();
    const m = pushSaveLine();   // the save window still says «⚠️ … нет ответа» → the line turns ✅ too
    if (m && /нет ответа/.test(m.textContent)) m.innerHTML = pushResultText(x);
  });
  return {err: "fail", msg: "нет ответа"};
}
async function pushDisable(){
  const s = pushSub();
  if (s.fcm) await call("push-off", {fcm: s.fcm});
  pushSubSet({...s, on: 0});
}
// what the player reads after a try
function pushResultText(r){
  if (r.ok) return `✅ Напоминания включены. Следующее — ${pushWhen(r.next, "в")}.`;
  if (r.err === "denied") return "🚫 Уведомления заблокированы в браузере. Как разрешить — «👤 Я» → «🔔 Напоминания».";
  if (r.err === "dismissed") return "🔔 Напоминания не включены — браузер не получил разрешения. Включить можно в «👤 Я» → «🔔 Напоминания».";
  return "⚠️ Не получилось включить напоминания: " + esc(r.msg || "");
}
// «завтра в 19:00» / «сегодня около 19:00» / «12 декабря в 9:00»
function pushWhen(ms, word = "около"){
  if (!ms) return "";
  const d = new Date(ms), t = todayKey(), day = dayOf(ms);
  const hm = d.toLocaleTimeString("ru-RU", {hour: "numeric", minute: "2-digit"});
  const when = day === t ? "сегодня" : day === SRS.addDays(t, 1) ? "завтра" : fmtDay(ms);
  return `${when} ${word} ${hm}`;
}

// ---------- the picker (how often + what time) ----------
function pushDefaults(){
  const s = pushSub(), a = PUSH.info && (PUSH.info.mine || PUSH.info.acct);
  return {freq: s.freq || (a && a.freq) || "1d", hour: s.hour || (a && a.hour) || 19};
}
function pushPickHtml(id, freq, hour){
  const hours = [...PUSH_HOURS];
  for (let h = 8; h <= 21; h++) if (!PUSH_HOURS.some(x => x[0] === h)) hours.push([h, h + ":00"]);
  return `<div class="push-pick" id="${id}">
    <label class="push-field"><span>Как часто</span><select class="btn ghost small" data-pf>${PUSH_FREQS.map(([v, t]) => `<option value="${v}"${v === freq ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="push-field" data-phw><span>Во сколько</span><select class="btn ghost small" data-ph>${hours.map(([v, t]) => `<option value="${v}"${v === +hour ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <div class="push-field push-3d muted" data-p3>в 9:00, 14:00 и 19:00</div></div>`;
}
function pushPickWire(root, onChange){
  const f = root.querySelector("[data-pf]"), h = root.querySelector("[data-ph]");
  const sync = () => { const three = f.value === "3d"; root.querySelector("[data-phw]").classList.toggle("hidden", three); root.querySelector("[data-p3]").classList.toggle("hidden", !three); };
  f.onchange = () => { sync(); if (onChange) onChange(); };
  h.onchange = () => { if (onChange) onChange(); };
  sync();
}
const pushPickRead = root => ({freq: root.querySelector("[data-pf]").value, hour: +root.querySelector("[data-ph]").value});

// ---------- inside «📲 Сохрани сайт» (js/savesite.js) ----------
// the block under the question; "" when 🔔 is not offered / already on
function pushSaveBlock(){
  if (!pushShown() || pushSub().on || (pushEnv() === "ok" && pushPerm() === "denied")) return "";
  if (pushEnv() === "ios-browser") return `<div class="push-block push-ios">🔔 На iPhone напоминания работают только со значка на экране «Домой».</div>`;
  // seen = asked about 🔔 today (no own window the same day); without the tick → own window after the next lesson
  const p = pushAskState(), now = Date.now(); p.blockSeen = lessonsDone(); p.blockAt = now;
  // a repeat (🔔 was already declined once): the block itself is this time's question — not ticked = «Позже» again
  // (next in 30 days, no toast); a tick + «Включить» makes it moot
  if (p.declines){ p.declines++; p.noAt = now; p.nextAt = now + PUSH_AGAIN_DAYS * DAY; p.afterLesson = 0; }
  pushAskSet(p);
  const d = pushDefaults();
  return `<div class="push-block"><label class="save-never push-tick"><input type="checkbox" id="savePush"><span>🔔 Напоминать заниматься?</span></label>
    <div class="hidden" id="savePushWrap">${pushPickHtml("savePushPick", d.freq, d.hour)}</div></div>`;
}
function pushSaveWire(){
  const t = document.getElementById("savePush");
  if (!t) return;
  pushPickWire($("#savePushPick"));
  t.onchange = () => $("#savePushWrap").classList.toggle("hidden", !t.checked);
}
const pushSaveTicked = () => { const t = document.getElementById("savePush"); return !!(t && t.checked); };
// the save window's main / «Не сейчас» button with 🔔 ticked: permission from THIS tap. B13: from the browser's «разрешить»
// to the result the loading is on the screen — the line #savePushMsg when the window still shows it (the guide, the
// install step), else a ⏳ toast (the window was closed: «Не сейчас», «Готово», «📲 Установить»); the result goes the same way
const PUSH_SPIN = `<span class="ld"><i class="spin"></i>🔔 Включаю напоминания…</span>`;
let pushSaveWait = null;
const pushSaveLine = () => { const m = document.getElementById("savePushMsg"); return m && !$("#saveSheet").classList.contains("hidden") ? m : null; };
// show the loading where the player looks now (called after «разрешить» and again when the save window changes / closes)
function pushSaveShow(){
  if (!PUSH.saving || !PUSH.granted) return;
  const m = pushSaveLine();
  if (m){ m.innerHTML = PUSH_SPIN; m.classList.remove("hidden"); if (pushSaveWait){ toastClose(pushSaveWait); pushSaveWait = null; } }
  else if (!pushSaveWait || !pushSaveWait.isConnected) pushSaveWait = toast(PUSH_SPIN, {kind: "wait", keep: true});
}
function pushFromSave(){
  const {freq, hour} = pushPickRead($("#savePushPick"));
  PUSH.saving = true; PUSH.granted = false;
  return pushEnable(freq, hour, () => { PUSH.granted = true; pushSaveShow(); }).then(r => {
    PUSH.saving = false; PUSH.granted = false;
    if (pushSaveWait){ toastClose(pushSaveWait); pushSaveWait = null; }
    const m = pushSaveLine();
    if (m){ m.innerHTML = pushResultText(r); m.classList.remove("hidden"); }
    else toast(pushResultText(r), {ms: 5000});
    return r;
  });
}

// ---------- its own window (ask) + «👤 Я» (settings) ----------
function pushAskAllowed(){
  if (window.LTQ_QUIET_POPUPS || !pushCan()) return false;
  const p = pushAskState(), now = Date.now();
  if (pushSub().on || p.never || pushPerm() === "denied") return false;   // blocked: only «👤 Я» says how to unblock
  if ([p.shownAt, p.blockAt].some(t => t && dayOf(now) === dayOf(t))) return false;   // own window / save-window block today
  if (!p.declines) return true;
  if (p.nextAt && now >= p.nextAt) return true;
  return !!p.afterLesson && lessonsDone() >= p.afterLesson && dayOf(now) !== dayOf(p.noAt || 0);
}
const pushFree = () => typeof saveFree === "function" ? saveFree() : document.body.dataset.screen === "home" && !document.querySelector(".sheet:not(.hidden)");
// why: "start" (installed, the first start) | "lesson" (after a finished lesson) | "again" (the time after «Позже» has come)
function pushPend(why){ if (!pushCan()) return; const p = pushAskState(); if (!p.never){ p.pending = why; p.pendingAt = Date.now(); pushAskSet(p); } }
function pushTryPending(){
  const p = pushAskState();
  if (!p.pending) return;
  if (Date.now() - (p.pendingAt || 0) > 7 * DAY || !pushAskAllowed()
      || (p.pending === "lesson" && !p.declines && p.blockSeen != null && lessonsDone() <= p.blockSeen)){   // the save window just asked
    delete p.pending; pushAskSet(p); return;
  }
  if (!pushFree()) return;
  // «📲 Сохрани сайт» goes first (it carries the 🔔 block): wait while its reason is waiting
  const sp = store.get(SAVE_KEY, {});
  if (sp.pending && typeof saveAllowed === "function" && saveAllowed()) return;
  const why = p.pending; delete p.pending; pushAskSet(p); openPush("ask", why);
}
setInterval(() => { if (pushAskState().pending) pushTryPending(); }, 2000);
function pushNextText(){
  const p = pushAskState(), at = fmtDay(Date.now() + PUSH_AGAIN_DAYS * DAY);
  return !p.declines && lessonsDone() < PUSH_AGAIN_LESSON ? `«Позже» — спросим ещё раз после ${PUSH_AGAIN_LESSON}-го урока или ${at}.`
    : `«Позже» — спросим снова через месяц, ${at}.`;
}
function openPush(mode, why){
  PUSH.mode = mode;
  if (mode === "ask"){ const p = pushAskState(); p.shownAt = Date.now(); pushAskSet(p); }
  pushDraw(why);
  $("#pushSheet").classList.remove("hidden");
  setTimeout(() => { const b = $("#pushActs .btn"); if (b) b.focus(); }, 50);
}
const PUSH_WHAT = `<p>Пришлём короткое напоминание: какие слова пора повторить или какой урок следующий.</p>`;
function pushDraw(why){
  const s = pushSub(), d = pushDefaults(), env = pushEnv(), perm = env === "ok" ? pushPerm() : "";
  PUSH.stage = "";
  if (PUSH.mode === "ask"){
    $("#pushTitle").textContent = why === "start" ? "🔔 Включить напоминания?" : "🔔 Напоминать заниматься?";
    $("#pushBody").innerHTML = PUSH_WHAT + pushPickHtml("pushPick", d.freq, d.hour);
    $("#pushActs").innerHTML = `<button class="btn" id="pushOn" type="button">🔔 Включить</button><button class="btn ghost" id="pushLater" type="button">Позже</button>
      <div class="save-later"><p class="muted" id="pushNext">${pushNextText()}</p>
      <label class="save-never"><input type="checkbox" id="pushNever"><span>Больше не спрашивать <span class="muted">(включить можно в «👤 Я»)</span></span></label></div>`;
    $("#pushNever").onchange = e => { $("#pushLater").textContent = e.target.checked ? "Закрыть" : "Позже"; $("#pushNext").classList.toggle("hidden", e.target.checked); };
    $("#pushLater").onclick = () => $("#pushNever").checked ? pushNeverAsk() : pushLater();
    PUSH.stage = "ask";
  } else {
    $("#pushTitle").textContent = "🔔 Напоминания";
    if (env === "ios-browser"){
      $("#pushBody").innerHTML = `<p>На iPhone напоминания работают только со значка на экране «Домой».</p>
        <ol><li>Внизу Safari нажми <b>Поделиться</b> <span aria-hidden="true">⬆️</span> → <b>«На экран „Домой“»</b>.</li><li>Открой игру со значка и включи напоминания там.</li></ol>`;
      $("#pushActs").innerHTML = `<button class="btn" id="pushDone" type="button">Понятно</button>`;
    } else if (perm === "denied"){
      $("#pushBody").innerHTML = pushBlockedHtml();
      $("#pushActs").innerHTML = `<button class="btn" id="pushDone" type="button">Понятно</button>`;
    } else if (s.on){
      $("#pushBody").innerHTML = `<p class="push-status">✅ Напоминания включены.<br><span class="muted" id="pushNextAt">${s.next ? "Следующее: " + pushWhen(s.next) : ""}</span></p>`
        + pushPickHtml("pushPick", s.freq || d.freq, s.hour || d.hour);
      $("#pushActs").innerHTML = `<button class="btn" id="pushDone" type="button">Готово</button><button class="btn ghost" id="pushOff" type="button">🔕 Выключить</button>
        <p class="muted push-saved" id="pushSaved" aria-live="polite"></p>`;
      $("#pushOff").onclick = () => pushBusy($("#pushOff"), async () => {
        try { await pushDisable(); toast("🔕 Напоминания выключены."); pushDraw(); pushProfileBtn(); }
        catch(e){ toast("⚠️ Не получилось выключить: " + esc(e.message)); }
      });
    } else {
      $("#pushBody").innerHTML = PUSH_WHAT + pushPickHtml("pushPick", d.freq, d.hour);
      $("#pushActs").innerHTML = `<button class="btn" id="pushOn" type="button">🔔 Включить</button><button class="btn ghost" id="pushDone" type="button">Закрыть</button>`;
    }
  }
  const pick = document.getElementById("pushPick");
  const done = document.getElementById("pushDone");
  if (pick) pushPickWire(pick, s.on ? pushSaveChange : null);          // on: a change is saved right away
  if (done) done.onclick = closePush;
  const on = document.getElementById("pushOn");
  if (on) on.onclick = () => pushTurnOn(on);
}
function pushBlockedHtml(){
  const d = device();
  const how = d === "ios" ? `<ol><li>Открой <b>Настройки</b> iPhone → <b>Уведомления</b>.</li><li>Найди <b>LT Quest</b> и включи <b>«Допуск уведомлений»</b>.</li></ol>`
    : installed() ? `<ol><li>Долго нажми на значок игры → <b>ⓘ О приложении</b>.</li><li><b>Уведомления</b> → включи.</li></ol>`
    : `<ol><li>Нажми значок <b>🔒</b> (или <b>ⓘ</b>) слева от адреса сайта.</li><li><b>Уведомления</b> → <b>«Разрешить»</b>.</li><li>Обнови страницу и включи здесь снова.</li></ol>`;
  return `<p>🚫 Уведомления для игры заблокированы в браузере — напоминания не придут.</p>${how}`;
}
async function pushBusy(btn, fn){
  if (PUSH.busy) return;
  PUSH.busy = true; btn.disabled = true;
  try { await fn(); } finally { PUSH.busy = false; if (btn.isConnected) btn.disabled = false; }
}
// B13: from the browser's «разрешить» to the result the 🔔 button itself shows the loading (spinner + «Включаю…»), and
// «Позже» / ✕ / the tick / the picker are locked (a «Позже» now would count a decline and then say «✅ включены»)
function pushWinBusy(on){
  const btn = document.getElementById("pushOn");
  if (btn){
    if (on){ if (btn._label == null) btn._label = btn.innerHTML; btn.innerHTML = `<span class="ld" id="pushBusyLine"><i class="spin"></i>Включаю напоминания…</span>`; }
    else if (btn._label != null){ btn.innerHTML = btn._label; btn._label = null; }
    btn.classList.toggle("busy", on);
  }
  document.querySelectorAll("#pushLater, #pushNever, #pushClose, #pushDone, #pushPick select").forEach(x => x.disabled = on);
}
// «🔔 Включить» (own window / «👤 Я»): the permission request starts right in this tap
function pushTurnOn(btn){
  const pick = pushPickRead($("#pushPick")), wasAsk = PUSH.mode === "ask";
  // first: the browser's question, from this tap; after «разрешаю» the button shows loading for the ~10 s registration
  const run = pushEnable(pick.freq, pick.hour, () => pushWinBusy(true));
  pushBusy(btn, async () => {
    let r;
    try { r = await run; } finally { pushWinBusy(false); }
    if (r.ok){ toast(pushResultText(r), {ms: 4000}); if (wasAsk) closePush(); else pushDraw(); }
    else if (r.err === "denied" && !wasAsk) pushDraw();          // → «how to unblock»
    else { toast(pushResultText(r), {ms: 5000}); if (wasAsk) closePush(); }
  });
}
// «👤 Я», reminders on: a new frequency / time is saved at once — «✓ Сохранено» right away (no waiting for the server,
// ~1–2 s); the request goes in the background, its answer only fills «Следующее». Failed → toast + the window shows the
// last saved choice again (the local copy changes only on the server's «ok», in pushSubscribe)
let pushSaveSeq = 0;
async function pushSaveChange(){
  const s = pushSub(), p = pushPickRead($("#pushPick")), seq = ++pushSaveSeq;
  const msg = document.getElementById("pushSaved"), at = document.getElementById("pushNextAt");
  if (msg) msg.textContent = "✓ Сохранено";
  if (at) at.textContent = "Следующее: считаю…";
  try {
    const r = await pushSubscribe(s.fcm, p.freq, p.hour);
    if (seq !== pushSaveSeq) return;                                  // a newer change is on its way
    const a = document.getElementById("pushNextAt");
    if (a) a.textContent = "Следующее: " + pushWhen(r.next);
  } catch(e){
    if (seq !== pushSaveSeq) return;
    toast("⚠️ Не сохранилось: " + esc(e.message));
    if (document.getElementById("pushNextAt") && PUSH.mode !== "ask") pushDraw();   // window still open → back to the saved choice
  }
}
// «Позже» / ✕ / Esc on the question (the first time: the 5th lesson or 30 days)
function pushLater(){
  if (PUSH.busy) return;                                             // turning on right now: wait for the result
  const p = pushAskState(), now = Date.now();
  p.declines = (p.declines || 0) + 1; p.noAt = now; p.nextAt = now + PUSH_AGAIN_DAYS * DAY;
  p.afterLesson = p.declines === 1 && lessonsDone() < PUSH_AGAIN_LESSON ? PUSH_AGAIN_LESSON : 0;
  pushAskSet(p); closePush();
  if (p.declines === 1) toast("👌 Хорошо. Включить можно в «👤 Я» → «🔔 Напоминания».", {ms: 4000});
}
function pushNeverAsk(){
  if (PUSH.busy) return;
  const p = pushAskState(); p.never = 1; p.noAt = Date.now(); pushAskSet(p); closePush();
  toast("👌 Хорошо, больше не спросим. Включить можно в «👤 Я» → «🔔 Напоминания».", {ms: 4000});
}
function closePush(){ $("#pushSheet").classList.add("hidden"); PUSH.stage = ""; PUSH.mode = ""; }
// ✕ / Esc / a tap outside / the system «Назад» (js/nav.js): on the question = «Позже» (with the tick = never)
function dismissPush(){
  if (PUSH.busy) return;                                             // ✕ / Esc / «Назад» while turning on
  if (PUSH.stage === "ask"){ const nv = $("#pushNever"); if (nv && nv.checked) pushNeverAsk(); else pushLater(); }
  else closePush();
}
$("#pushClose").onclick = dismissPush;
$("#pushSheet").onclick = e => { if (e.target.id === "pushSheet") dismissPush(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#pushSheet").classList.contains("hidden")) dismissPush(); });
// «👤 Я» → «🔔 Напоминания» (hidden when 🔔 is not offered)
function pushProfileBtn(){
  const b = document.getElementById("pushBtn");
  if (!b) return;
  b.classList.toggle("hidden", !pushShown());
  b.textContent = pushSub().on ? "🔔 Напоминания: вкл" : "🔔 Напоминания";
  b.onclick = () => openPush("settings");
}

// ---------- start + after a lesson ----------
// called at the end of init(): ask the server once, refresh the token (permission taken back → off), send the snapshot
async function pushStart(){
  await pushProbe();                                // every start: another account → its own settings (acct)
  if (PUSH.server !== true) return;
  const s = pushSub();
  if (s.on && pushEnv() === "ok"){
    if (pushPerm() !== "granted"){ try { await pushDisable(); } catch(e){ pushSubSet({...pushSub(), on: 0}); } pushProfileBtn(); }
    else {
      let t = s.fcm;
      try { t = await pushToken(); } catch(e){}
      if (t && t !== s.fcm){ try { await pushSubscribe(t, s.freq, s.hour); pushLastSnap = ""; } catch(e){} }
      else await pushSendState(true);
    }
  }
  const p = pushAskState();
  if (!pushSub().on && !p.never){
    if (!p.declines && !p.shownAt && installed()) pushPend("start");          // installed: ask on the first start
    else if (p.declines && pushAskAllowed()) pushPend("again");
  }
  setTimeout(pushTryPending, 900);
}
(function(){
  let last = document.body.dataset.screen, t = 0;
  new MutationObserver(() => {
    const now = document.body.dataset.screen;
    if (now === last) return;
    const was = last; last = now;
    if (now === "done" && !pushSub().on){
      const p = pushAskState();
      if (!p.declines) pushPend("lesson"); else if (pushAskAllowed()) pushPend("again");
    }
    if (now === "home"){
      if (was === "done" || was === "play"){ clearTimeout(t); t = setTimeout(() => pushSendState(), 1500); }   // after a lesson / review
      setTimeout(pushTryPending, 1500);
    }
  }).observe(document.body, {attributes: true, attributeFilter: ["data-screen"]});
})();
// sw.js: a tap on a reminder in an open tab → this tab, the right place («✨ Создай новый урок» → «➕ Новый»)
if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => {
  const d = e.data || {};
  if (d.ltq !== "open" || document.body.dataset.screen !== "home") return;
  const b = document.querySelector(`#tabs button[data-tab="${d.tab === "add" ? "add" : "lessons"}"]`);
  if (b) b.click();
});
