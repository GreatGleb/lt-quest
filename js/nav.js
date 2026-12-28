// LT Quest — site-wide ‹ › (back / forward over the PLACES of the site), on the browser history (History API):
// the floating island ‹ › (bottom-right, index.html #navIsland), the browser arrows and the phone's system «Назад» all
// walk the same list.
// A place = what is on the screen, read from the page itself (nothing else has to report it):
//   home + tab (+ the word view of «📖 Словарь») · a lesson / review round (play) · the results screen (done) · + an open sheet.
// - A new entry: another tab, «Все фразы» of a word, «в списке», a lesson / review started, the results, a sheet opened.
//   NOT: lesson steps (their own ‹ › below the card and ←/→), search typing, chips, an opened word row.
// - Going to the place right before / after the current one (🏠, ✕, «← В словарь», a sheet closed, the same tab again)
//   is a step back / forward in the list, not a new entry — so the list doesn't fill with repeats.
// - Back / forward INTO: a tab / word view — opened again (the dictionary restores its own place, js/dict.js);
//   a lesson — its attempt resumed at the saved step (as «Продолжить»); a review round, the results, a sheet — can't be
//   rebuilt (random phrases / a one-time screen) → skipped, the walk goes on in the same direction.
// - Back / forward OUT of a lesson = ✕ (exitGame: the attempt is saved; a review round ends as by ✕).
// - System «Назад» with a sheet open closes the sheet only.
// - The tab is kept in the address (#dict, #history…): a reload opens the same tab. Only the tab — not a lesson.
// - The list of places lives in sessionStorage (ltq_nav), the browser keeps the entries themselves (also over a reload).
// - The island is shown only on home and the results screen (css: body[data-screen]); a lesson has its own step arrows
//   (see play.js / navbar rule). It slides away while scrolling down and while a phone keyboard is open (navIslandUI).
// Dates: none stored. Login screen: never an entry.
const NAV_TABS = ["lessons", "dict", "add", "history", "rating", "profile"];
// the sheets that are a place of their own (the key = the element id; what each is called does not matter: a sheet has no name in the arrows)
const NAV_SHEETS = Object.fromEntries(["attemptsSheet", "stepsSheet", "promptSheet", "vocabSheet", "readSheet", "askSheet", "askListSheet",
                                       "readerSheet", "introSheet", "saveSheet", "pushSheet", "goneSheet"].map(id => [id, 1]));
{ const h = location.hash.slice(1); if (NAV_TABS.includes(h)) activeTab = h; }   // a reload: the same tab

