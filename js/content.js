// LT Quest — the site's own lessons by course and translation language (Я6).
// content/<course>/<ntLang>/builtin.js calls BUILTIN.push(...) (js/core.js). Which files exist is said by the course config:
// LANG.content = [translation languages] (js/langs/<code>.js). The file for the current course + interface language
// (js/i18n.js uiNtLang) is loaded, else the course's Russian one, else nothing. init() waits for contentSync() before the
// first draw; a language / course switch calls it again (js/langpick.js) — BUILTIN is emptied and filled in place.
// contentExtra(pack, course, nt): the test fixture «☕ Café Quest» (tests/fixtures/starter.js) — a built-in lesson that
// belongs to one course + translation language too, and stays there when the others are shown.
const CONTENT = {key: "", run: null, extra: []};
// Я8 (N4): the file that is actually used for this course + interface language (its translation, else the Russian one, else none) —
// the key is course + that file, so a switch between two languages that use the same file changes nothing (no reload of BUILTIN).
function contentUse(){
  const nt = uiNtLang(), have = (LANG && LANG.content) || [];
  return have.includes(nt) ? nt : have.includes("ru") ? "ru" : null;
}
const contentKey = () => CURRENT_COURSE + "/" + (contentUse() || "-");
function contentExtra(pack, course, nt){
  BUILTIN.push(pack);
  CONTENT.extra.push({course, nt, pack: BUILTIN[BUILTIN.length - 1]});
}
function contentScript(src){
  return new Promise(res => {
    const s = document.createElement("script"), v = typeof APP_VERSION === "string" ? "?v=" + APP_VERSION : "";
    s.src = src + v; s.onload = () => { s.remove(); res(true); }; s.onerror = () => { s.remove(); res(false); };
    document.head.appendChild(s);
  });
}
// → true when BUILTIN changed (the screen shows it → draw again). One load at a time: a second call waits for the first;
// when the language changed meanwhile, the load is repeated for the new one.
function contentSync(){
  if (CONTENT.run) return CONTENT.run.then(() => contentSync());
  const key = contentKey();
  if (CONTENT.key === key) return Promise.resolve(false);
  const course = CURRENT_COURSE, use = contentUse();
  BUILTIN.length = 0;
  if (typeof reviewLessons === "object") Object.keys(reviewLessons).forEach(k => delete reviewLessons[k]);   // they hold the site's lessons in the old language
  const file = nt => contentScript(`content/${course}/${nt}/builtin.js`).then(ok => { if (!ok) BUILTIN.length = 0; return ok; });
  const hasRu = ((LANG && LANG.content) || []).includes("ru");
  let shown = use;                                    // what is really on the screen
  return CONTENT.run = (use ? file(use) : Promise.resolve(false)).then(async ok => {
    // the file of the interface language did not come (not published yet, a bad connection) → the Russian one meanwhile
    if (!ok && use && use !== "ru" && hasRu && await file("ru")) shown = "ru";
    CONTENT.extra.filter(e => e.course === course && e.nt === (shown || "ru")).forEach(e => Array.prototype.push.call(BUILTIN, e.pack));
    // Я8 (N3): a file that failed to load is not «done»: the key stays unset → the next sync / init() tries again (the chapters are not lost until a reload)
    if (ok || !use) CONTENT.key = key;
    CONTENT.run = null;
    return true;
  });
}
// the interface language changed: its translation of the site's lessons (if the course has one)
onUiLang(() => { contentSync().then(ch => { if (ch && document.body.dataset.screen === "home" && typeof renderHome === "function") renderHome(); }); });
