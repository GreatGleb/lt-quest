// LT Quest — «📖 Словарь» tab: every word met, its stage, translation and the phrase it was met in.
// Nothing is stored and nothing is asked from the server: the index is built from SRS.deck ∪ progress.sentences every
// time the tab is opened (cloud player and guest alike).
// - A word = wordKeys() of a phrase (js/vocab.js): exact form, diacritics kept (kavą ≠ kavos) — so «Все» = «Слов из пройденных уроков» on the home card.
// - Stage of a word, over all phrases that contain it:
//     🎓 learned  — some phrase SRS.isMastered (same rule as «Выучено» on the home card);
//     🌱 learning — all the others (Все − Выучены);
//     ⚠️ problem  — this WORD was answered wrong and not right since (progress.wstat, js/vocab.js wsProblem: only the
//                   word an exercise really asked — not every word of a phrase with a mistake);
//     🔁 due      — the form is in a phrase due today and not secure in another phrase (≥ 7 days, not due) — the same
//                   rule as the teal mark in the lesson text (js/duewords.js dueWords; meaningful words only).
// - 🎯 Тренировать (step 4.7, B6 — the separate word training of the dictionary, apart from 🔁 / ⚠️ rounds):
//   «🎯 Тренировать все слова (N)» — always, when some word is in an SRS card: every word (scope = null);
//   «🎯 Тренировать эти слова (N)» — on any chip / search: the words of the list (not shown on «Все» with an empty
//   search — that is the same as «все слова»); «🎯 Тренировать слово» — in any opened word.
//   Starts the review screen in mode "words" (js/review.js startWordsReview, wordOrder): mistakes → words due → the
//   other words → familiar ones and names, 🎓 only when nothing else is left; phrases picked for these exact forms, the gap on the target word; endless («Ещё N»).
//   Only words that are in an SRS card can be trained (a review needs a card).
// - The phrases show the ⚠️ / 🔁 words of the text too (≤ 3 per phrase, js/duewords.js focusMarks), the word itself — <mark>.
//     📌 pinned   — marked by the player for new stories (js/pins.js); its chip is there only when something is marked.
//   ⚠️ and 🔁 are tags on top of 🎓 / 🌱; the row badge: ⚠️ > 🔁 > 🎓 > 🌱.
// - Word translation: s.words of lessons already in the browser (no extra requests); else the words the server collected (js/gloss.js); none → «—».
// - Two different words written the same (LANG.homo: kelias «дорога» / «несколько») = two cards: e.k — the letters (the same), e.id — the
//   card (js/vocab.js senseOf); each has its own phrases, translation, relatives, 👁, ⚠️, 🔁, 🎓, 📌 and 🎯 training.
// - One word translated differently in different phrases (už «за» / «для») = one card with all its translations (dictMeanings).
// - 📖 «Встретилось в N фразах»: how many distinct phrases contain this exact form (one per phrase, repeats not counted).
// - Order: «Новые» (default — by the date the word came into the dictionary: the first finished lesson with it, ISO
//   time, then its phrase's place in that lesson and its place in the phrase; no session → the SRS card day), «Редкие»
//   (the fewest meetings first — progress.wstat, js/vocab.js: every time the word was read / answered, so one phrase
//   trained 30 times = 30; a tie → the newest) or «А–Я»;
//   kept in ltq_dictsort.
// - Phrases of a word: newest first — date of a phrase = the latest of its SRS card (last answer / added),
//   progress.sentences[lt].last and the lesson sessions that had it (progress.sessions[].results), all ISO.
//   The row opens with the 3 newest; «Все фразы (N) →» = the word view inside this tab (30 at a time).
// - Under each phrase: the lesson it was last met in («Глава · Урок k/n» for a chapter) with ▶ (start / resume it,
//   🔒 when the chapter lesson is locked) and «в списке» (the lessons tab: chapter open, the row lit, «← В словарь»);
//   «+ ещё в N уроках» opens the other lessons of the phrase with the same buttons. A lesson that is gone: grey, no buttons.
// - «Формы» / «Однокоренные»: the met forms and relatives of the word (js/family.js), a tap = that word in the list, opened and scrolled to
//   (dictGo): a search is cleared, a chip gives way to «Все» only when the word is not under it.
// - Leaving the tab (another tab, a lesson, a review…) keeps the place: stage, search, sort, open word, word view and
//   the top visible word (anchor — new words after a lesson don't shift it). Page memory only.
// - The list is drawn 100 rows at a time; more come when its end scrolls into view (or «Показать ещё»).
const DICT_PAGE = 100;
const DICT_STAGE_KEYS = ["all", "learned", "learning", "problem", "due", "pinned"];   // data; the labels are texts: dictStages()
const dictStages = () => [["all", t("words.dict.stageAll")], ["learned", t("words.dict.stageLearned")], ["learning", t("words.dict.stageLearning")],
  ["problem", t("words.dict.stageProblem")], ["due", t("words.dict.stageDue")], ["pinned", t("words.pins.stage")]];
const DICT_BADGE = {problem: "⚠️", due: "🔁", learned: "🎓", learning: "🌱"};
const dictBadgeTitle = s => ({problem: t("words.dict.badgeProblem"), due: t("words.dict.badgeDue"), learned: t("words.dict.badgeLearned"), learning: t("words.dict.badgeLearning")})[s];
const DICT_VIEW_PAGE = 30;
let dict = {stage: "all", q: "", sort: store.get("ltq_dictsort", "new"), shown: DICT_PAGE, open: "", view: "", vShown: DICT_VIEW_PAGE,
            words: [], list: [], obs: null, dw: null, saved: null, listSaved: null, back: false, idx: null};