const NAV = (() => {
  const KEY = "ltq_nav", $v = id => { const e = document.getElementById(id); return !!e && !e.classList.contains("hidden"); };
  let stack = [], i = -1, restoring = false, silent = 0, needSync = false, fresh = false;
  let origin = "", skipping = false;   // the place a back / forward walk started from (the system «Назад» steps one by one)
  try { const s = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (s && Array.isArray(s.stack)) stack = s.stack; } catch(e){}
  const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify({stack})); } catch(e){} };
  const hash = p => "#" + (p.tab || "lessons");
  const url = p => location.pathname + location.search + hash(p);
  const key = p => !p ? "" : p.s === "home" ? `home|${p.tab}|${p.dv || ""}|${p.sheet || ""}` : `${p.s}|${p.aid || ""}|${p.sheet || ""}`;

  /** the place on the screen now; null on the login screen / before the start */
  function current(){
    const s = ["home", "play", "done"].find($v);
    if (!s || $v("auth")) return null;
    const p = {s, tab: activeTab};
    if (s === "home" && activeTab === "dict" && dict.view) p.dv = dict.view;
    if (s !== "home" && G){ p.aid = G.aid; p.title = (G.pack && G.pack.pack) || ""; if (G.review) p.review = true; }
    const sh = Object.keys(NAV_SHEETS).find($v);
    if (sh) p.sheet = sh;
    return p;
  }
  // can this place be opened again? (a lesson: while its attempt is kept)
  const restorable = p => !!p && !p.sheet && (p.s === "home" ||
    (p.s === "play" && !p.review && AT.attempts.some(a => a.aid === p.aid && AT.packs[a.key])));
  // the nearest entry that can be opened AND is another place: after a lesson + its results + «🏠 Дальше» the list is
  // «Уроки · урок · итоги · Уроки» — the lesson and the results are skipped, and the first «Уроки» is where we already are:
  // going there would change nothing on the screen → it is skipped too (and with nothing else the arrow is hidden).
  const canGo = dir => { const here = key(stack[i]);
    for (let j = i + dir; j >= 0 && j < stack.length; j += dir) if (restorable(stack[j]) && key(stack[j]) !== here) return j;
    return -1; };
  function label(p){
    if (!p) return "";
    if (p.s === "play") return p.review ? t("core.nav.povtor") : t("core.nav.urok", {title: p.title});
    if (p.s === "done") return t("core.nav.itogiUroka");
    const b = document.querySelector(`#tabs button[data-tab="${p.tab}"]`);
    const ic = b && b.querySelector("i") ? b.querySelector("i").textContent : "";   // «📖 Словарь», not «📖Словарь»
    return (b ? (ic + " " + b.textContent.replace(ic, "").trim()).trim() : p.tab) + (p.dv ? " · " + p.dv : "");
  }
  // the island arrows: grey when there is nowhere to go; the title (and the bubble above, see navIslandUI) says where
  function ui(){
    const b = $("#navBack"), f = $("#navFwd"); if (!b) return;
    const jb = canGo(-1), jf = canGo(1);
    b.disabled = jb < 0; f.disabled = jf < 0;
    b.classList.toggle("hidden", jb < 0);          // B8: no previous place → no back arrow at all
    b.title = jb < 0 ? t("core.nav.nazadNekuda") : t("core.nav.nazad", {label: label(stack[jb])});
    f.title = jf < 0 ? t("core.nav.vperedNekuda") : t("core.nav.vpered", {label: label(stack[jf])});
    b.setAttribute("aria-label", b.title); f.setAttribute("aria-label", f.title);
    b.dataset.to = jb < 0 ? "" : label(stack[jb]); f.dataset.to = jf < 0 ? "" : label(stack[jf]);   // the bubble shows this (not the title: its words depend on the language)
  }

  // the page changed → the list follows
  function sync(){
    if (restoring) return;
    if (silent){ needSync = true; return; }
    const p = current();
    if (!p){ if ($v("auth")) fresh = true; return; }
    const k = key(p);
    if (i < 0 || fresh){                     // the first place of this page load (or after a login)
      const st = history.state;
      if (i < 0) i = st && st.ltq && Number.isInteger(st.i) ? st.i : 0;
      if (fresh || !(st && st.ltq)) stack = stack.slice(0, i + 1).map(() => null);
      fresh = false;
      stack[i] = p; history.replaceState({ltq: 1, i}, "", url(p)); persist(); ui();
      return;
    }
    if (key(stack[i]) === k){ stack[i] = p; if (location.hash !== hash(p)) history.replaceState({ltq: 1, i}, "", url(p)); persist(); ui(); return; }
    if (i > 0 && key(stack[i - 1]) === k){ i--; stack[i] = p; silent++; persist(); history.back(); ui(); return; }
    if (i < stack.length - 1 && key(stack[i + 1]) === k){ i++; stack[i] = p; silent++; persist(); history.forward(); ui(); return; }
    if (stack[i] && stack[i].sheet && !p.sheet){       // a sheet led somewhere else (e.g. «Продолжить»): it was a moment
      stack = stack.slice(0, i + 1); stack[i] = p; history.replaceState({ltq: 1, i}, "", url(p)); persist(); ui(); return;
    }
    stack = stack.slice(0, i + 1); stack.push(p); i++;
    history.pushState({ltq: 1, i}, "", url(p)); persist(); ui();
  }

  function closeSheets(keep){
    const fn = {attemptsSheet: "closeAttempts", stepsSheet: "closeSteps", promptSheet: "closePrompt", vocabSheet: "closeVocab", readSheet: "closeRead",
                askSheet: "closeAsk", askListSheet: "closeAskList", readerSheet: "closeReader", introSheet: "closeIntro", saveSheet: "dismissSave", pushSheet: "dismissPush", goneSheet: "closeGone"};
    Object.keys(NAV_SHEETS).forEach(id => {
      if (id === keep || !$v(id)) return;
      if (typeof window[fn[id]] === "function") window[fn[id]](); else $("#" + id).classList.add("hidden");
    });
  }
  // out of a lesson / review / results as by their own buttons
  function leavePlay(){
    if ($v("play") && G){ if (G.review) exitReview(); else exitGame(); }
    else if ($v("done")) renderHome();
  }
  // back / forward landed on entry i: show its place; can't → go on in the same direction (dir)
  function restore(p, dir){
    if ($v("auth")){ ui(); return; }
    restoring = true;
    let ok = !!p;
    try {
      if (p){
        closeSheets(p.sheet);
        if (p.s === "home"){
          if (!$v("home")) leavePlay();
          if (!$v("home")) renderHome();
          if (activeTab !== p.tab) setTab(p.tab);
          if (p.tab === "dict"){
            if (p.dv && dict.view !== p.dv){ if (dict.words.some(e => e.id === p.dv)) dictView(p.dv); }
            else if (!p.dv && dict.view) dictViewClose();
          }
          if (p.sheet && !$v(p.sheet)) ok = false;
        } else if (p.s === "play" && $v("play") && G && G.aid === p.aid){
          if (p.sheet && !$v(p.sheet)) ok = false;    // the same lesson: only the sheet was closed
        } else if (restorable({...p, sheet: ""})){
          leavePlay();
          resumeAttempt(p.aid);
          if (p.sheet) ok = false;
        } else ok = false;
      }
    } catch(e){ console.error("nav", e); ok = false; }
    setTimeout(() => {                         // after the page's own changes (their sync is skipped while restoring)
      restoring = false;
      if (!ok){
        const j = i + dir;
        if (j >= 0 && j < stack.length){ skipping = true; history.go(dir); return; }
      }
      const c = current();
      if (c){ stack[i] = c; history.replaceState({ltq: 1, i}, "", url(c)); persist(); }
      ui();
    });
  }
  addEventListener("popstate", e => {
    const st = e.state;
    if (!st || !st.ltq){                       // the address typed / edited by hand (#dict…)
      const t = location.hash.slice(1);
      restoring = true;
      if (NAV_TABS.includes(t) && $v("home") && activeTab !== t) setTab(t);
      setTimeout(() => {
        restoring = false;
        const c = current(); if (!c) return;
        stack = stack.slice(0, i + 1); stack.push(c); i++;
        history.replaceState({ltq: 1, i}, "", url(c)); persist(); ui();
      });
      return;
    }
    const from = i; i = st.i;
    if (silent){ silent--; ui(); if (!silent && needSync){ needSync = false; sync(); } return; }
    if (!skipping) origin = key(stack[from]);
    skipping = false;
    const p = stack[i];
    // the same place as where the walk started (e.g. «Уроки» before a finished lesson): nothing would change → go on
    if (p && key(p) === origin && i + (i > from ? 1 : -1) >= 0 && i + (i > from ? 1 : -1) < stack.length){
      skipping = true; history.go(i > from ? 1 : -1); return;
    }
    restore(p, i > from ? 1 : -1);
  });

  // what is watched: the screens, the tabs, the word view of the dictionary, the sheets
  const mo = new MutationObserver(sync);
  ["auth", "home", "play", "done", "tab-dict", ...Object.keys(NAV_SHEETS)].forEach(id => { const e = document.getElementById(id); if (e) mo.observe(e, {attributes: true, attributeFilter: ["class"]}); });
  document.querySelectorAll(".tab").forEach(e => mo.observe(e, {attributes: true, attributeFilter: ["class"]}));
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  $("#navBack").onclick = () => { const j = canGo(-1); if (j >= 0) history.go(j - i); };
  $("#navFwd").onclick = () => { const j = canGo(1); if (j >= 0) history.go(j - i); };

  onUiLang(ui);                                     // the titles / arrows' labels are made here
  return { sync, ui, get i(){ return i; }, get stack(){ return stack; }, current };
})();

