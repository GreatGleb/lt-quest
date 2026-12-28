// LT Quest — start-up (init) and accounts

// ---------- start-up ----------
// the status line of a guest on home (#banner); drawn again when the interface language changes
function guestBanner(){
  banner(CLOUD_URL ? t("core.auth.tyIgraeshKakGost") : t("core.auth.progressHranitsyaTolkoEtom"));
  const tl = $("#toLogin"); if (tl) tl.onclick = e => { e.preventDefault(); store.set("ltq_guest", false); showAuth(true); };
}
onUiLang(() => { if (!CLOUD && !$("#banner").classList.contains("hidden")) guestBanner(); });
async function init(){
  banner("");
  goalHold = true;                     // day goal: only once the SRS cards are loaded / seeded (below)
  if (CLOUD_URL && !AUTH && !store.get("ltq_guest", false)) return showAuth();
  CLOUD = !!(CLOUD_URL && AUTH);
  await contentSync();                 // Я6: the site's own lessons of this course + interface language (js/content.js)
  $("#mePill").classList.toggle("hidden", !AUTH);
  $("#meNick").textContent = AUTH ? AUTH.nick : "";
  progress = emptyProgress(); AT = loadAttempts(null); lastInput = ""; lessons = []; ADMIN = false; ARCH = {};
  SRS.load([]); let srsServer = false;
  if (CLOUD){
    show("home"); $("#packList").innerHTML = "";
    try {
      const s = await withLoader($("#packList"), t("core.auth.zagruzhayuUrokiProgress"), () => call("state"));
      lessons = s.lessons || []; AT = loadAttempts(s.session); lastInput = s.lastInput || "";
      ADMIN = !!(s.me && s.me.admin);
      setArchived(s.archived);               // started / finished lessons their author hid or deleted (js/lessons.js)
      if (s.progress) progress = {...progress, ...s.progress};
      SRS.load(s.srs || []); srsServer = Array.isArray(s.srs); srsLoadedAt = Date.now(); srsDay = SRS.dayKey();
    } catch(e){
      if (e.player) return;                  // another player signed in (or this one left) meanwhile: that init() goes on
      if (!AUTH) return init();
      if (!staleQuiet(e)) toast(t("core.auth.udalosZagruzit", {message: esc(e.message)}));
    }
  } else {
    // i18n-ignore: author:"я" is the stored author of a guest lesson (data: js/lessons.js compares it), not a text
    lessons = store.get(ckey("ltq_packs"), []).map(l => normPack(l, {course: CURRENT_COURSE})).filter(l => !l.remote).map(l => l.id ? l : {...l, id:"g"+Math.random().toString(36).slice(2,9), author:"я", ...assessLevel(l.sentences)});
    // 🌐 published lessons of the shared base (no account needed); offline → only the own ones, no error
    if (CLOUD_URL){
      show("home"); $("#packList").innerHTML = `<span class="ld"><i class="spin"></i>${t("core.auth.zagruzhayuObschieUroki")}</span>`;
      let pub = []; try { pub = (await call("lessons", {}, 8000)).lessons || []; } catch(e){}
      if (CLOUD) return;                     // signed in meanwhile: the guest's progress must not land in the account
      lessons.push(...pub.map(l => ({...l, remote: true})));
    }
    progress = {...progress, ...normProgress(store.get(ckey("ltq_progress"), {}))};
    SRS.load(store.get(ckey("ltq_srs"), {})); srsServer = true;
    lastInput = store.get(ckey("ltq_last"), ""); AT = loadAttempts(store.get(ckey("ltq_session"), null));
    if (CLOUD_URL) await guestArchived();
    guestBanner();
  }
  if (CLOUD) goalMergeLocal();          // goal / streak answers not on the server yet (js/streak.js)
  xp = progress.xp||0; $("#xp").textContent = xp;
  if (typeof actRestore === "function" && actRestore() && CLOUD) saveProgress();   // ⏱ time counted here, not saved yet
  reportMigrate();                      // B10: old attempts of a player from before the day log count as sent (js/report.js)
  renderHome();
  // SRS: cards for the phrases of past lessons that have none (only when the server keeps the «SRS» sheet);
  // cards without a translation copy it from progress.sentences (read only) — for phrases whose lesson is gone
  const seeded = srsServer && SRS.seed(progress, lostPhrases());
  const filled = srsServer && SRS.fillNt(tg => ((progress.sentences || {})[tg] || {}).nt);
  if (seeded) renderDue();
  goalHold = false; renderGoal();
  if ((seeded || filled) && CLOUD) saveProgress();
  if (typeof renderCourseFlag === "function") renderCourseFlag();    // Я6: the logo flag = the course (only with more than one course)
  if (typeof courseAsk === "function") courseAsk();                  // Я6: first visit with several courses: «Какой язык учишь?»
  if (typeof introMaybe === "function") introMaybe();      // 🎓 the first visit: how to play (js/intro.js)
  if (typeof saveSiteStart === "function") saveSiteStart(); // 📲 back after leaving in the middle of a lesson (js/savesite.js)
  if (typeof pushStart === "function") pushStart();         // 🔔 server knows reminders? token + snapshot (js/push.js)
}

