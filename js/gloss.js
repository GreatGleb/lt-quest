// LT Quest — word translations of the lessons that are not loaded in this browser (js/dict.js showed «—» for them).
// The progress keeps phrases, not translations of single words; the list of lessons comes without their words. The server collects the
// words of every lesson the player has begun / finished (server/routes/gloss.js, its own record, NOT in the progress); here they are only
// read, and kept in ltq_gloss_<nick> so that the dictionary has them at once, offline too. Nothing here writes the progress.
// Guest: his lessons are whole in the browser, nothing to ask.
let glossMem = {key: "", rev: "", l: {}, asked: null, maps: null};   // l: lesson id → {word as written: translation | [translations]}
const glossKey = () => CLOUD && AUTH ? ckey("ltq_gloss_" + AUTH.nick) : "";
function glossData(){
  const key = glossKey();
  if (glossMem.key !== key){
    const c = key && store.get(key, null), good = c && c.l && typeof c.l === "object";
    glossMem = {key, rev: good ? String(c.rev || "") : "", l: good ? c.l : {}, asked: null, maps: null};
  }
  return glossMem;
}
// lesson id → Map(key of the word → [translations]); worked out once
function glossMaps(){
  const M = glossData();
  if (!M.maps) M.maps = new Map(Object.entries(M.l).map(([id, w]) => { const m = new Map();
    Object.entries(w || {}).forEach(([x, g]) => { const k = norm(x); if (k) m.set(k, [...new Set([...(m.get(k) || []), ...[].concat(g).map(String)])]); });
    return [id, m]; }));
  return M.maps;
}
// the translation of the word k in a lesson that had the phrase tg ("" = not known) — for look-alike words (js/vocab.js senseOf)
function glossOfPhrase(tg, k){
  const M = glossMaps(); if (!M.size) return "";
  const ids = [(SRS.deck[tg] || {}).lesson_id, ...(progress.sessions || []).filter(x => x && (x.results || []).some(r => r && r.tg === tg)).map(x => x.lessonId)];
  for (const id of ids){ const g = M.has(id) && M.get(id).get(k); if (g && g.every(x => senseBy(k, x) === senseBy(k, g[0]))) return g[0]; }   // one meaning worded differently is one; both meanings in one lesson → the translation of the phrase decides
  return "";
}
// the lessons met here whose words we don't have
function glossMissing(){
  const M = glossData(), ids = new Set();
  (progress.sessions || []).forEach(x => x && x.lessonId && ids.add(x.lessonId));
  Object.values(SRS.deck).forEach(c => c.lesson_id && ids.add(c.lesson_id));
  return [...ids].filter(id => /^L[0-9a-z]{4,30}$/.test(id) && !Object.prototype.hasOwnProperty.call(M.l, id) && !(M.asked && M.asked.has(id)));
}
// nothing more to come from the server (js/vocab.js: only then a guess about a look-alike word may be written down)
const glossSettled = () => !glossKey() || !!(glossData().asked && !glossMissing().length);
let glossRun = null;                                          // {M: whose, p: Promise}
// once per page load, then only when a lesson without words has come; → true when something new came. A failure is silent: «—» stays, asked again next time.
function glossSync(){
  const M = glossData();
  if (!M.key || (M.asked && !glossMissing().length)) return Promise.resolve(false);
  if (glossRun && glossRun.M === M) return glossRun.p;       // a request of another player / course is not ours
  const run = {M};
  glossRun = run;
  return run.p = (async () => {
    let fresh = false;
    try {
      for (let i = 0; i < 10; i++){
        const miss = glossMissing(), r = await call("glosses", {have: M.rev});
        if (glossData() !== M) return false;                    // another player / course meanwhile
        if (r.glosses && typeof r.glosses === "object"){ M.l = r.glosses; M.rev = r.rev; M.maps = null; fresh = true; store.set(M.key, {rev: M.rev, l: M.l}); }
        if (r.more) continue;
        M.asked = new Set([...(M.asked || []), ...miss]); break;
      }
    } catch(e){}
    return fresh;
  })().finally(() => { if (glossRun === run) glossRun = null; if (glossData() === M && glossSettled()) wsFlush(M.key); });   // answers that waited (js/vocab.js)
}
// the dictionary is open → draw it again at the same place when the translations have come
function glossDict(){
  glossSync().then(fresh => { if (!fresh || document.body.dataset.screen !== "home" || activeTab !== "dict") return; dict.saved = dictPlace(); renderDict(); });
}