// ---------- the island itself: the «where to» bubble, out of the way while scrolling down / typing on a phone ----------
(function navIslandUI(){
  const isl = $("#navIsland"), hint = $("#navHint");
  if (!isl) return;
  // the bubble of the mock-up («← 📖Словарь · kavą»): while an arrow is hovered / focused (a phone has no hover → the title)
  const say = b => { if (b.disabled){ hint.classList.remove("on"); return; }
    hint.textContent = (b.id === "navBack" ? "← " : "→ ") + b.dataset.to; hint.classList.add("on"); };
  ["navBack", "navFwd"].forEach(id => { const b = $("#" + id);
    b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") say(b); });
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) say(b); });
    ["pointerleave", "blur", "click"].forEach(ev => b.addEventListener(ev, () => hint.classList.remove("on")));
  });
  // scrolling down → away (the content under it can be read / tapped); up, at the top or at the end of the page → back
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY, d = y - lastY;
    if (Math.abs(d) < 8) return;
    const end = innerHeight + y >= document.documentElement.scrollHeight - 4;
    isl.classList.toggle("away", d > 0 && y > 80 && !end);
    lastY = y;
  }, {passive: true});
  // the page got shorter under us (another tab, a fold closed) and we are at its end now → back (no scroll event comes)
  if (window.ResizeObserver) new ResizeObserver(() => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4){ isl.classList.remove("away"); lastY = scrollY; }
  }).observe(document.body);
  // a phone keyboard (a text field focused on a touch screen): the island would ride on top of it
  const coarse = matchMedia("(pointer: coarse)");
  // a <select> is NOT typing: its native picker is a system overlay (not the keyboard) and, unlike a text field, after
  // «Назад» / choosing it keeps the focus — hiding the bar for it would leave the bar hidden until the focus moves away.
  const typing = el => el && /INPUT|TEXTAREA/.test(el.tagName) && !/^(checkbox|radio|button|submit|range)$/.test(el.type || "");
  addEventListener("focusin", e => { if (coarse.matches && typing(e.target)) isl.classList.add("kbd"); });
  addEventListener("focusout", () => setTimeout(() => { if (!typing(document.activeElement)) isl.classList.remove("kbd"); }));
  // the tabs bar hides by body:has(input:focus) in CSS; body.kbd-open is the same for a browser WITHOUT :has only (a browser
  // with it never gets the class). A focused field removed from the page (copyText's textarea) sends no focusout in
  // Firefox / Safari: the class is re-checked on the next focusin, a press and every second — it must not stay (no tabs).
  if (!(window.CSS && CSS.supports && CSS.supports("selector(:has(*))"))){
    const kbdSync = () => { if (!typing(document.activeElement)) document.body.classList.remove("kbd-open"); };
    addEventListener("focusin", e => { if (typing(e.target)) document.body.classList.add("kbd-open"); else kbdSync(); });
    addEventListener("focusout", () => setTimeout(kbdSync));
    addEventListener("pointerdown", () => setTimeout(kbdSync), true);
    setInterval(() => { if (document.body.classList.contains("kbd-open")) kbdSync(); }, 1000);
  }
  // the system Back closes the keyboard but the field keeps its focus: no focusout comes, the island and the tabs bar
  // would stay hidden. The visual viewport tells: it shrank (keyboard up) and grew back (keyboard down) → drop the focus.
  // «Grew back» is measured from the smallest keyboard-open height, not from the full height: after Back the address bar
  // may stay expanded, so the viewport never quite reaches its full height again (and then the field would never blur).
  // The drop is debounced and re-checked: a short-lived rise (the keyboard still animating / a bounce) is not «closed».
  const vv = window.visualViewport;
  if (vv){
    let full = vv.height, up = false, kbdMin = Infinity, downT = 0;
    addEventListener("focusin", () => { if (coarse.matches && typing(document.activeElement) && !up){ full = vv.height; kbdMin = Infinity; } }, true);
    vv.addEventListener("resize", () => {
      const h = vv.height, ae = document.activeElement;
      if (!coarse.matches || !typing(ae)){ full = h; up = false; kbdMin = Infinity; clearTimeout(downT); return; }
      if (h > full) full = h;
      if (h < full - 150){ up = true; kbdMin = Math.min(kbdMin, h); clearTimeout(downT); }
      else if (up && h >= kbdMin + 100){
        clearTimeout(downT);
        downT = setTimeout(() => {
          if (!up || !typing(document.activeElement)) return;
          up = false; kbdMin = Infinity; document.activeElement.blur(); isl.classList.remove("away"); lastY = scrollY; cover();
        }, 150);
      }
    });
    addEventListener("orientationchange", () => { up = false; clearTimeout(downT); setTimeout(() => { full = vv.height; kbdMin = Infinity; }, 400); });
  }
  // a new screen starts at the top (show() scrolls there): the island is back
  new MutationObserver(() => { isl.classList.remove("away"); lastY = scrollY; cover(); }).observe(document.body, {attributes: true, attributeFilter: ["data-screen"]});
  // the results screen: a main button under it («📋 Скопировать отчёт», «🎯 Только ошибки», «🔁 Ещё раз», «🏠 Дальше» —
  // ghost, but they are the way out) → out of the way until the page moves. Checked when scrolling stops, on resize and
  // when the screen is re-drawn. Not on home (see cover()).
  const ACTION = ".btn:not(.ghost), #againBtn, #doneHomeBtn, #mistakesBtn";
  function cover(){
    if (getComputedStyle(isl).display === "none") return;
    // only on the results screen: on home («Уроки», «Словарь») a «▶ Играть» or a row's counters are under it nearly
    // always — the island was gone there all the time (2026-12-09). There the end of the page is free and scrolling
    // down moves it away, that is enough.
    if (document.body.dataset.screen !== "done"){ isl.classList.remove("cover"); return; }
    const x0 = isl.offsetLeft - 4, y0 = isl.offsetTop - 4, w = isl.offsetWidth + 8, h = isl.offsetHeight + 8;   // offsets: no transform
    let hit = false;
    for (const fx of [0.05, 0.3, 0.5, 0.7, 0.95]) for (const fy of [0.1, 0.5, 0.9]){
      const el = document.elementsFromPoint(x0 + w * fx, y0 + h * fy).find(e => !isl.contains(e) && e !== document.documentElement && e !== document.body);
      if (el && el.closest(ACTION) && !el.closest(".sheet")){ hit = true; break; }
    }
    isl.classList.toggle("cover", hit);
  }
  let t = 0;
  const later = () => { clearTimeout(t); t = setTimeout(cover, 140); };
  addEventListener("scroll", later, {passive: true});
  addEventListener("resize", later);
  new MutationObserver(later).observe($("#home"), {childList: true, subtree: true});
  new MutationObserver(later).observe($("#done"), {childList: true, subtree: true});
  later();
})();
