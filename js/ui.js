// LT Quest — UI only (Stage 5 design): ☀️/🌙 theme, «Aa» reading settings, the word pop-up of story reading, a one-time
// accent when the day's goal is reached. No game logic: SRS / XP / streak / saving are only READ here, for display.
//
// Theme: <html data-theme="light|dark">. Choice in localStorage ltq_theme = "light" | "dark" | null (null = «Авто», the
// system theme, followed live). The <head> script of index.html sets it before the first paint (no flash).
// Reading: ltq_read = {fs, lh} → css --read-fs / --read-lh (the Lithuanian lines of 📖 reading and «Читать всю главу»).

// ---------- ☀️ / 🌙 theme ----------
const THEME_KEY = "ltq_theme";
const sysLight = matchMedia("(prefers-color-scheme: light)");
function themePref(){ const t = store.get(THEME_KEY, null); return t === "light" || t === "dark" ? t : "auto"; }
function applyTheme(){
  const p = themePref(), mode = p === "auto" ? (sysLight.matches ? "light" : "dark") : p;
  document.documentElement.dataset.theme = mode;
  const meta = document.querySelector("meta[name=theme-color]");
  if (meta) meta.content = mode === "light" ? "#f5f1e8" : "#0b1310";
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();   // Я9: a course theme has its own --bg
  if (meta && bg && document.documentElement.dataset.course !== HTML_COURSE) meta.content = bg;
  const now = mode === "light" ? t("core.ui.den") : t("core.ui.noch"), next = mode === "light" ? t("core.ui.noch") : t("core.ui.den");
  document.querySelectorAll("#themeBtn, #tzTheme").forEach(b => { b.title = t("core.ui.temaVklyuchit", {now, next}); b.setAttribute("aria-label", b.title); });
  document.querySelectorAll("#themeSeg [data-theme-set]").forEach(x => {
    const on = x.dataset.themeSet === p; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
}
function setTheme(p){ store.set(THEME_KEY, p === "auto" ? null : p); applyTheme(); }
$("#themeBtn").onclick = () => setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
document.querySelectorAll("#themeSeg [data-theme-set]").forEach(b => b.onclick = () => setTheme(b.dataset.themeSet));
sysLight.addEventListener("change", () => { if (themePref() === "auto") applyTheme(); });
applyTheme();
onUiLang(applyTheme);                    // the title of the theme button is made here, not by data-i18n

// ---------- «Aa» reading settings ----------
const READ_KEY = "ltq_read", READ_FS = [16, 30], READ_DEF = {fs: 21, lh: 1.55};
function readPref(){ const r = store.get(READ_KEY, null) || {}; return {fs: +r.fs || READ_DEF.fs, lh: +r.lh || READ_DEF.lh}; }
function applyRead(){
  const r = readPref(), d = document.documentElement;
  d.style.setProperty("--read-fs", r.fs + "px"); d.style.setProperty("--read-lh", r.lh);
  $("#rsFs").textContent = r.fs;
  document.querySelectorAll("#rsLh [data-lh]").forEach(b => b.classList.toggle("on", +b.dataset.lh === r.lh));
  document.querySelectorAll('#readSet [data-rs="fs-"]').forEach(b => b.disabled = r.fs <= READ_FS[0]);
  document.querySelectorAll('#readSet [data-rs="fs+"]').forEach(b => b.disabled = r.fs >= READ_FS[1]);
}
function setRead(ch){ store.set(READ_KEY, {...readPref(), ...ch}); applyRead(); }
let readSetFrom = null;
function closeReadSet(){
  if ($("#readSet").classList.contains("hidden")) return false;
  $("#readSet").classList.add("hidden");
  if (readSetFrom){ readSetFrom.setAttribute("aria-expanded", "false"); readSetFrom.focus(); readSetFrom = null; }
  return true;
}
function openReadSet(btn){
  const p = $("#readSet"); p.classList.remove("hidden"); readSetFrom = btn; btn.setAttribute("aria-expanded", "true");
  const r = btn.getBoundingClientRect(), w = p.offsetWidth;
  p.style.top = Math.round(r.bottom + 8) + "px";
  p.style.left = Math.round(Math.min(Math.max(12, r.right - w), innerWidth - w - 12)) + "px"; p.style.right = "auto";
  p.querySelector("button").focus({preventScroll: true});
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-readset]");
  if (b){ if (readSetFrom === b) closeReadSet(); else { closeReadSet(); openReadSet(b); } return; }
  const set = e.target.closest("#readSet");
  if (!set){ closeReadSet(); }
  else {
    const fs = e.target.closest("[data-rs]"), lh = e.target.closest("[data-lh]"), r = readPref();
    if (fs) setRead({fs: Math.min(READ_FS[1], Math.max(READ_FS[0], r.fs + (fs.dataset.rs === "fs+" ? 1 : -1)))});
    if (lh) setRead({lh: +lh.dataset.lh});
  }
  // the word pop-up closes on a tap outside it and outside the words
  const pop = document.querySelector(".wpop.open");
  if (pop && !e.target.closest(".wpop") && !e.target.closest(".w")) closeWordPop();
});
// iOS Safari sends no click for a tap on plain text (a heading, a card) unless some element on the way up below <body>
// listens for clicks — and the «tap outside closes it» listeners (word pop-up, «Aa», ⋯ menus, author tips) live on
// document. One empty listener on .wrap (every screen, sheet and pop-up is inside it) turns every tap into a click.
document.querySelector(".wrap").addEventListener("click", () => {});
// Д8: iOS Safari shows no :active (the pressed look of keys) unless the page has a touchstart listener — one empty, passive one.
document.addEventListener("touchstart", () => {}, {passive: true});
window.addEventListener("scroll", () => closeReadSet(), {passive: true});
applyRead();

