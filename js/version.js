// LT Quest — new-version check (decision 2а): a newer site → a quiet reload, but only when nothing is lost by it.
// Release: `sh bump-version.sh` writes ONE new version into 4 places — APP_VERSION here, version.json, ?v= on every
// <script>/<link> of index.html (so a browser never mixes new and old files) and <meta name="ltq-version"> in index.html.
// The page's version is the META one: GitHub Pages ignores ?v=, so an OLD cached index.html may get a NEW js/version.js —
// its APP_VERSION would say «up to date» while the page is a mix. APP_VERSION = fallback only (an index.html without meta).
// How: version.json is fetched past every cache (start, the tab comes back, every 15 min). It differs from the page's →
// reload once the player is on the home page and idle. Before the reload the page itself is fetched with cache:"reload"
// (GitHub Pages lets browsers keep index.html for 10 min) → the reload gets the fresh index.html → fresh files.
// location.reload() keeps the address and the ‹ › history (js/nav.js).
// Never a loop: one attempt per version per tab (sessionStorage). Offline / no version.json / odd answer → nothing.
const APP_VERSION = "202612061635";
const PAGE_VERSION = (document.querySelector('meta[name="ltq-version"]') || {}).content || APP_VERSION;

const Ver = (() => {
  const TRIED = "ltq_ver_tried", EVERY = 15 * 60 * 1000;
  let want = null, last = 0, timer = null;
  // this load IS the reload of the <head> guard (a js/css of ours failed; it fetched the page past the cache too) →
  // the first check counts it as this tab's try for the version it finds: at most ONE reload, not guard + Ver
  let afterGuard = false;
  try { afterGuard = sessionStorage.getItem("ltq_load_just") === "1"; sessionStorage.removeItem("ltq_load_just"); } catch(e){}
  const typing = el => el && (el.isContentEditable || el.tagName === "TEXTAREA" || el.tagName === "SELECT" ||
    (el.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|file)$/.test(el.type)));
  // what a reload would cut: a lesson / its results, an open window, a field in use, typed text, a request on its way,
// progress that failed to save
  function busy(){
    const scr = document.body.dataset.screen;
    if (scr === "play" || scr === "done") return "screen";
    if (document.querySelector(".sheet:not(.hidden), .wpop.open, #auth.sheet-open:not(.hidden)")) return "window";   // + the sign-in sheet of the start screen
    if (typing(document.activeElement)) return "typing";
    // typed text: the import box, the prompt topic…; the login fields only on the login screen (they keep the nick after it)
    if ([...document.querySelectorAll("textarea:not([readonly]), #auth:not(.hidden) input")].some(f => f.value.trim())) return "text";
    if (typeof CALLS !== "undefined" && CALLS > 0) return "request";
    // a save that failed («⚠️ … ↻»): XP / SRS / attempt steps of a logged-in player live only in this page until it goes
    if ((typeof UNSAVED !== "undefined" && UNSAVED.size) || document.querySelector(".ld-retry")) return "unsaved";
    return "";
  }
  let going = false;
  const tried = () => { try { return sessionStorage.getItem(TRIED) === want; } catch(e){ return true; } };
  // true = nothing more to wait for (reloading now / no new version / this tab already tried it); false = busy, later
  function tryReload(){
    if (!want || going) return true;
    if (tried()){ stop(); return true; }   // reloaded for this version and still old (a cache we can't beat) → no loop
    if (window.LTQ_LOADFAIL) return false; // the <head> guard caught a failed js/css and is on it (its reload counts for us)
    if (busy()) return false;
    stop(); going = true;
    // reload only when the page came back OK: «online» yet no internet → stay (no mark: the next check tries again)
    fetch(location.pathname + location.search, {cache: "reload"}).then(r => {
      going = false;
      if (!r.ok) return;
      if (busy()){ wait(); return; }       // the player started something while the page was fetched
      try { sessionStorage.setItem(TRIED, want); } catch(e){ return; }
      location.reload();
    }, () => { going = false; });
    return true;
  }
  const stop = () => { clearInterval(timer); timer = null; };
  // busy → try again every 3 s (the screen changed, the window closed, the field was left)
  const wait = () => { if (!timer) timer = setInterval(tryReload, 3000); };
  async function check(){
    last = Date.now();
    const first = afterGuard; afterGuard = false;
    if (navigator.onLine === false) return;
    let v;
    try {
      const r = await fetch("version.json?t=" + Date.now(), {cache: "no-store"});
      if (!r.ok) return;
      v = String((await r.json()).v || "");
    } catch(e){ return; }
    if (!/^[\w.-]{1,40}$/.test(v) || v === PAGE_VERSION) return;
    want = v;
    if (first){ try { sessionStorage.setItem(TRIED, want); } catch(e){} return; }
    if (!tryReload()) wait();
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - last > 60000) check(); });
  setInterval(() => { if (document.visibilityState === "visible") check(); }, EVERY);
  check();
  return {check, busy, page: PAGE_VERSION, get want(){ return want; }};
})();