// ---------- lessons of a phrase ----------
// id → {l, g} for the lessons I can play now (chapter groups give k / n and the lock)
function dictLessonIndex(){
  const idx = new Map(), byPack = new Map();
  lessonGroups(allLessons(false, true)).forEach(g => g.lessons.forEach(l => {
    const x = {l, g};
    if (l.id) idx.set(l.id, x);
    if (!byPack.has(l.pack)) byPack.set(l.pack, x);
  }));
  return {idx, byPack};
}
// (a continuation of a chapter, js/append.js, is labelled by its own name)
function dictLessonOf(ref){
  const I = dict.idx, x = (ref.id && I.idx.get(ref.id)) || (ref.pack && I.byPack.get(ref.pack)) || null;
  if (!x){ const a = archivedInfo(ref.id); return {gone: true, id: ref.id || "", label: ref.pack || (a && a.title) || t("words.dict.urok"), why: archivedWhy(ref.id)}; }
  const c = chapterOf(x.l);
  return {l: x.l, g: x.g, label: c && !c.base ? t("words.dict.urok2", {title: c.title, k: c.k, n: c.n}) : x.l.pack, locked: lessonLocked(x.g, x.l), k: x.l._k};
}

// ---------- index ----------
// the other meanings of a word among the glosses it was met with, without the ones that only word the first gloss differently
// (идёт / идут, «снова» / «снова, опять», grammar notes, a dictionary form): [«за — предлог», «для, ради»] → [«для», «ради»]
// i18n-ignore: matches the Russian glosses of the lesson content (data)
const DICT_GRAM = /падеж|\d.{0,3}лиц|множеств|единств|артикл|предлог|частиц|возвратн|вспомог|выражени|прош\.|наст\.|мн\.|ед\.|(муж|жен|средн?)\S* род|^(вин|род|дат|тв|мест|местн|им|пр|зв)\S*\.? ?п\.|^(имя|название)(\s|$)/;
function dictMeanings(first, all){
  const cyr = /[а-яё]/i.test(first), fold = s => s.toLowerCase().replace(/ё/g, "е");
  const atoms = g => { const a = String(g).replace(/\([^)]*\)/g, " ").split(/\s[—–]\s/)[0].split(/[,;/]|\s\/\s/).map(x => x.replace(/[«»"…]/g, "").replace(/\s+/g, " ").trim());
    return (cyr ? a.filter(x => /^[^a-z]*[а-яё][^a-z]*$/i.test(x) && !DICT_GRAM.test(fold(x))) : a.slice(0, 1).map(x => x.replace(/^(to|the|an?) /i, ""))).filter(Boolean); };
  const near = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; const n = Math.min(a.length, b.length); return a === b || (i >= 2 && (i > n / 2 || (n > 3 && i === n / 2))); };
  const same = (x, y) => { const X = fold(x).split(" "), Y = fold(y).split(" "), long = w => w.length > 3;
    return fold(x) === fold(y) || (X.length === 1 && Y.length === 1 ? near(X[0], Y[0]) : X.some(a => Y.some(b => a === b ? long(a) || X.length === 1 || Y.length === 1 : long(a) && long(b) && near(a, b)))); };
  const have = atoms(first), out = [];
  if (have.length) all.forEach(g => { if (!DICT_NAME_MARK.test(g)) atoms(g).forEach(x => { if (out.length < 3 && !have.some(y => same(x, y))){ have.push(x); out.push(x.charAt(0).toLowerCase() + x.slice(1)); } }); });
  return out;
}
// A word is shown by its "display" form, not by the normalized key; ordinary words stay lower case. A word keeps its
// capital (proper noun) when:
//  - in some lesson known to the browser its translation (s.words) is marked «(имя…» / «(название…» (first word in brackets: «(имя, муж.)», «(название; …)») — the mark the
//    prompts ask ChatGPT for (js/prompt.js, js/owntext.js, content/*/*/builtin.js); this works even when the name only ever
//    stands first in a sentence («Ana gyvena Vilniuje.»). The capital form: the s.words key (stripped like tokens()), or the form in the
//    phrase, or the key with its first letter raised;
//  - or it is written with a capital in a non-sentence-initial place («gyvena Vilniuje»).
// "Sentence-initial": the first word of a phrase, a word after [:.!?…], after a speech dash «—», and the first word
// after an opening quote „ " « — always, even a single quoted word: «Jis sakė „Labas“ ir išėjo.» does not make
// «labas» a name; a quoted name («kavinėje „Saulė“») keeps its capital only through the «(название)» mark.
const DICT_SENT_END = /[:.!?…]$/, DICT_END_QUOTES = /[“”"»]+$/;
// i18n-ignore: matches the Russian glosses of the lesson content (data)
const DICT_OPEN = /^[„"«]/, DICT_NAME_MARK = /\((имя|название|name|title)[\s,;:)]/i;   // the mark = the first word in brackets: «(имя, муж.)», «(название; …)»; English glosses: «(name)», «(title; …)»
function dictWordShows(tg){
  const out = [];
  let start = true;
  for (const w of String(tg || "").split(/\s+/)){
    const raw = w.replace(/^[„"«(]+|[.,!?;:…"»“)]+$/g, "");   // same stripping as tokens() (js/core.js)
    if (!raw) continue;
    out.push({raw, initial: DICT_OPEN.test(w) || start});
    // a dash introduces direct speech — the next word starts a sentence; it must not clear the flag
    start = DICT_SENT_END.test(w.replace(DICT_END_QUOTES, "")) || /^[—–-]+$/.test(raw);
  }
  return out;
}
// B5: the honest forecast for a card — the BEST case over every path of clean answers given on the review day (date =
// next_review, or today when overdue) by the real rules (SRS.answer / SRS.isMastered), with the exercise the review
// really picks: a young card (interval < MATCH_YOUNG, js/review.js reviewExercise) gets 🔗 match (3+ words) / 🎧 listen
// (sound on) / the active one at random — a passive answer grows the interval less; an older card gets an active one.
// Returns {lo, loDate, next}: at least lo more reviews, learned not before loDate (both are true lower bounds: no path
// does better), the card's next review day; null = no date. The worst case is not shown: it depends on luck and sound.
// The search is memoized by (interval, ease, active answer yet, day, exercises) — the rest of the card doesn't matter
// on the review day (elapsed ≥ interval, never the same day as the last answer).
const dictMemo = {key: "", m: new Map()};
function dictPlan(c){
  if (!c || !c.next_review || SRS.isMastered(c)) return null;
  const today = SRS.dayKey(), n = tokens(c.tg).length, base = n < 2 ? "type" : "build";
  const young = [...(n >= 3 ? ["match"] : []), ...(typeof listenOn === "function" && listenOn() ? ["listen"] : []), base];
  if (dictMemo.key !== today){ dictMemo.key = today; dictMemo.m.clear(); }
  const best = (card, depth) => {                         // → {lo, loDate} from this card, or null (no path within reach)
    if (SRS.isMastered(card)) return {lo: 0, loDate: card.last_review};
    if (depth >= 40) return null;
    let day = card.next_review < today ? today : card.next_review;
    if (day === card.last_review) day = SRS.addDays(day, 1);            // already answered that day → only the next one moves it
    const opts = card.interval < MATCH_YOUNG ? young : [base];
    const key = [card.interval, card.ease, card.active_ok > 0 ? 1 : 0, day, opts.join()].join("|");
    if (dictMemo.m.has(key)) return dictMemo.m.get(key);
    let r = null;
    for (const ex of opts){
      const sim = {x: {...card}}, x = best(SRS.answer(sim, "x", true, ex, day), depth + 1);
      if (!x) continue;
      if (!r) r = {lo: x.lo + 1, loDate: x.loDate};
      else { r.lo = Math.min(r.lo, x.lo + 1); if (x.loDate < r.loDate) r.loDate = x.loDate; }
    }
    dictMemo.m.set(key, r);
    return r;
  };
  const r = best({...c, tg: "x"}, 0);
  return r && {...r, next: c.next_review < today ? today : c.next_review};
}
// B5 note of a word (HTML). The word is learned with its FIRST learned phrase: «не раньше» = the earliest loDate over
// its phrases, the reps are those of that phrase; the next review = the soonest of its phrases.
const dictDay = d => d === SRS.dayKey() ? t("words.dict.segodnya") : d === SRS.addDays(SRS.dayKey(), 1) ? t("words.dict.zavtra") : dayLabel(d);
// Plain words, no icon codes / «→ ≥ ·» (Глеб); what counts (a clean answer on a review day) is said in the same sentence;
// when «не раньше» is the next review day itself, the date is said once.
function dictNote(e){
  if (e.learned) return t("words.dict.slovoUzheVyucheno");
  const ps = e.phrases.map(x => x.card && dictPlan(x.card)).filter(Boolean);
  if (!ps.length) return e.card ? t("words.dict.povtorEscheNaznachen")
    : t("words.dict.povtorEscheNaznachenOn");
  const p = ps.slice().sort((a, b) => a.loDate.localeCompare(b.loDate) || a.lo - b.lo)[0];
  const next = ps.map(x => x.next).sort()[0], day = d => dictDay(d).replace(/ /g, "\u00a0");   // a date never breaks inside
  return t("words.dict.vyuchennogoEscheMinimumBez", {count: tn("words.dict.vernyhOtvetov", p.lo), lo: p.lo === 1
    ? t("words.dict.denPovtora") : t("words.dict.dniPovtorov"), loDate: p.loDate === next ? "" : t("words.dict.ranshe", {day: day(p.loDate)}), day: day(next)});
}
function dictBuild(){
  const phrases = new Map();                                     // lt → {lt, ru, card}
  Object.values(SRS.deck).forEach(c => phrases.set(c.tg, {tg: c.tg, nt: c.nt || "", card: c}));
  Object.entries(progress.sentences || {}).forEach(([tg, r]) => {
    const p = phrases.get(tg);
    if (p){ if (!p.nt) p.nt = (r && r.nt) || ""; }
    else phrases.set(tg, {tg, nt: (r && r.nt) || "", card: null});
  });
  // lesson sentences already in the browser: their word glosses and phrase translations
  const pools = [...lessons, ...Object.values(lessonCache), ...Object.values(AT.packs),
                 ...(typeof reviewLessons === "object" ? Object.values(reviewLessons) : []), ...BUILTIN];
  const sentOf = new Map(), anyGloss = new Map(), allGloss = new Map();   // allGloss: key → every gloss of the form (js/family.js)
  const named = new Map();                                       // key → capital form of a word glossed «(имя)» / «(название)»
  pools.forEach(P => (P && P.sentences || []).forEach(s => {
    if (!s || !s.tg) return;
    if (!sentOf.has(s.tg)) sentOf.set(s.tg, s);
    Object.entries(s.words || {}).forEach(([w, tr]) => {
      const k = norm(w); if (!k || !tr) return;
      if (!anyGloss.has(k)) anyGloss.set(k, String(tr));
      if (!allGloss.has(k)) allGloss.set(k, new Set());
      allGloss.get(k).add(String(tr));
      if (named.has(k) || !DICT_NAME_MARK.test(String(tr))) return;
      const raw = String(w).trim().replace(/^[„"«(]+|[.,!?;:…"»“)]+$/g, ""), inText = /^\p{Lu}/u.test(raw) ? "" : tokens(s.tg).find(t => norm(t) === k && /^\p{Lu}/u.test(t));
      named.set(k, /^\p{Lu}/u.test(raw) ? raw : inText || k.charAt(0).toUpperCase() + k.slice(1));
    });
  }));
  // lessons not loaded here: their words as the server keeps them; what is loaded wins
  const stored = typeof glossMaps === "function" ? glossMaps() : new Map();
  stored.forEach(m => m.forEach((gs, k) => gs.forEach(g => {
    if (!anyGloss.has(k)) anyGloss.set(k, g);
    if (!allGloss.has(k)) allGloss.set(k, new Set());
    allGloss.get(k).add(g);
    if (!named.has(k) && DICT_NAME_MARK.test(g)) named.set(k, k.charAt(0).toUpperCase() + k.slice(1));
  })));
  const dw = dict.dw = dueWords();
  // lt → {lesson key → {id, pack, when}}: from the finished lesson sessions, then the lesson of the SRS card
  const met = new Map(), meet = (tg, id, pack, when) => {
    if (!phrases.has(tg) || (!id && !pack)) return;
    let m = met.get(tg); if (!m) met.set(tg, m = new Map());
    const key = id || "p:" + pack, o = m.get(key);
    if (!o) m.set(key, {id, pack, when: when || ""}); else { if (String(when) > String(o.when)) o.when = when; if (!o.pack) o.pack = pack; }
  };
  // lt → when it first came into the dictionary: the first finished lesson that had it (ISO time + place in the lesson)
  const first = new Map(), p4 = n => String(n).padStart(4, "0");
  (progress.sessions || []).forEach(x => (x.results || []).forEach((r, i) => {
    if (!r) return;
    meet(r.tg, x.lessonId || "", x.pack || "", x.date || "");
    const key = x.date ? String(x.date) + "#" + p4(i) : "";
    if (key && phrases.has(r.tg) && (!first.has(r.tg) || key < first.get(r.tg))) first.set(r.tg, key);
  }));
  Object.values(SRS.deck).forEach(c => meet(c.tg, c.lesson_id || "", "", c.added || ""));
  dict.idx = dictLessonIndex();
  // ids of lessons that are not in my list and the server didn't say why (e.g. the lesson of an SRS card) → ask it once
  const unknown = [...met.values()].flatMap(m => [...m.values()].map(r => r.id)).filter(id => id && !dict.idx.idx.has(id) && !archivedWhy(id));
  // the answer redraws only those grey lines (a full redraw would close the word / the word view the player has open)
  if (unknown.length) askArchived(unknown).then(got => { if (got) document.querySelectorAll("#dictList .dl.gone[data-gone]").forEach(b => {
    const id = b.dataset.gone, w = b.querySelector(".dl-why"), a = archivedInfo(id);
    if (w && archivedWhy(id)) w.textContent = archText(id) + " ›";
    if (a && a.title && b.dataset.goneTitle === t("words.dict.urok")){ b.dataset.goneTitle = a.title; const nm = b.querySelector(".dl-name"); if (nm) nm.textContent = "📚 " + a.title; }
  }); });
  pinMoveOld();
  const words = new Map();
  const shows = new Map();                                      // key → first capitalized form in a non-initial place (proper noun)
  phrases.forEach(p => {
    const c = p.card, s = sentOf.get(p.tg), r = (progress.sentences || {})[p.tg];
    if (!p.nt && s && s.nt) p.nt = s.nt;
    p.refs = [...(met.get(p.tg) || new Map()).values()].sort((a, b) => String(b.when).localeCompare(String(a.when)));
    p.added = first.get(p.tg) || (c && c.added ? String(c.added) : "");   // no lesson session → the SRS card day
    p.when = [c && c.last_review, c && c.added, r && r.last, p.refs[0] && p.refs[0].when].filter(Boolean).map(String).sort().pop() || "";
    const mastered = !!c && SRS.isMastered(c);
    dictWordShows(p.tg).forEach(({raw, initial}) => {
      const k = norm(raw); if (!/\p{L}/u.test(k)) return;
      let sh = shows.get(k); if (!sh) shows.set(k, sh = {cap: ""});
      if (!initial && /^\p{Lu}/u.test(raw) && !sh.cap) sh.cap = raw;
    });
    wordKeys(p.tg).forEach((k, i) => {
      const g = s ? glossFor(s, tokens(p.tg).find(w => norm(w) === k) || k) : "", id = senseOf(p.tg, k);
      let e = words.get(id);
      if (!e) words.set(id, e = {k, id, phrases: [], learned: false, due: dw.due.has(id), card: false, nt: "", nts: [], added: ""});
      const ak = !p.added ? "" : first.has(p.tg) ? p.added + "#" + p4(i) : p.added;   // in a lesson: the word's own place breaks the tie
      if (ak && (!e.added || ak < e.added)) e.added = ak;
      if (!e.phrases.includes(p)) e.phrases.push(p);
      e.learned = e.learned || mastered; e.card = e.card || !!c;
      const gs = g ? [String(g)] : p.refs.map(r => (stored.get(r.id) || new Map()).get(k)).find(Boolean) || [];
      gs.forEach(x => { if (!g && homoOf(k) && senseBy(k, x) !== id) return; if (!e.nt) e.nt = x; if (!e.nts.includes(x)) e.nts.push(x); });
    });
  });
  const out = [...words.values()];
  out.forEach(e => {
    if (homoOf(e.k)) e.gl = new Set([...(allGloss.get(e.k) || []), ...e.nts].filter(g => senseBy(e.k, g) === e.id));
    if (!e.nt) e.nt = (e.gl ? [...e.gl][0] : anyGloss.get(e.k)) || "";
    e.nt1 = e.nt; e.nt = [e.nt, ...dictMeanings(e.nt, e.nts)].join("; ");
    e.phrases.sort((a, b) => String(b.when).localeCompare(String(a.when)));
    e.when = e.phrases[0].when; e.n = e.phrases.length; e.problem = wsProblem(e.id); e.pinned = isPinned(e.id); e.seen = wsGet(e.id)[0];
    e.stage = e.problem ? "problem" : e.due ? "due" : e.learned ? "learned" : "learning";
    e.plain = plain(e.k); e.ntLow = e.nt.toLowerCase();
    const sh = shows.get(e.k); e.disp = named.get(e.k) || (sh && sh.cap) || e.k;   // proper noun keeps its capital; the key stays lower case for grouping/search
  });
  famSync(out, allGloss);
  return out;
}
const dictAbc = (a, b) => a.k.localeCompare(b.k, LANG.sortLocale) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
// «Новые»: by the moment the word came into the dictionary, the newest on top (later in the same lesson = newer)
const dictNew = (a, b) => String(b.added).localeCompare(String(a.added)) || dictAbc(a, b);
// «Редкие»: the words the player has seen the fewest times on top
const dictRare = (a, b) => a.seen - b.seen || dictNew(a, b);
const dictSort = list => list.sort(dict.sort === "abc" ? dictAbc : dict.sort === "rare" ? dictRare : dictNew);
const dictIn = (e, stage) => stage === "all" || (stage === "learned" ? e.learned : stage === "learning" ? !e.learned : e[stage]);
function dictCounts(words){
  const n = {all: 0, learned: 0, learning: 0, problem: 0, due: 0, pinned: 0};
  words.forEach(e => DICT_STAGE_KEYS.forEach(s => { if (dictIn(e, s)) n[s]++; }));
  return n;
}
// the search: Lithuanian word (diacritics optional: «kava» finds kavą) or its Russian translation
function dictMatch(e, q){
  if (!q) return true;
  const ql = q.toLowerCase(), qp = plain(q);
  return e.k.includes(ql) || (qp && e.plain.includes(qp)) || e.ntLow.includes(ql);
}

// ---------- drawing ----------
function renderDict(){
  dict.words = dictBuild();
  const n = dictCounts(dict.words);
  $("#dictRead").innerHTML = t("words.dict.prochitanoVsego", {read: fmtNum(wordsState().read)});   // the counter, as in the 🎯 pop-over
  if (dict.stage === "pinned" && !n.pinned) dict.stage = "all";
  dictChipsDraw(n);
  $("#dictSearch").value = dict.q;
  dictSort(dict.words);
  dictSortUI();
  if (typeof glossDict === "function") glossDict();
  const sv = dict.saved; dict.saved = null;
  if (!sv) return dictFilter();
  // back to the place the player left
  dict.list = dict.words.filter(e => dictIn(e, dict.stage) && dictMatch(e, dict.q.trim()));
  dict.listSaved = sv.listSaved;
  if (sv.view && dict.words.some(e => e.id === sv.view)){ dictView(sv.view, sv.vShown); window.scrollTo(0, sv.y); return; }
  dict.shown = sv.shown; dict.open = sv.open; dict.view = "";
  dictDrawList(sv);
}
// the filter chips; «📌 Для историй» only when something is marked
function dictChipsDraw(n = dictCounts(dict.words)){
  $("#dictChips").innerHTML = dictStages().filter(([s]) => s !== "pinned" || n.pinned || dict.stage === s).map(([s, label]) => `<button data-st="${s}" class="${dict.stage === s ? "on" : ""}">${label} (${fmtNum(n[s])})</button>`).join("");
  $("#dictChips").querySelectorAll("button").forEach(b => b.onclick = () => { dict.stage = b.dataset.st; dictFilter(); });
}
function dictFilter(){
  dict.list = dict.words.filter(e => dictIn(e, dict.stage) && dictMatch(e, dict.q.trim()));
  dict.shown = DICT_PAGE; dict.open = ""; dict.view = ""; dict.listSaved = null;
  dictDrawList();
}
// the word list (dict.shown rows, dict.open opened); at = a saved place → scroll to its anchor word
function dictDrawList(at){
  $("#tab-dict").classList.remove("dv-on");
  $("#dictChips").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.st === dict.stage));
  dictTrainUI();
  const box = $("#dictList");
  box.innerHTML = dict.list.length ? "" : `<div class="muted dict-empty">${!dict.words.length
    ? t("words.dict.pokaPustoSlovaPoyavyatsya")
    : dict.q.trim() ? t("words.dict.nichegoNashlos") : t("words.dict.etoyGruppePokaNet")}</div>`;
  const open = dict.open; dict.open = "";
  dictMore(0);
  const row = open && box.querySelector(`.dw[data-k="${CSS.escape(open)}"] .dw-row`);
  if (row) dictToggle(row);
  if (!at) return;
  const a = at.anchor && box.querySelector(`.dw[data-k="${CSS.escape(at.anchor.k)}"]`);
  if (a) window.scrollTo(0, window.scrollY + a.getBoundingClientRect().top - at.anchor.off);
  else window.scrollTo(0, at.y);
}
// the place in the tab: called when the player leaves it (home.js setTab / show) and before the word view
function dictPlace(){
  let anchor = null;
  if (!dict.view) for (const w of document.querySelectorAll("#dictList .dw")){
    const r = w.getBoundingClientRect();
    if (r.bottom > 0){ anchor = {k: w.dataset.k, off: r.top}; break; }
  }
  return {shown: dict.shown, open: dict.open, view: dict.view, vShown: dict.vShown, y: window.scrollY, anchor, listSaved: dict.listSaved};
}
function dictLeave(){ if (!$("#home").classList.contains("hidden") && !$("#tab-dict").classList.contains("hidden")) dict.saved = dictPlace(); }

