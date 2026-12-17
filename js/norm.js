// LT Quest — one name for the two sides of a phrase (Я2, 2026-12-17): `tg` = the target language (what is learned),
// `nt` = the native language (the translation). Before Я2 the fields were `lt` and `ru`; data and clients of the old format
// live on (old tabs, stored documents, ChatGPT answers, backup files), so EVERY input goes through this file:
//   norm*  — accept the old (`lt`/`ru`), the new (`tg`/`nt`) and `<lang code>` pairs (`es`/`ru`), return the NEW format;
//   old*   — the same shapes back to `lt`/`ru` (the server answers an old client — one that sends no `fmt: 2` — in it).
// Rules: pure functions, no mutation of the argument (a copy is returned), every other key is kept in its place (the key `lt`
// becomes `tg` at the same position), the new name wins when both exist, idempotent (norm(norm(x)) = norm(x)), never throws.
// ONE file for both sides: js/norm.js is loaded by the page (globals), server/norm.js is a byte copy (tests/ya2_norm.js compares).
// Shapes: sentence {lt,ru,…}; pack {sentences[], story?: [sentences] (a raw ChatGPT answer of «свой текст»)}; card (SRS) {lt,ru,…};
// progress {sentences: {text: {ru,…}}, acts: [{lt,ru,…}], sessions: [{results: [{lt,ru,…}]}]}; session (unfinished attempts)
// {packs: {key: pack}, attempts: [{warm: [sentence]}]} or the very old single {pack, queue: [{s}], warm: [sentence]};
// msg = a request body / an answer: the keys pack, packs, lesson, lessons, lessons-with-sentences, srs, progress, session.
// Keys of a map that are texts (progress.sentences, SRS deck by phrase) are DATA: never renamed.
(function (root) {
  const NEW = [['lt', 'tg'], ['ru', 'nt']], OLD = [['tg', 'lt'], ['nt', 'ru']];
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  // a `<code>` pair is taken only for a known language code or the course / ntLang hint: an unrelated short key (id, ex, k, n…) is never renamed
  const LANGS = new Set('es en de fr pl pt uk be cs sk lv et fi sv da nl ro bg sr hr sl hu tr el ar hi vi th fa ka hy az kk uz lb ga cy mt sq mk bs ca eu gl nb nn zh ja ko'.split(' '));
  const CODE = /^[a-z]{2,3}$/;
  // copy of o with the keys of `pairs` renamed in place; if both names exist the TARGET name wins (the other one is dropped)
  function ren(o, pairs) {
    if (!isObj(o)) return o;
    const out = {};
    for (const k of Object.keys(o)) {
      const p = pairs.find(x => x[0] === k);
      if (!p) { if (!(k in out)) out[k] = o[k]; continue; }
      if (Object.hasOwn(o, p[1])) continue;     // the target name exists: it wins, this one goes
      out[p[1]] = o[k];
    }
    return out;
  }
  const list = (a, f) => Array.isArray(a) ? a.map(f) : a;
  const mapVals = (m, f) => { if (!isObj(m)) return m; const o = {}; for (const k of Object.keys(m)) o[k] = f(m[k]); return o; };

  // ---- sentence: {lt,ru,…} → {tg,nt,…}; opts {course, ntLang}: which `<code>` keys are the two sides when lt/ru/tg/nt are missing
  function normSentence(s, opts) {
    if (!isObj(s)) return s;
    let o = ren(s, NEW);
    if (o.tg === undefined || o.nt === undefined) {       // a pair of language codes: {es: "…", ru: "…"} / {pl: "…", en: "…"}
      opts = opts || {};
      const codes = Object.keys(o).filter(k => CODE.test(k) && k !== 'tg' && k !== 'nt' && typeof o[k] === 'string' && o[k] !== '' && (LANGS.has(k) || k === opts.course || k === opts.ntLang));
      let tgK = null, ntK = null, pool = codes;
      const grab = k => { pool = pool.filter(x => x !== k); return k; };
      if (o.tg === undefined && o.nt === undefined) {
        if (pool.includes(opts.ntLang)) ntK = grab(opts.ntLang);
        if (pool.includes(opts.course)) tgK = grab(opts.course);
        if (!tgK && pool.length) tgK = grab(pool[0]);       // none named: the first one written is the target, the next the native
        if (!ntK && pool.length) ntK = grab(pool[0]);
      } else if (o.tg === undefined) tgK = pool.includes(opts.course) ? opts.course : pool.find(c => c !== opts.ntLang) || pool[0] || null;
      else ntK = pool.includes(opts.ntLang) ? opts.ntLang : pool.find(c => c !== opts.course) || pool[0] || null;
      const take = (k, name) => {                          // the code key becomes `name` at its own place
        if (!k || !(k in o)) return;
        const r = {};
        for (const x of Object.keys(o)) { if (x === k) r[name] = o[x]; else r[x] = o[x]; }
        o = r;
      };
      if (o.tg === undefined) take(tgK, 'tg');
      if (o.nt === undefined) take(ntK, 'nt');
    }
    return o;
  }
  const oldSentence = s => ren(s, OLD);

  // ---- pack (lesson): sentences[] and a raw `story[]`; anything else is kept as is
  function normPack(p, opts) {
    if (!isObj(p)) return p;
    const o = Object.assign({}, p);
    if (Array.isArray(o.sentences)) o.sentences = o.sentences.map(s => normSentence(s, opts));
    if (Array.isArray(o.story)) o.story = o.story.map(s => normSentence(s, opts));
    return o;
  }
  function oldPack(p) {
    if (!isObj(p)) return p;
    const o = Object.assign({}, p);
    if (Array.isArray(o.sentences)) o.sentences = o.sentences.map(oldSentence);
    if (Array.isArray(o.story)) o.story = o.story.map(oldSentence);
    return o;
  }

  // ---- SRS card
  const normCard = c => ren(c, NEW), oldCard = c => ren(c, OLD);
  // a list of cards, or the guest's deck {text: card}
  const normCards = c => Array.isArray(c) ? c.map(normCard) : mapVals(c, normCard);
  const oldCards = c => Array.isArray(c) ? c.map(oldCard) : mapVals(c, oldCard);

  // ---- progress (the whole blob)
  function convProgress(p, pairs) {
    if (!isObj(p)) return p;
    const o = Object.assign({}, p), f = x => ren(x, pairs);
    if (isObj(o.sentences)) o.sentences = mapVals(o.sentences, f);
    if (Array.isArray(o.acts)) o.acts = o.acts.map(f);
    if (Array.isArray(o.sessions)) o.sessions = o.sessions.map(s => isObj(s) && Array.isArray(s.results) ? Object.assign({}, s, { results: s.results.map(f) }) : s);
    return o;
  }
  const normProgress = p => convProgress(p, NEW), oldProgress = p => convProgress(p, OLD);

  // ---- session (unfinished attempts, js/attempts.js)
  function convSession(s, pk, sk) {
    if (!isObj(s)) return s;
    const o = Object.assign({}, s);
    if (isObj(o.packs)) o.packs = mapVals(o.packs, pk);
    if (Array.isArray(o.attempts)) o.attempts = o.attempts.map(a => isObj(a) && Array.isArray(a.warm) ? Object.assign({}, a, { warm: a.warm.map(sk) }) : a);
    if (isObj(o.pack)) o.pack = pk(o.pack);                // the very old single session
    if (Array.isArray(o.warm)) o.warm = o.warm.map(sk);
    if (Array.isArray(o.queue)) o.queue = o.queue.map(q => isObj(q) && isObj(q.s) ? Object.assign({}, q, { s: sk(q.s) }) : q);
    return o;
  }
  const normSession = (s, opts) => convSession(s, p => normPack(p, opts), x => normSentence(x, opts));
  const oldSession = s => convSession(s, oldPack, oldSentence);

  // ---- a whole message (request body / answer): by the keys it may carry
  function conv(m, f) {
    if (!isObj(m)) return m;
    const o = Object.assign({}, m);
    for (const k of ['pack', 'lesson']) if (isObj(o[k])) o[k] = f.pack(o[k]);
    for (const k of ['packs', 'lessons']) if (Array.isArray(o[k])) o[k] = o[k].map(x => isObj(x) ? f.pack(x) : x);   // an index entry has no sentences: unchanged
    if (Array.isArray(o.srs)) o.srs = o.srs.map(f.card);
    if (isObj(o.progress)) o.progress = f.progress(o.progress);
    if (isObj(o.session)) o.session = f.session(o.session);
    return o;
  }
  const normMsg = (m, opts) => conv(m, { pack: p => normPack(p, opts), card: normCard, progress: normProgress, session: s => normSession(s, opts) });
  const oldMsg = m => conv(m, { pack: oldPack, card: oldCard, progress: oldProgress, session: oldSession });

  const api = { normSentence, oldSentence, normPack, oldPack, normCard, oldCard, normCards, oldCards, normProgress, oldProgress,
    normSession, oldSession, normMsg, oldMsg };
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