// ---------- word pop-up (📖 story reading: lesson read step + «Читать всю главу») ----------
// #gloss keeps exactly its old text («слово — перевод · пометка», the tests read it); the pop-up wraps it and adds the
// word's status (⚠️ / 🔁 / ✓ / 🎓 / 🌱 / 🆕), the phrase with the word marked + its translation, and 🔊 / 🐢 / 🔊 фраза.
function markWordIn(tg, k){
  return tg.split(/(\s+)/).map(part => {
    const w = part.replace(/^[„"«(]+|[.,!?;:…"»“)]+$/g, "");
    return w && norm(w) === k ? esc(part).replace(esc(w), `<mark>${esc(w)}</mark>`) : esc(part);
  }).join("");
}
function wordTags(el, k, tg){                            // tg = the phrase: which of two look-alike words it is (js/vocab.js senseOf)
  const id = tg && typeof senseOf === "function" ? senseOf(tg, k) : k;
  const tags = [];
  if (el.classList.contains("prob")) tags.push(["prob", +el.dataset.err > 1 ? tn("core.ui.oshibkaRaz", +el.dataset.err, {err: el.dataset.err}) : t("core.ui.oshibka")]);
  if (el.classList.contains("due")) tags.push(["due", t("core.ui.poraPovtorit")]);
  if (el.classList.contains("fresh")) tags.push(["fresh", t("core.ui.osvezhenoSegodnya")]);
  let learned = false;
  try { learned = Object.values(SRS.deck || {}).some(c => SRS.isMastered(c) && tokens(c.tg).some(x => norm(x) === k && (id === k && !homoOf(k) || senseOf(c.tg, k) === id))); } catch(e){}
  const seen = typeof wsGet === "function" ? +(wsGet(id) || [0])[0] || 0 : 0;
  tags.push(learned ? ["learned", t("core.ui.vyucheno")] : seen ? ["", tn("core.ui.vstrecheno", seen)] : ["", t("core.ui.novoeSlovo")]);
  return tags;
}
// o (exercises, js/exercises.js [data-tw]): lock — «сначала пройди упражнение» instead of the translation; noPhrase — no example
// phrase; noSay — no «🔊 Фраза»
function wordPop(gloss, s, el, o){
  wordPopFill(gloss, s, el, o);
  const pop = gloss.closest(".wpop");
  pop.classList.remove("up");
  pop.classList.add("open");
  document.querySelectorAll(".w[aria-expanded=true]").forEach(x => x.setAttribute("aria-expanded", "false"));
  if (el.hasAttribute("aria-haspopup")) el.setAttribute("aria-expanded", "true");
  popAt = popScrollY();
}
// an exercise: the word may be low on the screen (the result line) → the card goes to the top, not over the word
function wordPopPlace(el){
  const pop = document.querySelector(".wpop.open"); if (!pop) return;
  const r = el.getBoundingClientRect(), low = r.bottom + (el.dataset.why ? 56 : 8);     // 56: the bubble with the reason (solWhy)
  if (low <= innerHeight - parseFloat(getComputedStyle(pop).bottom) - pop.offsetHeight) return;
  pop.classList.add("up");
  if (pop.offsetTop + pop.offsetHeight > r.top && r.top < innerHeight / 2) pop.classList.remove("up");   // no room above either
}
// the card's content (made once per word tap; a language switch makes it again, open or not: the card lives on in the step)
function wordPopFill(gloss, s, el, o = {}){
  wordPopFill.last = [gloss, s, el, o];
  const w = el.dataset.w, k = norm(w), g = o.lock ? t("play.exercises.snachalaUprazhnenie") : glossFor(s, w) || t("core.ui.sprosiChatgpt"), m = dueGloss(el);
  gloss.innerHTML = `<span class="gw">${esc(w)}</span> — <span class="gt">${esc(g)}</span>${m ? `<span class="gm">${esc(m)}</span>` : ""}`;
  let pop = gloss.closest(".wpop");
  if (!pop){
    pop = document.createElement("div"); pop.className = "wpop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", t("core.ui.slovo"));
    gloss.before(pop); pop.append(gloss);
    pop.insertAdjacentHTML("beforeend", `<button class="icon-btn wp-x" type="button" aria-label="${t("core.ui.close")}" title="${t("core.ui.closeEsc")}">✕</button><div class="wp-more"></div>`);
    pop.querySelector(".wp-x").onclick = closeWordPop;
  }
  pop.setAttribute("aria-label", t("core.ui.slovo"));                    // (the card lives on: the language may have changed since it was made)
  const x = pop.querySelector(".wp-x"); x.setAttribute("aria-label", t("core.ui.close")); x.title = t("core.ui.closeEsc");
  pop.querySelector(".wp-more").innerHTML =
    `<div class="wp-tags">${wordTags(el, k, s && s.tg).map(([c, txt]) => `<span class="wp-tag ${c}">${txt}</span>`).join("")}</div>
     ${o.noPhrase ? "" : `<div class="wp-ex"><div>${markWordIn(s.tg, k)}</div><div class="muted">${esc(s.nt || "")}</div></div>`}
     <div class="wp-act"><button class="btn ghost small sndbtn" data-wp="say">${t("core.ui.wpSay")}</button><button class="btn ghost small sndbtn" data-wp="slow">${t("core.ui.wpSlow")}</button>
       ${o.noSay ? "" : `<button class="btn ghost small sndbtn" data-wp="phrase">${t("core.ui.wpPhrase")}</button>`}${typeof isPinned === "function" ? `<button type="button" class="btn ghost small pin-btn${isPinned(senseOf(s && s.tg, k)) ? " on" : ""}" data-wp-pin aria-pressed="${isPinned(senseOf(s && s.tg, k))}">${isPinned(senseOf(s && s.tg, k)) ? t("words.pins.marked1") : t("words.pins.mark1")}</button>` : ""}</div>`;
  const pin = pop.querySelector("[data-wp-pin]"), pid = senseOf(s && s.tg, k);                        // 📌 into the next stories (js/pins.js)
  if (pin) pin.onclick = () => { pinSet([pid], !isPinned(pid)); const on = isPinned(pid); pin.classList.toggle("on", on); pin.setAttribute("aria-pressed", on); pin.textContent = on ? t("words.pins.marked1") : t("words.pins.mark1"); };
  pop.querySelectorAll("[data-wp]").forEach(b => b.onclick = () => {
    if (b.dataset.wp === "phrase"){ if (storyCtx) storyMoveTo(storyCtx.sents.indexOf(s)); saySent(s); } else say(w, b.dataset.wp === "slow"); });
}
onUiLang(() => { const l = wordPopFill.last; if (l && l[2].isConnected && l[0].closest(".wpop")) wordPopFill(...l); });
// scrolling on through the text closes the card (it must never sit over «Понял историю → упражнения» or the next lines)
let popAt = 0, popGrace = 0, popByKey = null;          // popByKey: the word whose card was opened from the keyboard
const popScrollY = () => { const c = document.querySelector(".sheet:not(.hidden) .sheet-card"); return c ? c.scrollTop + (c.contains($("#readerBody")) ? $("#readerBody").scrollTop : 0) : scrollY + $(".stage-card").scrollTop; };   // a story with a video scrolls in its card
function popScrolled(){
  if (Date.now() < popGrace){ popAt = popScrollY(); return; }     // the phone keyboard is closing: that scroll is not the player's
  if (document.querySelector(".wpop.open") && Math.abs(popScrollY() - popAt) > 48) closeWordPop();
}
window.addEventListener("scroll", popScrolled, {passive: true});
document.addEventListener("scroll", e => { if (e.target.classList && (e.target.classList.contains("sheet-card") || e.target.classList.contains("stage-card") || e.target.id === "readerBody")) popScrolled(); }, {passive: true, capture: true});
function closeWordPop(){
  const pop = document.querySelector(".wpop.open"); if (!pop) return false;
  const on = document.querySelector(".tg .w.on, .tw .w.on");
  if (on && pop.contains(document.activeElement)) on.focus({preventScroll: true});   // ✕ / Esc from inside the card → back to its word
  document.querySelectorAll(".w[aria-expanded=true]").forEach(x => x.setAttribute("aria-expanded", "false"));
  popByKey = null;
  pop.classList.remove("open");
  document.querySelectorAll(".w.on").forEach(x => x.classList.remove("on"));
  return true;
}
// ---------- words by keyboard (the reading words .lt .w: lesson 📖 step, «🆕 Новое предложение», «Читать всю главу») ----------
// Enter / Space on a word = its tap (the same card / gloss). ←/→ (Home / End) move the focus word by word inside the
// phrase (roving tabindex, set in ltWords). All of it only while the last input was the keyboard (wordKbd: Tab or a key
// on a word sets it, any pointerdown clears it) — :focus-visible is not enough, Chromium / WebKit turn it on at any key.
// A mouse click / tap leaves no focus on the word (blur after the tap) → ←/→, Enter, Esc work as before (steps, nothing,
// close the card). A card opened from the keyboard is a small dialog: Tab from its word goes into the card (🔊 Слово →
// 🐢 → 🔊 Фраза → ✕, round), Shift+Tab from the first key — back to the word, Esc closes only the card (also inside
// «Читать всю главу», the sheet stays) and gives the focus back to the word.
let wordKbd = false;
addEventListener("pointerdown", () => { popByKey = null; wordKbd = false; }, true);
const kbWord = t => t && t.matches && t.matches(".tg .w[role=button], .tw .w[role=button]") ? t : null;
document.addEventListener("click", e => {             // a tap / click on a word: the word does not keep the focus
  const w = e.target.closest && e.target.closest(".tg .w[role=button], .tw .w[role=button]");
  if (w && !wordKbd && document.activeElement === w) w.blur();
}, true);
const popKeys = pop => [...pop.querySelectorAll("[data-wp]"), pop.querySelector(".wp-x")].filter(Boolean);
const popFocus = el => { el.focus({preventScroll: true}); popAt = popScrollY(); };
window.addEventListener("keydown", e => {
  if (e.key === "Tab") wordKbd = true;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const pop = document.querySelector(".wpop.open");
  // Tab inside a card opened from the keyboard (or from its word): round the card's keys
  if (e.key === "Tab" && pop && popByKey && popByKey.isConnected){
    const ks = popKeys(pop), i = ks.indexOf(document.activeElement);
    if (kbWord(e.target) && !e.shiftKey){ e.preventDefault(); popFocus(ks[0]); return; }
    if (i >= 0){
      e.preventDefault();
      if (e.shiftKey && i === 0) popByKey.focus({preventScroll: true});
      else popFocus(ks[(i + (e.shiftKey ? ks.length - 1 : 1)) % ks.length]);
      return;
    }
  }
  const w = kbWord(e.target);
  if (!w) return;
  if (e.key === "Enter" || e.key === " "){
    if (!wordKbd) return;                            // focus left there by a click (old browsers): Enter does nothing, as before
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    w.click();
    popByKey = document.querySelector(".wpop.open") ? w : null;
    return;
  }
  const d = {ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity}[e.key];
  if (!d || !wordKbd) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const ws = [...w.closest(".tg, .tw").querySelectorAll(".w[role=button]")], i = ws.indexOf(w);
  const to = ws[Math.max(0, Math.min(ws.length - 1, isFinite(d) ? i + d : (d < 0 ? 0 : ws.length - 1)))];
  if (to === w) return;
  ws.forEach(x => x.tabIndex = x === to ? 0 : -1);
  to.focus();
}, true);
// Esc closes the small layers first (before the lesson's / sheet's own Esc handlers)
// (in a lesson the word card closes and the lesson stays; in «Читать всю главу» Esc goes on and closes the sheet as
// before — unless the card was opened from the keyboard: then only the card, the focus back on its word)
window.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (closeReadSet()){ e.preventDefault(); e.stopImmediatePropagation(); return; }
  const kw = popByKey;
  if (kw && document.querySelector(".wpop.open") && kw.isConnected){
    closeWordPop(); kw.focus({preventScroll: true}); e.preventDefault(); e.stopImmediatePropagation(); return;
  }
  const pop = document.querySelector(".wpop.open");
  if (pop && closeWordPop() && !pop.closest(".sheet")){ e.preventDefault(); e.stopImmediatePropagation(); }
}, true);