// ---------- the word view: all phrases of a word ----------
function dictView(id, shown){
  const e = dict.words.find(x => x.id === id), k = senseWord(id); if (!e) return;
  if (!dict.view) dict.listSaved = dictPlace();
  dict.view = id; dict.vShown = shown || DICT_VIEW_PAGE;
  $("#tab-dict").classList.add("dv-on");
  if (dict.obs) dict.obs.disconnect();
  const n = e.phrases.length;
  $("#dictList").innerHTML = t("words.dict.slovaryu", {disp: esc(e.disp || k), k: esc(k), v: dictBadgeTitle(e.stage), v2: DICT_BADGE[e.stage], count: tn("words.dict.fraz", n, {n: fmtNum(n)}), nt: esc(dictNt(e))});
  $("#dvList").insertAdjacentHTML("beforebegin", famHTML(e));   // the phrases may be many: above them
  $("#dvBack").onclick = dictViewClose;
  dictViewMore(e, 0);
  if (!shown){ const t = $("#tab-dict").getBoundingClientRect().top; if (t < 0) window.scrollBy(0, t - 8); }   // its top in sight
}
function dictViewMore(e, from){
  const box = $("#dvList"), old = $("#dvMoreBtn"); if (old) old.remove();
  box.insertAdjacentHTML("beforeend", e.phrases.slice(from, dict.vShown).map(p => dictPhrase(p, e.k)).join(""));
  if (dict.obs) dict.obs.disconnect();
  if (dict.vShown < e.phrases.length){
    box.insertAdjacentHTML("afterend", t("words.dict.pokazatEsche", {length: fmtNum(e.phrases.length - dict.vShown)}));
    const more = $("#dvMoreBtn"), next = () => { const f = dict.vShown; dict.vShown += DICT_VIEW_PAGE; dictViewMore(e, f); };
    more.onclick = next;
    if ("IntersectionObserver" in window){
      dict.obs = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) next(); }, {rootMargin: "300px"});
      dict.obs.observe(more);
    }
  }
}
function dictViewClose(){
  const sv = dict.listSaved; dict.listSaved = null; dict.view = "";
  if (!sv){ dictFilter(); return; }
  dict.shown = sv.shown; dict.open = sv.open;
  dictDrawList(sv);
}