// ---------- 🔁 the SRS deck, fresh on coming back (2026-12-14) ----------
// The deck came only with "state" at start-up: a tab left open showed «Повторить сегодня» of that moment — the phone
// 63, the computer none (or the other way round). Back to the tab after > 1 min (or on a new day) → the cards again,
// quietly; applied only on the home screen (not in the middle of a round). An older server without "srs" → "state".
let srsLoadedAt = 0, srsDay = "", srsBusy = false;
async function srsRefresh(){
  if (!CLOUD || srsBusy || document.body.dataset.screen !== "home") return;
  const day = SRS.dayKey();
  if (Date.now() - srsLoadedAt < 60000 && day === srsDay) return;
  srsBusy = true;
  try {
    let r;
    try { r = await call("srs"); } catch(e){ if (e.net || !/unknown path/.test(e.message)) throw e; r = await call("state"); }
    if (!CLOUD || !Array.isArray(r && r.srs) || document.body.dataset.screen !== "home") return;
    SRS.refresh(r.srs); srsLoadedAt = Date.now(); srsDay = day;
    renderDue();
  } catch(e){ /* offline / server busy: the next return tries again */ }
  finally { srsBusy = false; }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") srsRefresh(); });

// ---------- auth ----------
// the nick field gets the focus — unless the player (or a test) is already typing somewhere: a late focus moved the
// typing into the nick field (the long-time «введи ник и пароль» flake of the e2e tests: «1234» landed in the nick)
// open = straight to the sign-in sheet (the guest's «Войти или создать аккаунт»); else the start screen first (js/teaser.js)
function showAuth(open){ show("auth"); $("#authMsg").textContent = "";
  if (typeof teaserShow === "function") teaserShow(open);
  setTimeout(()=>{ const a = document.activeElement; if (!a || a === document.body) $("#authNick").focus(); }, 50); }
async function doAuth(kind){
  const nick = $("#authNick").value.trim(), password = $("#authPass").value;
  if (!nick || !password){ $("#authMsg").textContent = t("core.auth.vvediNikParol"); return; }
  $("#authMsg").textContent = ""; $("#loginBtn").disabled = $("#registerBtn").disabled = true;
  try {
    const r = await withLoader($("#authMsg"), kind === "login" ? t("core.auth.vhozhu") : t("core.auth.sozdayuAkkaunt"), () => call(kind, {nick, password}));
    AUTH = {token:r.token, nick:r.nick}; store.set("ltq_auth", AUTH); store.set("ltq_guest", false);
    $("#authPass").value = "";
    await init();
    await offerGuestTransfer();
  } catch(e){ $("#authMsg").textContent = "⚠️ " + e.message; }
  finally { $("#loginBtn").disabled = $("#registerBtn").disabled = false; }
}
$("#loginBtn").onclick = () => doAuth("login");
$("#registerBtn").onclick = () => doAuth("register");
$("#authPass").onkeydown = e => { if (e.key === "Enter") doAuth("login"); };
$("#guestBtn").onclick = () => { store.set("ltq_guest", true); init(); };
async function logout(){
  if (!confirm(t("core.auth.vyytiAkkauntaEtomUstroystve"))) return;
  try { await call("logout"); } catch(e){}
  AUTH = null; store.set("ltq_auth", null); store.set("ltq_guest", false);
  if (typeof pushLogout === "function") pushLogout();   // 🔔 the device's reminders stay, as a guest's (js/push.js)
  init();
}
// progress made as a guest → move into the account once
async function offerGuestTransfer(){
  const gp = store.get(ckey("ltq_progress"), null), gl = store.get(ckey("ltq_packs"), []);
  const games = gp && gp.sessions ? gp.sessions.length : 0;
  if (!CLOUD || (!games && !gl.length) || progress.sessions.length) return;
  if (!confirm(t("core.auth.perenestiAkkauntToChto", {games, xp: gp ? gp.xp||0 : 0, lessons: gl.length}))) return;
  await importData({packs: gl, progress: gp, srs: store.get(ckey("ltq_srs"), null)});
  ["ltq_progress","ltq_packs","ltq_srs","ltq_session","ltq_last"].forEach(k=>store.set(ckey(k), null));
}
