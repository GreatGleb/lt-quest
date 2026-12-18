// LT Quest — the start screen before sign-in (UI only; sign-in / guest logic stays in js/auth.js).
// #teaser = one frame: logo + ☀️/🌙 · offer + a phrase of «Svetimas lagaminas» to touch («lagamine» → translation + «в уроке»,
// 🔊 → the phrase; display only, nothing is saved) · «Пуск».
// «Пуск» → the old sign-in form (#authNick … #guestBtn, unchanged) slides up as a sheet #authSheet;
// ‹ / Esc / a tap on the dimmed teaser → back. showAuth() (js/auth.js) calls teaserShow(open).
// Test site (window.LTQ_QUIET_POPUPS, tests/mksite.sh): the sheet is open at once — the tests fill the form right away.

// Fail-open: the CSS hides the sign-in sheet behind the start screen ONLY once #auth has .tz-ready (set at the end of this
// file, after every handler is bound). If this file never runs or breaks half-way (a failed / mixed download), the form
// stays on screen and works — the start screen can never lock a player out.
// Double tap: the card slides up right under the finger — for TZ_GUARD ms after opening the sheet takes no taps
// (.tz-opening), so the 2nd tap of a double tap can't press «Войти» / «гость» / close it.
const TZ_GUARD = 450;
let tzGuardT = 0;
function teaserSheet(open, instant){
  const auth = $("#auth"), sh = $("#authSheet");
  auth.classList.toggle("tz-instant", !!instant);
  clearTimeout(tzGuardT);
  auth.classList.toggle("tz-opening", !!open && !instant);
  if (open && !instant) tzGuardT = setTimeout(() => auth.classList.remove("tz-opening"), TZ_GUARD);
  auth.classList.toggle("sheet-open", open);
  sh.setAttribute("aria-hidden", open ? "false" : "true");
  $("#teaser").inert = open;
  if (open){
    // the nick field gets the focus on a PC only (on a phone the keyboard would cover the sheet at once)
    if (!instant && matchMedia("(pointer:fine)").matches)
      setTimeout(() => { if (auth.classList.contains("sheet-open")) $("#authNick").focus({preventScroll: true}); }, 320);
  } else if (sh.contains(document.activeElement)) $("#teaserStart").focus({preventScroll: true});
  if (instant) requestAnimationFrame(() => requestAnimationFrame(() => auth.classList.remove("tz-instant")));
}
function teaserShow(open){
  const card = $("#teaserCard");
  card.classList.remove("shown", "saying");
  $("#auth").classList.remove("tz-in"); void $("#auth").offsetWidth; $("#auth").classList.add("tz-in");   // the cascade, once per visit
  teaserSheet(!!(open || window.LTQ_QUIET_POPUPS), true);
}
function teaserReveal(){
  $("#teaserCard").classList.add("shown");
  $("#teaserWord").setAttribute("aria-pressed", "true");
}
let teaserSayT = 0, teaserSayN = 0;
function teaserSay(text){
  const card = $("#teaserCard");
  card.classList.add("saying"); clearTimeout(teaserSayT);
  let p; try { p = typeof say === "function" ? say(text) : null; } catch(e){ p = null; }
  // the «playing» waves stay at least ~1 s, until the voice ends (or 4 s without an answer).
  // Д5: only the LAST run may take them off — 🔊 tapped right after the word must not lose its waves when the word's voice ends.
  const n = ++teaserSayN, t0 = Date.now(), stop = () => { if (n !== teaserSayN) return;
    teaserSayT = setTimeout(() => card.classList.remove("saying"), Math.max(0, 900 - (Date.now() - t0))); };
  Promise.race([Promise.resolve(p), new Promise(r => setTimeout(r, 4000))]).then(stop, stop);
}
$("#teaserWord").onclick = () => { teaserReveal(); teaserSay("lagamine"); };
$("#teaserSay").onclick = () => { teaserReveal(); teaserSay("Bet lagamine ne jos daiktai!"); };
$("#teaserStart").onclick = () => teaserSheet(true);
$("#authBack").onclick = () => teaserSheet(false);
$("#authSheet").addEventListener("click", e => { if (e.target === e.currentTarget) teaserSheet(false); });
$("#tzTheme").onclick = () => $("#themeBtn").click();          // the same switch as in the header (js/ui.js)
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && document.body.dataset.screen === "auth" && $("#auth").classList.contains("sheet-open")) teaserSheet(false);
});
// Я8: language button from the very first screen (start screen + sign-in sheet). Two languages → one chip with the OTHER one
// («🇬🇧 English» in ru, «🇷🇺 Русский» in en), a tap switches; more → the chip shows the current one and opens a short list.
// i18nPickable() decides what is offered; setUiLang applies it at once and saves ltq_ui. Names are written in their own language.
function tzLangDraw(){
  const list = i18nPickable().map(c => ({code: c, ...I18N.langs[c]}));
  document.querySelectorAll("[data-tzlang]").forEach(w => {
    w.innerHTML = "";
    if (list.length < 2) return;
    const one = list.length === 2, cur = list.find(x => x.code === UI_LANG) || list[0];
    const to = one ? list.find(x => x.code !== cur.code) : cur;
    const b = document.createElement("button");
    b.type = "button"; b.className = "tz-lang"; b.setAttribute("aria-label", "Language / Язык"); b.title = "Language / Язык";
    b.innerHTML = `<span aria-hidden="true">${esc(to.flag)}</span> ${esc(to.name)}`;
    w.appendChild(b);
    if (one){ b.onclick = () => setUiLang(to.code); return; }
    b.setAttribute("aria-haspopup", "true"); b.setAttribute("aria-expanded", "false");
    const m = document.createElement("div"); m.className = "tz-lang-menu hidden";
    m.innerHTML = list.map(x => `<button type="button" data-l="${esc(x.code)}" class="${x.code === cur.code ? "on" : ""}">${esc(x.flag)} ${esc(x.name)}</button>`).join("");
    w.appendChild(m);
    b.onclick = e => { e.stopPropagation(); const o = m.classList.toggle("hidden"); b.setAttribute("aria-expanded", String(!o)); };
    m.querySelectorAll("[data-l]").forEach(x => x.onclick = () => setUiLang(x.dataset.l));
  });
}
document.addEventListener("click", () => document.querySelectorAll(".tz-lang-menu").forEach(m => m.classList.add("hidden")));
tzLangDraw(); onUiLang(tzLangDraw);
$("#auth").classList.add("tz-ready");          // every handler is bound → the start screen may hide the form (fail-open, above)