// a form / relative was tapped: its row in the list, opened, right under the sticky header, lit for a moment
function dictGo(id){
  const e = dict.words.find(x => x.id === id); if (!e) return;
  const find = () => document.querySelector(`#dictList .dw[data-k="${CSS.escape(id)}"]`);
  const stage = dictIn(e, dict.stage) ? dict.stage : "all";
  if (dict.view || dict.q || stage !== dict.stage || !find()){
    dict.q = ""; $("#dictSearch").value = ""; dict.stage = stage; dict.view = ""; dict.listSaved = null;
    dict.list = dict.words.filter(x => dictIn(x, stage));
    dict.shown = Math.max(DICT_PAGE, dict.list.indexOf(e) + 30); dict.open = "";      // some rows below it, so that it can come to the top
    dictDrawList();
  }
  const w = find(), row = w.querySelector(".dw-row");
  if (!w.classList.contains("open")) dictToggle(row);
  for (let n = 0; n < 2; n++){                                                          // twice: the header sticks only after the first scroll
    const under = ["header", "#tabs"].map(s => $(s)).filter(x => x && getComputedStyle(x).position === "sticky").map(x => x.getBoundingClientRect()).filter(r => r.top < innerHeight / 3).map(r => r.bottom);
    window.scrollBy({top: w.getBoundingClientRect().top - Math.max(0, ...under) - 12, behavior: "instant"});
  }
  row.focus({preventScroll: true});
  w.classList.add("dw-hl"); setTimeout(() => w.classList.remove("dw-hl"), 2000);
}