// ---------- 🎯 the day's goal reached: one warm pulse when the bar turns full (not on every page load) ----------
(function(){
  const card = $("#goalCard"); let wasFull = null;
  new MutationObserver(() => {
    const full = !!card.querySelector(".goal-bar.full");
    if (wasFull === false && full){ card.classList.remove("cele"); void card.offsetWidth; card.classList.add("cele");
      setTimeout(() => card.classList.remove("cele"), 1800);
      const gc = $("#goalChip"); gc.classList.remove("cele"); void gc.offsetWidth; gc.classList.add("cele");   // the card is in a pop-over: the chip pulses
      setTimeout(() => gc.classList.remove("cele"), 1800); }
    if (card.querySelector(".goal-bar")) wasFull = full;
  }).observe(card, {childList: true});
})();

// ---------- PC menu (d2): the tabs stick right under the sticky header ----------
// css --hdr-h = the header's height, --tabs-pc-h = the tabs' (nick, XP, the window width change them; kept while hidden);
// .stuck = the tabs have reached the header (the two are one bar now → the thin line under it).
(() => {
  const h = document.querySelector("header"), t = $("#tabs"), st = document.documentElement.style;
  if (!h || !t || !window.ResizeObserver) return;
  const set = () => { if (h.offsetHeight) st.setProperty("--hdr-h", h.offsetHeight + "px");
    if (t.offsetHeight) st.setProperty("--tabs-pc-h", t.offsetHeight + "px"); };
  const ro = new ResizeObserver(set); ro.observe(h, {box: "border-box"}); ro.observe(t, {box: "border-box"});
  const pc = matchMedia("(min-width: 760px)");
  const stuck = () => t.classList.toggle("stuck", pc.matches && scrollY > 0 && t.getBoundingClientRect().top <= h.offsetHeight + 1);
  addEventListener("scroll", stuck, {passive: true}); addEventListener("resize", stuck);
})();

// ---------- PC home: PageDown / PageUp / Space page by «screen minus the sticky bar» ----------
// The browser pages by the whole window, so with header + tabs stuck on top ~13px of the new screen went under the bar
// (scroll-padding would fix it, but made the page jump when a tab got the focus). Only on home, ≥760px, when no field /
// button / window has the key; everything else (wheel, touch, arrows, Home / End) is the browser's.
addEventListener("keydown", e => {
  const up = e.key === "PageUp" || (e.key === " " && e.shiftKey), down = e.key === "PageDown" || (e.key === " " && !e.shiftKey);
  if ((!up && !down) || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.body.dataset.screen !== "home" || !matchMedia("(min-width: 760px)").matches) return;
  if (document.querySelector(".sheet:not(.hidden), .wpop.open")) return;
  const t = e.target;
  if (t && t.closest && t.closest("input, textarea, select, button, a, [contenteditable], [role=button], summary, label")) return;
  const tabs = $("#tabs"), bar = tabs && tabs.offsetHeight ? Math.max(0, tabs.getBoundingClientRect().bottom) : 0;
  const step = Math.max(100, innerHeight - bar - 40);          // 40px of the old screen stay as a guide line
  e.preventDefault();
  scrollBy({top: up ? -step : step, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
});
