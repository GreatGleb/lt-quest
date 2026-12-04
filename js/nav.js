// LT Quest — site-wide ‹ › (back / forward over the PLACES of the site), on the browser history (History API):
// the header arrows, the browser arrows and the phone's system «Назад» all walk the same list.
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
// - The header (and the arrows) is hidden in a lesson: there the step arrows rule (see play.js / navbar rule).
// Dates: none stored. Login screen: never an entry.
const NAV_TABS = ["lessons", "dict", "add", "history", "rating", "profile"];
const NAV_SHEETS = {attemptsSheet: "Попытки", stepsSheet: "Шаги", promptSheet: "Промпт", vocabSheet: "Шкала A1–C2",
                    askSheet: "Запрос", askListSheet: "Запросы"};
{ const h = location.hash.slice(1); if (NAV_TABS.includes(h)) activeTab = h; }   // a reload: the same tab

const NAV = (() => {
  const KEY = "ltq_nav", $v = id => { const e = document.getElementById(id); return !!e && !e.classList.contains("hidden"); };
  let stack = [], i = -1, restoring = false, silent = 0, needSync = false, fresh = false;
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
  const canGo = dir => { for (let j = i + dir; j >= 0 && j < stack.length; j += dir) if (restorable(stack[j])) return j; return -1; };
  function label(p){
    if (!p) return "";
    if (p.s === "play") return p.review ? "повтор" : "урок «" + p.title + "»";
    if (p.s === "done") return "итоги урока";
    const b = document.querySelector(`#tabs button[data-tab="${p.tab}"]`);
    return (b ? b.textContent.trim() : p.tab) + (p.dv ? " · " + p.dv : "");
  }
  // the header arrows: grey when there is nowhere to go; the title says where (an idea from the DeepSeek mock-up)
  function ui(){
    const b = $("#navBack"), f = $("#navFwd"); if (!b) return;
    const jb = canGo(-1), jf = canGo(1);
    b.disabled = jb < 0; f.disabled = jf < 0;
    b.title = jb < 0 ? "Назад — некуда" : "Назад: " + label(stack[jb]);
    f.title = jf < 0 ? "Вперёд — некуда" : "Вперёд: " + label(stack[jf]);
    b.setAttribute("aria-label", b.title); f.setAttribute("aria-label", f.title);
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
    const fn = {attemptsSheet: "closeAttempts", stepsSheet: "closeSteps", promptSheet: "closePrompt", vocabSheet: "closeVocab",
                askSheet: "closeAsk", askListSheet: "closeAskList"};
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
            if (p.dv && dict.view !== p.dv){ if (dict.words.some(e => e.k === p.dv)) dictView(p.dv); }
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
        if (j >= 0 && j < stack.length){ history.go(dir); return; }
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
    restore(stack[i], i > from ? 1 : -1);
  });

  // what is watched: the screens, the tabs, the word view of the dictionary, the sheets
  const mo = new MutationObserver(sync);
  ["auth", "home", "play", "done", "tab-dict", ...Object.keys(NAV_SHEETS)].forEach(id => { const e = document.getElementById(id); if (e) mo.observe(e, {attributes: true, attributeFilter: ["class"]}); });
  document.querySelectorAll(".tab").forEach(e => mo.observe(e, {attributes: true, attributeFilter: ["class"]}));
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  $("#navBack").onclick = () => { const j = canGo(-1); if (j >= 0) history.go(j - i); };
  $("#navFwd").onclick = () => { const j = canGo(1); if (j >= 0) history.go(j - i); };

  return { sync, ui, get i(){ return i; }, get stack(){ return stack; }, current };
})();