// ---------- to a lesson ----------
function dictPlay(l, btn){ dictLeave(); playLesson(l, false, null, btn); }
// the lessons tab with this lesson in sight: default filters, its chapter / fold open, the row lit; «← В словарь» on top
function dictShowLesson(l){
  dictLeave();
  filt.level = "all"; filt.q = ""; filt.sort = "new"; $("#lessonSearch").value = "";
  const g = lessonGroups(allLessons(false, true)).find(x => x.lessons.some(y => y === l || (l.id && y.id === l.id)));
  if (g && g.chapter){ const m = store.get(ckey("ltq_chopen"), {}); m[g.key] = true; if (g.bookKey) m[g.bookKey] = true; store.set(ckey("ltq_chopen"), m); }
  setTab("lessons");
  dict.back = true; $("#dictBackBtn").classList.remove("hidden");
  const row = l.id ? $(`#packList .pk[data-lid="${CSS.escape(l.id)}"]`) : null;
  if (!row) return;
  const fold = row.closest(".fold"); if (fold && !fold.classList.contains("open")){ fold.classList.add("open"); foldOpen[fold.dataset.fold] = true; }
  row.classList.add("pk-hl"); setTimeout(() => row.classList.remove("pk-hl"), 2500);
  row.scrollIntoView({block: "center"});
}
$("#dictBackBtn").onclick = () => setTab("dict");

function dictSortUI(){ $("#dictSort").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.sort === dict.sort)); }
$("#dictSort").querySelectorAll("button").forEach(b => b.onclick = () => {
  if (dict.sort === b.dataset.sort) return;
  dict.sort = b.dataset.sort; store.set("ltq_dictsort", dict.sort);
  dictSort(dict.words); dictSortUI(); dictFilter();
});
const dictInPhrases = n => `${tn("words.dict.frazah", n, {n: fmtNum(n)})}`;
const dictRow = e => t("words.dict.text", {id: esc(e.id), k: esc(e.k), disp: esc(e.disp || e.k), nt: e.nt ? "" : " none", nt2: esc(dictNt(e) || "—"), ...(dict.sort === "rare"   // «Редкие»: the number the order goes by, instead of «N фраз»
  ? {nTitle: t("words.dict.seenTitle"), phrases: "👁 " + fmtNum(e.seen)}
  : {nTitle: t("words.dict.inPhrases", {dictInPhrases: dictInPhrases(e.n)}), phrases: tn("words.dict.fraz", e.n, {n: fmtNum(e.n)})}), stage: e.stage, v: dictBadgeTitle(e.stage), v2: DICT_BADGE[e.stage]});
// draws the rows from `from` to dict.shown, then the «Показать ещё» sentinel if there is more
function dictMore(from){
  const box = $("#dictList");
  const old = $("#dictMoreBtn"); if (old) old.remove();
  box.insertAdjacentHTML("beforeend", dict.list.slice(from, dict.shown).map(dictRow).join(""));
  box.querySelectorAll(".dw").forEach(w => w.classList.toggle("pinned", isPinned(w.dataset.k)));
  if (dict.obs) dict.obs.disconnect();
  if (dict.shown < dict.list.length){
    box.insertAdjacentHTML("beforeend", t("words.dict.pokazatEsche2", {length: fmtNum(dict.list.length - dict.shown)}));
    const more = $("#dictMoreBtn");
    const next = () => { const f = dict.shown; dict.shown += DICT_PAGE; dictMore(f); };
    more.onclick = next;
    if ("IntersectionObserver" in window){
      dict.obs = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) next(); }, {rootMargin: "300px"});
      dict.obs.observe(more);
    }
  }
}
// 🎯 the words a training can take: any word that is in an SRS card
const dictTrainable = e => e.card;
function dictTrainUI(){
  const box = $("#dictTrain");
  const all = dict.words.filter(dictTrainable).length;
  const keys = dict.stage !== "all" || dict.q.trim() ? dict.list.filter(dictTrainable).map(e => e.id) : [];
  // 📌 mark the whole list / «✨ Сделать историю» of the marked words (js/pins.js)
  const some = dict.stage !== "all" || dict.q.trim(), free = some && dict.stage !== "pinned" ? dict.list.filter(e => !e.pinned).map(e => e.id) : [];
  const pin = dict.stage === "pinned" ? t("words.pins.makeStory") : free.length > 1 ? t("words.pins.markThese", {n: fmtNum(free.length)}) : "";
  box.classList.toggle("hidden", !all && !pin);
  box.innerHTML = all ? t("words.dict.trenirovatVseSlovaSnachala", {all: fmtNum(all), length: keys.length
    ? t("words.dict.trenirovatEtiSlova", {length: fmtNum(keys.length)}) : ""}) : "";
  if (pin) box.insertAdjacentHTML(dict.stage === "pinned" ? "afterbegin" : "beforeend", pin);
  if ($("#dictStoryBtn")) $("#dictStoryBtn").onclick = () => { savePromptOpt("pins", true); openPrompt("new"); };
  if ($("#dictPinBtn")) $("#dictPinBtn").onclick = () => { const n = pinSet(free, true); dictPinned(); toast(t("words.pins.marked", {n: fmtNum(n)})); };
  if (!all) return;
  $("#dictTrainAllBtn").onclick = () => dictTrain(null);
  if (keys.length) $("#dictTrainBtn").onclick = () => dictTrain(keys);
}
// marks changed: the counts, the buttons and the 📌 of the rows, the list itself stays where it is
function dictPinned(){
  dict.words.forEach(e => { e.pinned = isPinned(e.id); });
  dictChipsDraw(); dictTrainUI();
  document.querySelectorAll("#dictList .dw").forEach(w => { const k = w.dataset.k, on = isPinned(k); w.classList.toggle("pinned", on);
    const b = w.querySelector("[data-pin]"); if (b) b.outerHTML = dictPinBtn(k); });
}
const dictPinBtn = k => ` <button type="button" class="btn ghost small dict-train-btn pin-btn${isPinned(k) ? " on" : ""}" data-pin="${esc(k)}" aria-pressed="${isPinned(k)}">${isPinned(k) ? t("words.pins.marked1") : t("words.pins.mark1")}</button>`;
function dictTrain(keys){ dictLeave(); startWordsReview(keys); }
// the phrase with the word marked (<mark>) and its other ⚠️ / 🔁 words (no «освежено» here)
function dictPhrase(p, k){
  const marks = focusMarks(p.tg, dict.dw);
  const tg = p.tg.split(/(\s+)/).map(w => {
    if (!/\S/.test(w)) return esc(w);
    const key = norm(w), m = marks.get(key);
    if (key !== k && (!m || m.cls === "fresh")) return esc(w);
    const [, a, mid, z] = w.match(/^([„"«(]*)(.*?)([.,!?;:…"»“)]*)$/);   // punctuation stays outside the mark
    if (key === k) return `${esc(a)}<mark>${esc(mid)}</mark>${esc(z)}`;
    return `${esc(a)}<span class="w ${m.cls}" title="${m.cls === "prob" ? t("words.dict.oshibkaEtomSlove") : t("words.dict.poraPovtorit")}">${esc(mid)}</span>${esc(z)}`;
  }).join("");
  const [first, ...rest] = p.refs;
  return t("words.dict.text2", {tg, tg2: esc(p.tg), nt: esc(p.nt || "—"), first: first ? `<div class="dw-ls">${dictLessonLine(first)}${rest.length
      ? t("words.dict.esche", {count: tn("words.dict.urokah", rest.length), join: rest.map(dictLessonLine).join("")}) : ""}</div>` : ""});
}
function dictLessonLine(ref){
  const L = dictLessonOf(ref);
  // a lesson that is gone: a grey line you can tap → what happened (js/gone.js)
  if (L.gone) return `<button type="button" class="dl gone" data-gone="${esc(L.id)}" data-gone-title="${esc(L.label)}"><span class="dl-name">📚 ${esc(L.label)}</span><span class="dl-why">${L.why ? archText(L.id) : t("words.dict.urokNedostupen")} ›</span></button>`;
  const id = esc(L.l.id || ""), pack = esc(L.l.pack || "");
  return t("words.dict.spiske", {label: esc(L.label), locked: L.locked
      ? t("words.dict.text3", {k: L.k - 1})
      : t("words.dict.text4", {id, pack}), id, pack});
}
const dictFind = b => { const I = dict.idx, x = (b.dataset.play || b.dataset.show) && I.idx.get(b.dataset.play || b.dataset.show) || I.byPack.get(b.dataset.pack); return x ? x.l : null; };
function dictToggle(row){
  const w = row.closest(".dw"), id = w.dataset.k, k = senseWord(id), was = w.classList.contains("open");
  const prev = $("#dictList .dw.open");
  if (prev){ prev.classList.remove("open"); const c = prev.querySelector(".dw-ctx"); if (c) c.remove(); }
  dict.open = "";
  if (was) return;
  const e = dict.list.find(x => x.id === id); if (!e) return;
  const ph = e.phrases.slice(0, 3), more = e.phrases.length - ph.length;
  w.insertAdjacentHTML("beforeend", t("words.dict.vstretilos", {dictInPhrases: dictInPhrases(e.n), dictTrainable: (dictTrainable(e)
      ? t("words.dict.trenirovatSlovo", {k: esc(id)}) : "") + dictPinBtn(id), seen: t("words.dict.seen", {count: tn("words.dict.raz", e.seen, {n: fmtNum(e.seen)})}), dictNote: dictNote(e), join: ph.map(p => dictPhrase(p, k)).join(""), more: more > 0
    ? t("words.dict.vseFrazy", {k: esc(id), length: fmtNum(e.phrases.length)}) : ""}));
  w.querySelector(".dw-ctx").insertAdjacentHTML("beforeend", famHTML(e));
  w.classList.add("open"); dict.open = id;
}
$("#dictList").onclick = e => {
  const s = e.target.closest("[data-say]");
  if (s){ e.stopPropagation(); say(s.dataset.say); return; }
  const v = e.target.closest("[data-view]"); if (v) return dictView(v.dataset.view);
  const fw = e.target.closest("[data-fam]"); if (fw) return dictGo(fw.dataset.fam);
  const fm = e.target.closest("[data-fam-more]"); if (fm){ fm.parentNode.querySelectorAll(".hidden").forEach(x => x.classList.remove("hidden")); return fm.remove(); }
  const t = e.target.closest("[data-train]"); if (t) return dictTrain([t.dataset.train]);
  const pn = e.target.closest("[data-pin]"); if (pn){ pinSet([pn.dataset.pin], !isPinned(pn.dataset.pin)); return dictPinned(); }
  const m = e.target.closest("[data-lsmore]");
  if (m){ const r = m.nextElementSibling, open = r.classList.toggle("hidden") === false; m.classList.toggle("open", open); return; }
  const go = e.target.closest("[data-gone]"); if (go){ openGone(go.dataset.gone ? [go.dataset.gone] : [], go.dataset.goneTitle); return; }
  const pl = e.target.closest("[data-play]"); if (pl){ const l = dictFind(pl); if (l) dictPlay(l, pl); return; }
  const sh = e.target.closest("[data-show]"); if (sh){ const l = dictFind(sh); if (l) dictShowLesson(l); return; }
  const r = e.target.closest(".dw-row"); if (r) dictToggle(r);
};
$("#dictList").onkeydown = e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("dw-row")){ e.preventDefault(); dictToggle(e.target); }
};
$("#dictSearch").oninput = e => { dict.q = e.target.value; dictFilter(); };
$("#dictScaleBtn").onclick = () => openVocab();          // the A1–C2 sheet (js/vocab.js)
$("#dictRead").onclick = () => openRead();               // «Прочитано всего» sheet (js/vocab.js)          // the A1–C2 sheet (js/vocab.js)
// home card (#vocabBox) → this tab. The page does not scroll: the header with the logo stays on top.
function openDict(){ setTab("dict"); }
