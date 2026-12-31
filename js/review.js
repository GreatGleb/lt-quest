// LT Quest — review mode: the SRS phrases due today, one exercise each, in their own lesson context.
// Not a lesson: no attempt is kept, finish() is never called, so progress.sentences / sessions / packs,
// the «Прогресс» sheet and the reports stay as they are. Answers → SRS.answerCard (saved even if the round is abandoned),
// XP → progress.xp only when the round reaches its end screen (finishReview),
// count of reviewed phrases → progress.reviews {"YYYY-MM-DD": n} (last 30 days). An orphan phrase (lesson deleted)
// is shown with the ru kept in its SRS card.
// Exercise screens are the lesson ones (renderBuild / renderType + grade) — they see G.review and do the rest here.
// Three modes of the same screen (G.reviewMode): "review" — phrases due today; "problems" — phrases with mistakes
// whose last answer was not clean; "words" — 🎯 the dictionary's own word training (started from «📖 Словарь»):
// phrases picked for WORDS (mistakes → rare and due → the rest → familiar, 🎓 only when nothing else is left), the gap on the word, endless.
// Everything else (exercises, SRS, XP, saving) is shared.

const REVIEW_MIN = 12, REVIEW_MAX = 20;               // phrases per round: random in this range, fixed at the start
const REVIEW_XP = {ok:5, meh:3, hint:2, bad:0};        // per phrase, first answer only (a retry in the round gives 0)
const REVIEW_DONE_XP = 10;                             // every phrase of the round answered
const REVIEW_SAVE_EVERY = 5;                           // cloud: save SRS + XP every N answers (and at the end / on exit)
const REVIEW_DAYS = 30;                                // progress.reviews keeps this many days
// fallback distractors for players with few phrases: frequent A1 words of the language
// Я9: the course's list: LANG.commonWords (js/langs/<code>.js)

const reviewLessons = {};          // lesson_id → lesson | null (deleted / not found), for this page load
const reviewSkip = new Set();      // lt of due phrases that can't be shown (no translation anywhere)
let reviewBusy = false;

const phrasesWord = n => tn("play.review.frazy", n);
const reviewedToday = () => ((progress.reviews || {})[todayKey()]) || 0;
const reviewDue = () => SRS.due(SRS.deck).filter(c => !reviewSkip.has(c.tg));
// "problem" phrase: had mistakes AND the last answer was not clean (wrong / hint / no diacritics).
// A clean answer takes it off the list, a new mistake brings it back. Most mistakes first, then the longest unseen.
const isProblem = c => c.error_count > 0 && c.last_result !== "ok";
const problemCards = () => Object.values(SRS.deck).filter(c => isProblem(c) && !reviewSkip.has(c.tg))
  .sort((a, b) => b.error_count - a.error_count || String(a.last_review).localeCompare(String(b.last_review))).map(c => ({...c}));
const problemsShown = new Set();   // problem phrases already shown in this run ("Ещё N" never brings them back)
// ⚠️ the word of a problem phrase that was answered wrong (progress.wstat, wsProblem — exact form), present in the phrase:
// most mistakes first, then the longest. "" = none → the gap exercises choose their word as usual.
// Only the gap of ⌨️ type / 🎧 listen follows it (s.gap); the exercise itself is chosen as before.
function problemGap(tg){
  const ks = [...new Set(wordIds(tg))].filter(wsProblem);
  return senseWord(ks.sort((a, b) => wsGet(b)[1] - wsGet(a)[1] || senseWord(b).length - senseWord(a).length)[0] || "");
}
const REVIEW_MODES = {
  review:   { get title(){ return t("play.review.povtorenie"); }, get loading(){ return t("play.review.sobirayuFrazyDlyaPovtora"); }, get empty(){ return t("play.review.nechegoPovtoryat"); },
              cards: () => reviewDue(), get allDone(){ return t("play.review.gotovoNaSegodnyaVse"); }, get badLeft(){ return t("play.review.vernetsyaZavtra"); } },
  problems: { get title(){ return t("play.review.problemnye"); }, get loading(){ return t("play.review.sobirayuProblemnyeFrazy"); }, get empty(){ return t("play.review.problemnyhFrazNet"); },
              cards: () => problemCards().filter(c => !problemsShown.has(c.tg)), get allDone(){ return t("play.review.gotovoProblemnyePrognany"); },
              get badLeft(){ return t("play.review.ostalasVProblemnyh"); } },
  words:    { get title(){ return t("play.review.slova"); }, get loading(){ return t("play.review.podbirayuFrazyPodSlova"); }, get empty(){ return t("play.review.netFrazSEtimiSlovami"); },
              cards: () => wordsRound(), get allDone(){ return t("play.review.gotovoSlovaPrognany"); }, get badLeft(){ return t("play.review.vernetsyaZavtra"); } }
};

// ---------- 🎯 words (step 4.7; B6 — the dictionary's separate word training) ----------
// (a form = a word id: two look-alike words are trained apart, js/vocab.js senseOf.) Scope = the forms the player chose in «📖 Словарь» (a chip / the search / one word); null = every word that is in an
// SRS card (only those can be reviewed). The words (exact forms) are put in order, then each takes its phrases — so a
// word of a later tier never overtakes an earlier one (wordOrder, 2026-12-16: before, frequent words came first):
//   1. ⚠️ the last answer on the word was wrong (wsProblem), or only its retry in the same round was right (wsUnproven);
//   2. had mistakes and isn't fixed yet: < WORDS_FIXED right answers in a row since (not again on the day it was answered);
//   3. 🔁 due words (a learned one only when it is in ≤ WORDS_RARE phrases);   5. 🌱 the other words still learned;
//   6. familiar words (wordStats known: right in many phrases — «mama») even when a phrase of theirs is due, and names
//      («Lina»): the gap on them teaches little. A real mistake in such a word puts it into 1, but an old one (wsOld —
//      it could belong to another word of the phrase) doesn't;
//      A word of a phrase remembered for long, but not yet written from memory 3 times, is here too (see wordsRound);
//      A learned word whose own check is due (21 / 60 / 180 days, recallReady) too.
//   7. 🎓 learned — ONLY when the scope has no unlearned word at all; the freshest first.
// Inside a tier: not answered today first, then more mistakes per phrase, then fewer MEETINGS (progress.wstat, as «Редкие» in the
// dictionary; 2026-12-27: was fewer phrases — a word drilled 40 times in one phrase came before one seen 3 times), then the longest unseen.
// Each word gets WORDS_PER phrases with the gap on it (WORDS_PER_ONE when it is the only word of the scope — several
// contexts), as far as there are phrases: not shown in this run first, due +, short +, and rather not the only phrase
// of another word. Each picked card gets
// `focus` = its word, and the exercise asks exactly that word (⌨️ gap / 🎧 blank) — the word is trained, not
// the whole phrase. Answers go to SRS.answerCard as in any review — the interval rules are not touched (an early right
// answer counts only partly, see srs.js answer()), so a word is not learned faster here.
// Endless: rounds of 12–20 phrases; «Ещё N → продолжить» goes on with the words not trained in this run (wordsDone);
// all trained → a new circle. «Готово» (allDone) only when the scope has no phrase at all.
const WORDS_PER = 2, WORDS_PER_ONE = 4, WORDS_RARE = 2, WORDS_FIXED = 3, WORDS_FAMILIAR = 6, WORDS_LEARNED = 7;
let wordsScope = null;                 // Set of forms or null
const wordsShown = new Map();          // phrase → when it was shown in this run (1, 2, 3…)
const wordsDone = new Set();           // words trained in this circle of the run
// names: glossed «(имя)» / «(название)» in a lesson of the browser, or always with a capital inside a sentence (dict.js)
function nameForms(){
  const names = new Set(), up = new Set(), low = new Set();
  [...lessons, ...Object.values(lessonCache), ...Object.values(AT.packs), ...Object.values(reviewLessons), ...BUILTIN].forEach(P =>
    (P && P.sentences || []).forEach(s => Object.entries(s && s.words || {}).forEach(([w, tr]) => { if (DICT_NAME_MARK.test(String(tr))) names.add(senseBy(norm(w), tr)); })));
  Object.keys(SRS.deck).forEach(tg => dictWordShows(tg).forEach(({raw, initial}) => {
    if (!initial && !capWord(raw)) (/^\p{Lu}/u.test(raw) ? up : low).add(norm(raw)); }));
  if (!LANG.nounCaps) up.forEach(k => { if (!low.has(k)) names.add(k); });
  return names;
}
/** the words of the scope in the order of training: [{k, tier, …}] */
function wordOrder(scope){
  const today = SRS.dayKey(), due = dueWords().due, names = nameForms(), out = [];
  wordStats().forEach((x, k) => {
    if (scope && !scope.has(k)) return;
    const a = wsGet(k), name = names.has(k), easy = x.known || name, now = x.last === today, rare = x.ph <= WORDS_RARE;
    const tier = (wsProblem(k) && !(easy && wsOld(a))) || wsUnproven(a) ? 1
      : a[1] && !easy && !now && wsStreak(a) < WORDS_FIXED ? 2
      : due.has(k) && !name && (rare || !easy) ? 3
      : x.learned ? (due.has(k) || recallReady(k) ? WORDS_FAMILIAR : WORDS_LEARNED)
      : easy ? WORDS_FAMILIAR : 5;
    out.push({k, tier, now, seen: a[0], last: x.last, fresh: x.fresh, learned: x.learned, wait: !recallReady(k),
      write: !name && (tier >= 5 || (tier === 3 && recallCount(k) > 0)) && !!dueKey(senseWord(k)) && recallReady(k) && (x.mastered || recallCount(k) > 0), err: tier <= 2 ? Math.min(5, a[1]) / x.ph : 0});
  });
  const left = out.some(o => !o.learned) ? out.filter(o => o.tier < WORDS_LEARNED) : out;
  return left.sort((a, b) => a.tier - b.tier || (a.tier === WORDS_LEARNED ? b.fresh.localeCompare(a.fresh)
    : a.now - b.now || a.wait - b.wait || b.err - a.err || a.seen - b.seen || a.last.localeCompare(b.last)));
}
/** phrases for the words, in their order: cards + focus. skip — phrases not to take; max — phrases per word. */
function wordCards(order, skip, max = WORDS_PER){
  const today = SRS.dayKey(), of = new Map(order.map(o => [o.k, []])), only = new Map(), used = new Set(), out = [];
  Object.values(SRS.deck).forEach(c => {
    if (reviewSkip.has(c.tg) || (skip && skip.has(c.tg))) return;
    const len = tokens(c.tg).length;
    new Set(wordIds(c.tg)).forEach(k => { if (of.has(k)) of.get(k).push({c, len}); });
  });
  order.forEach(o => { const l = of.get(o.k); if (l.length === 1 && o.tier < WORDS_FAMILIAR) only.set(l[0].c.tg, (only.get(l[0].c.tg) || 0) + 1); });
  order.forEach(({k}) => {
    const l = of.get(k);
    const score = ({c, len}) => (wordsShown.has(c.tg) ? -10 - wordsShown.get(c.tg) : 0)       // shown in this run: last, the latest one at the very end
      - (l.length > 1 && only.has(c.tg) ? 1 : 0) + (c.next_review <= today ? 0.5 : 0) - len * 0.03;
    l.filter(x => !used.has(x.c.tg)).map(x => ({c: x.c, v: score(x)})).sort((a, b) => b.v - a.v).slice(0, max)
      .forEach(({c}) => { used.add(c.tg); out.push({...c, focus: senseWord(k), focusId: k}); });   // focusId: which of two look-alike words
  });
  return out;
}
// the phrases of the next 🎯 round; every word trained in this run → a new circle (endless training)
// All words (no scope): every WORDS_WRITE-th phrase is for a word to be WRITTEN now (o.write: its phrase is known for long, or it was
// already written once or twice and the pause is over) — else such words would wait behind all the others. One phrase per word.
const WORDS_WRITE = 4;
function wordsRound(){
  const all = wordOrder(wordsScope), max = all.length === 1 ? WORDS_PER_ONE : WORDS_PER;
  if (!wordsScope){
    const left = all.filter(o => !wordsDone.has(o.k)), w = left.filter(o => o.write)
      .sort((a, b) => recallCount(b.k) - recallCount(a.k) || a.last.localeCompare(b.last)).slice(0, Math.ceil(REVIEW_MAX / WORDS_WRITE));
    const wc = wordCards(w, null, 1).map(c => ({...c, write: true})), ks = new Set(w.map(o => o.k));
    const rest = wordCards(left.filter(o => !ks.has(o.k)), new Set(wc.map(c => c.tg)), max);
    if (wc.length && rest.length){
      const out = [];
      while (rest.length || wc.length){ out.push(...rest.splice(0, WORDS_WRITE - 1)); if (wc.length) out.push(wc.shift()); }
      return out;
    }
  }
  const next = wordCards(all.filter(o => !wordsDone.has(o.k)), null, max);
  return next.length ? next : wordCards(all, null, max);
}
// a round is picked (pickReview): its phrases are shown, its words are trained
function wordsPicked(sents){
  if (sents.some(s => wordsDone.has(s.focusId))) wordsDone.clear();      // the circle started again
  sents.forEach(s => { wordsDone.add(s.focusId); wordsShown.delete(s.tg); wordsShown.set(s.tg, ++wordsSeq); });
}
let wordsSeq = 0;
// «📖 Словарь» → 🎯 training of these forms (null / [] = all words)
function startWordsReview(keys){
  wordsScope = keys && keys.length ? new Set(keys) : null;
  startReview(false, "words");
}
// ⚠️ forms whose every phrase is far away (next review > WORDS_FAR days): the regular 🔁 round takes up to WORDS_PULL
// of their phrases into its free places (only when the due phrases don't fill the round), with the gap on the word —
// so a mistake in a word doesn't wait for a long phrase interval. SRS itself is not changed.
const WORDS_FAR = 3, WORDS_PULL = 3;
function farProblemCards(skip){
  const far = SRS.addDays(SRS.dayKey(), WORDS_FAR), near = new Set();
  Object.values(SRS.deck).forEach(c => { if (c.next_review <= far) wordIds(c.tg).forEach(k => near.add(k)); });
  return wordCards(wordOrder(null).filter(o => o.tier === 1 && !near.has(o.k)), skip).slice(0, WORDS_PULL);
}
// 🎓 words whose check is due: up to WORDS_PULL of them also take free places of a regular 🔁 round, one phrase each
const checkCards = skip => wordCards(wordOrder(null).filter(o => o.write && o.learned).slice(0, WORDS_PULL), skip, 1).map(c => ({...c, write: true}));
// ---------- where a phrase comes from ----------
async function reviewLesson(id){
  if (!id) return null;
  if (id in reviewLessons) return reviewLessons[id];
  let L = null;
  if (CLOUD){
    try { L = await loadLesson({id}); }
    catch(e){ if (e.net) throw e; }               // "урок не найден" → orphan; no connection → stop and say so
  } else L = lessons.find(l => l.id === id && l.sentences) || BUILTIN.find(l => l.id === id) || null;
  return reviewLessons[id] = L;
}
// The sentence with its emoji / words / note: from its own lesson, else from any lesson we have that has the same lt,
// else an orphan {lt, ru} with ru kept in the SRS card. No ru anywhere → null (skipped).
function reviewSentence(card){
  const pools = [reviewLessons[card.lesson_id], ...Object.values(reviewLessons), ...Object.values(lessonCache),
                 ...lessons, ...Object.values(AT.packs), ...BUILTIN];
  if (/^(uk|be)$/.test(uiNtLang())) pools.unshift(...BUILTIN);     // an old Russian copy of the site's lesson must not win
  let s = null, src = [];
  for (const P of pools){
    const x = P && (P.sentences || []).find(y => y.tg === card.tg);
    if (x){ s = x; src = P.sentences; break; }
  }
  // 🎬 the same phrase may be in several lessons: said in a video anywhere → the training has the video (js/video.js)
  if (s && !s.yt){ const f = pools.flatMap(P => P && P.sentences || []).find(y => y.tg === card.tg && y.yt); if (f) s = {...s, yt: f.yt}; }
  const nt = (s && s.nt) || card.nt;
  if (!nt || !tokens(card.tg).length) return null;
  return { s: {...(s || {}), tg: card.tg, nt}, src, card };
}
// exercise for a phrase in review / problems / warm-up. A YOUNG card (interval < 7 days — a passive answer can't take it
// further anyway) picks at random among: 🔗 match (≥ 3 translated words and a decoy), 🎧 listen (sound on, not paused)
// and the active one (build, or type for one word). An older card gets the active one, or ✍️ translate for 1–4 words.
// A longer mature phrase: 50/50 🧩 or ⌨️ with the gap on a word not yet written from memory enough times (recallGap).
// The match decoys are chosen now and kept in the sentence (s.matchDecoys), so a resumed warm-up shows the same ones.
// 🎯 a phrase picked for a word (s.focus): ⌨️ type with the gap on that word, or (4+ words, sound on) 🎧 with the blank on it;
// a word on its way to 🎓 (s.write, or written once or twice and the pause is over) — always ⌨️.
const MATCH_YOUNG = 7;
// taken: words this round already asks to write ("~" + word — in a ✍️ phrase): no word is checked twice in a round.
function reviewExercise(s, src, card, others, taken = new Set()){
  const fid = s.focusId || s.focus;
  if (s.focus) return !s.write && !(recallCount(fid) && recallReady(fid)) && tokens(s.tg).length >= 4 && listenOn() && Math.random() < 1/3 ? "listen" : "type";
  const base = tokens(s.tg).length < 2 ? "type" : "build", opts = [];
  if (card && card.interval < MATCH_YOUNG){
    const pairs = base === "build" ? matchWords(s) : [], d = pairs.length >= 3 ? matchDecoys(s, [...(src || []), ...others], pairs) : [];
    if (d.length) opts.push("match");
    if (listenOn()) opts.push("listen");
    opts.push(base);
    const ex = opts[Math.floor(Math.random() * opts.length)];
    if (ex === "match") s.matchDecoys = d;
    return ex;
  }
  // ✍️ a MATURE card of 1–4 words (needs a Russian translation): 50/50 the active one or the translation into Lithuanian.
  // The active one stays first, so a low Math.random() keeps build / type.
  if (card && s.nt && tokens(s.tg).length <= TRANSLATE_MAX){
    if (Math.random() < 0.5 || wordKeys(s.tg).some(k => taken.has(k) && k !== s.gap)) return base;
    wordKeys(s.tg).forEach(k => taken.add("~" + k));
    return "translate";
  }
  if (card && s.nt && base === "build"){
    const g = s.gap || recallGap(s.tg, taken);
    if (g && Math.random() >= 0.5){ s.gap = g; taken.add(g); return "type"; }
  }
  return base;
}
// a 🎧 step that can't be played (🔇 pressed, sound off, paused) becomes build / type for the same phrase, keeping its place;
// in review mode / warm-up the build gets its distractor tiles too
function listenFallback(step){
  const s = step.s, multi = tokens(s.tg).length > 1 && !s.focus;   // 🎯 keeps the gap on its word
  step.type = multi ? "build" : "type";
  if (!multi) return;
  if (G && G.review && !G.reviewPools[s.tg]) G.reviewPools[s.tg] = [s, {tg: reviewDistractors(s, [], G.reviewSents.filter(x => x !== s)).join(" ")}];
  if (step.warm && !s.distract) s.distract = reviewDistractors(s, [], (G.warm || []).filter(x => x !== s));
}
async function pickReview(mode = "review"){
  // the first round of the day of the day goal's kind has exactly its size (js/streak.js), others 12–20
  const target = goalRoundSize(mode) || REVIEW_MIN + Math.floor(Math.random() * (REVIEW_MAX - REVIEW_MIN + 1));
  const due = REVIEW_MODES[mode].cards(), items = [], netFailed = new Set();
  let netMissed = 0;
  for (let k = 0; k < due.length && items.length < target; ){
    // R7: lessons are requested in chunks of ≤ REVIEW_MAX (never one giant Promise.all), and a single failed request
    // must not kill the round — a failed lesson falls back to the phrase's SRS card ru (or is skipped), exactly as an
    // already-deleted lesson. M1: a phrase whose lesson failed by NETWORK (e.net) and that has no ru of its own is NOT put
    // into reviewSkip — it only misses this round (the lesson isn't cached, so the next round asks for it again).
    const chunk = due.slice(k, k + Math.min(target - items.length, REVIEW_MAX)); k += chunk.length;
    await Promise.all([...new Set(chunk.map(c => c.lesson_id).filter(Boolean))].map(id => reviewLesson(id).catch(e => { if (e && e.net) netFailed.add(id); return null; })));
    chunk.forEach(c => { const r = reviewSentence(c); if (r){ if (c.focus){ r.s.focus = c.focus; r.s.focusId = c.focusId; if (c.write) r.s.write = true; } items.push(r); }
                         else if (netFailed.has(c.lesson_id)) netMissed++; else reviewSkip.add(c.tg); });
  }
  if (mode === "review" && items.length < target){             // free places → ⚠️ words of far phrases
    const have = new Set(items.map(it => it.s.tg)), far = farProblemCards(have);
    const pull = [...far, ...checkCards(new Set([...have, ...far.map(c => c.tg)]))].slice(0, target - items.length);
    await Promise.all([...new Set(pull.map(c => c.lesson_id).filter(Boolean))].map(reviewLesson));
    pull.forEach(c => { const r = reviewSentence(c); if (r){ r.s.focus = c.focus; r.s.focusId = c.focusId; if (c.write) r.s.write = true; items.push(r); } });
  }
  if (!items.length && netMissed) throw netError(t("play.review.netSvyaziServeromProver"));   // empty only because of the network → retry
  // a card still without a translation takes it from its lesson (saved with the next save)
  const ntOf = {}; items.forEach(it => { ntOf[it.s.tg] = it.s.nt; });
  SRS.fillNt(tg => ntOf[tg]);
  if (mode === "problems") items.forEach(it => { problemsShown.add(it.s.tg); const g = problemGap(it.s.tg); if (g) it.s.gap = g; });
  if (mode === "words") wordsPicked(items.map(it => it.s));
  return items;
}

// ---------- distractors for "build": 2 extra tiles for a 2-word phrase, 3 for longer ones ----------
// Candidates: the phrase's own lesson (same topic), the other phrases of the round, the player's whole deck,
// a list of frequent words. Ranked: same ending as a word of the phrase (same grammatical form) +3,
// same lesson +2, similar length +1. Words of the phrase itself (also without diacritics) never come in.
function reviewDistractors(s, src, others){
  const words = tokens(s.tg), need = words.length >= 3 ? 3 : 2;
  const own = new Set(words.map(plain));
  const ends = new Set(words.map(w => plain(w).slice(-2)).filter(e => e.length === 2));
  const seen = new Set(), cands = [];
  const from = (list, bonus) => list.forEach(w => {
    const k = plain(w);
    if (!k || own.has(k) || seen.has(k)) return;
    seen.add(k);
    const score = bonus + (ends.has(k.slice(-2)) ? 3 : 0) + (words.some(v => Math.abs(v.length - w.length) <= 2) ? 1 : 0) + Math.random();
    cands.push({w, score});
  });
  from((src || []).flatMap(x => tokens(x.tg)), 2);
  from(others.flatMap(x => tokens(x.tg)), 0);
  from(Object.keys(SRS.deck).flatMap(tokens), 0);
  from(LANG.commonWords || [], 0);
  return cands.sort((a, b) => b.score - a.score).slice(0, need).map(c => c.w);
}

// ---------- start ----------
// more: "Ещё N → продолжить" from the end screen; mode: "review" | "problems" | "words"
async function startReview(more, mode = "review"){
  if (reviewBusy) return;
  reviewBusy = true;
  const M = REVIEW_MODES[mode];
  if (!more){ problemsShown.clear(); wordsShown.clear(); wordsDone.clear(); }   // a new run from home / the dictionary starts over
  try {
    const items = await withLoader(more ? $("#playSave") : $("#homeSave"), M.loading, () => pickReview(mode));
    if (!more && !$("#play").classList.contains("hidden")) return;   // something else was opened meanwhile
    if (!items.length){ toast(M.empty); renderHome(); return; }
    startReviewGame(items, mode);
  } catch(e){ toast("⚠️ " + esc(e.message)); if (more) renderHome(); }
  finally { reviewBusy = false; }
}
function startReviewGame(items, mode = "review"){
  const sents = items.map((it, i) => ({...it.s, i}));
  const taken = new Set(sents.map(s => s.focus).filter(Boolean));
  const queue = sents.map((s, k) => ({type: reviewExercise(s, items[k].src, items[k].card, sents.filter(x => x !== s), taken), s}));
  // renderBuild takes its extra tiles from G.pack.sentences → for each build step: the phrase + exactly its distractors
  const pools = {};
  queue.forEach((st, k) => { if (st.type === "build")
    pools[st.s.tg] = [st.s, {tg: reviewDistractors(st.s, items[k].src, sents.filter(x => x !== st.s)).join(" ")}]; });
  G = { review:true, reviewMode:mode, reviewSents:sents, reviewPools:pools, reviewResults:{}, reviewCount:0,
        aid:"r"+Date.now().toString(36), pack:{pack:REVIEW_MODES[mode].title, sentences:sents}, queue, pos:0, total:queue.length,
        stats:{}, combo:0, correct:0, answered:0, startedAt:Date.now(), elapsedMs:0, segStart:Date.now(), xpStart:xp, xpPending:0,
        answers:{}, seen:{} };
  sents.forEach(s => G.stats[s.i] = {s, ok:0, bad:0, errors:[]});
  show("play"); next();
}
// called by next() before a review step is drawn (also for the retry of a wrong phrase)
function reviewBeforeStep(step){ G.pack.sentences = (step.s && G.reviewPools[step.s.tg]) || G.reviewSents; }

// ---------- one answer (called by grade) ----------
// Only the first answer of a phrase counts: a re-answer of the same step or the retry later in the round doesn't
// (wrong, then right = wrong). mark as in lessons: hint → "hint", no diacritics → "meh".
function reviewAnswered(s, res, hints, prev){
  const step = G.queue[G.pos];
  if (prev || step.retry || G.reviewResults[s.tg]) return;
  const r = hints ? "hint" : res;
  G.reviewResults[s.tg] = r;
  srsReviewed(s.tg, step.type, r, G.reviewMode);
  G.reviewCount++;
  if (!CLOUD || G.reviewCount % REVIEW_SAVE_EVERY === 0) reviewSave();
}
// one reviewed phrase (review mode or warm-up): SRS card + "повторено сегодня" (progress.reviews, last 30 days).
// kind = "review" | "problems" | "words" | "warm" → progress.reviewKinds[day][kind] (counts) + progress.acts (B9 log).
function srsReviewed(tg, exercise, r, kind){
  try { SRS.answerCard(tg, r !== "bad", exercise, undefined, r === "hint" || r === "meh" ? r : ""); }
  catch(e){ console.error("SRS", e); }
  const R = progress.reviews = progress.reviews || {}, day = todayKey(), from = SRS.addDays(day, -(REVIEW_DAYS - 1));
  R[day] = (R[day] || 0) + 1;
  Object.keys(R).forEach(d => { if (d < from) delete R[d]; });
  const K = progress.reviewKinds = progress.reviewKinds || {};
  const kd = K[day] = K[day] || {review:0, problems:0, words:0, warm:0};
  if (kind && kd[kind] != null) kd[kind]++;
  Object.keys(K).forEach(d => { if (d < from) delete K[d]; });
  logAct(tg, kind, r);                                         // B9: the phrase + result → the day report (js/report.js)
}
// SRS cards (body.srs) + progress.xp + progress.reviews with the usual "progress" request; sessions don't change,
// so the server doesn't rebuild «Прогресс». Guest: localStorage.
function reviewSave(){
  if (CLOUD) saveChain = saveChain.then(() => saveProgress());
  else saveProgress();
}

// ---------- end ----------
function finishReview(){
  memeLeave();                                                                  // 😂 (js/meme.js)
  if (typeof vidLeave === "function") vidLeave();                                // 🎬 no player over the results (js/video.js)
  stopStory(); closeSteps();
  G.pos = G.queue.length; renderPlaybar();
  if (!G.reviewDone){
    G.reviewDone = true;
    // XP of the round (collected by its answers in G.xpPending) only now, at its end screen; an abandoned round gives 0
    const gain = (G.xpPending || 0) + (G.reviewSents.every(s => G.reviewResults[s.tg]) ? REVIEW_DONE_XP : 0);
    if (gain) addXP(gain);
    if (G.reviewCount || xp !== G.xpStart) reviewSave();
  }
  const res = Object.values(G.reviewResults), n = res.length;
  const good = res.filter(r => r !== "bad").length, bad = n - good;
  const M = REVIEW_MODES[G.reviewMode || "review"], [left1, leftN] = M.badLeft.split("|");
  const left = M.cards().length, gained = Math.max(0, xp - G.xpStart), today = reviewedToday();
  // R2: active time of THIS заход (G is new for every round): presses + ≤ 1 min after each (js/activetime.js)
  actPing();
  const secs = Math.max(0, Math.round((G.elapsedMs || 0)/1000));
  $("#stage").innerHTML = t("play.review.povtorenoSegodnyaVremyaEtogo", {left: left ? "✅" : "🎉", left2: left ? t("play.review.zahodProyden") : M.allDone, n: n ? t("play.review.vernoXp", {good, n, gained}) : t("play.review.niOdnoyFrazyOtvecheno"), bad: bad ? t("play.review.oshibkoy", {bad, phrasesWord: phrasesWord(bad), bad2: bad%10===1&&bad%100!==11 ? left1 : leftN}) : "", today, phrasesWord: phrasesWord(today), fmtDur: fmtDur(secs), left3: left ? t("play.review.escheProdolzhit", {left}) : "", left4: left ? " ghost" : ""});
  if (left) $("#revMoreBtn").onclick = () => startReview(true, G.reviewMode);
  $("#revHomeBtn").onclick = exitReview;
  ($("#revMoreBtn") || $("#revHomeBtn")).focus();
}
function exitReview(){
  stopStory(); stopSound(); closeSteps();
  if (!G.reviewDone && G.reviewCount) reviewSave();
  G.reviewDone = true;
  renderHome(); focusBack();                   // the focused ✕ is gone → the active tab (js/core.js)
}

// ======================================================================================================
// ---------- warm-up: a few due phrases as the first steps of a lesson ----------
// Same exercises / distractors / SRS / XP as the review mode, but inside the lesson queue (steps with warm:true).
// They never reach the lesson's stats, accuracy, report, progress.sentences / sessions or SRS.recordLesson.
// When: the player has a finished lesson, there are due phrases not from this lesson, NO phrase was reviewed
// today yet (progress.reviews: a review / problems / words round or a warm-up) and no warm-up was SHOWN today
// (progress.warmDay — even a skipped one counts) — so at most once a day, before the first lesson, and never after
// a review round (Gleb 2026-12-07: the rest stays on «🔁 Повторить сегодня»). Not in the mistakes run.
// A resumed attempt keeps its own warm-up only if it was started today and nothing else was reviewed since
// (trimStaleWarm); otherwise its unanswered warm-up steps are dropped.
const WARM_SHARE = 0.2, WARM_MIN = 2, WARM_MAX = 5;   // 20% of the lesson's steps, 2…5 phrases
const WARM_DONE_XP = 5;                               // every warm-up phrase answered
const WARM_LOAD_MS = 4000;                            // lessons of the phrases not loaded by then → translation from the card

const lessonStepCount = p => (p.story ? (memePages(p.sentences || []) || [1]).length : 0) + (p.sentences || []).reduce((n, s) =>
  n + (p.story ? 0 : 1) + 1 + (matchable(s, p.sentences) ? 1 : 0) + (tokens(s.tg).length > 1 ? 1 : 0), 0);
const warmupBlocked = () => reviewedToday() > 0 || progress.warmDay === todayKey();
// startGame: a warm-up is shown → no other one today (saved with the progress on exit / at the end of the lesson)
function warmShown(){ progress.warmDay = todayKey(); G.warmUnsaved = true; }
// resumeAttempt: an attempt started on another day, or with phrases reviewed today besides its own warm-up answers →
// its unanswered warm-up steps go (they would be a second review today). Answers / seen are keyed by the queue index.
function trimStaleWarm(){
  const W = G.warm || [];
  if (!W.length) return;
  const own = W.filter(s => G.warmResults[s.tg]).length;
  if (dayOf(G.startedAt) === todayKey() && reviewedToday() <= own) return;
  const drop = q => q.warm && !G.warmResults[q.s.tg];
  if (!G.queue.some(drop)) return;
  const map = {}, queue = [];
  G.queue.forEach((q, i) => { if (!drop(q)) { map[i] = queue.length; queue.push(q); } });
  const remap = o => { const r = {}; Object.keys(o || {}).forEach(i => { if (i in map) r[map[i]] = o[i]; }); return r; };
  G.answers = remap(G.answers); G.seen = remap(G.seen);
  G.pos = G.queue.slice(0, G.pos).filter(q => !drop(q)).length;
  G.warm = W.filter(s => G.warmResults[s.tg]);
  Object.keys(G.warmStats || {}).forEach(i => { if (!G.warm.some(s => String(s.i) === i)) delete G.warmStats[i]; });
  G.queue = queue; G.total = queue.length;
}
/** Warm-up phrases for a lesson about to start ([] = no warm-up). Never throws: a problem only means no warm-up. */
async function pickWarmup(pack){
  try {
    if (!(progress.sessions || []).length || warmupBlocked()) return [];
    const own = new Set((pack.sentences || []).map(s => s.tg));
    const due = reviewDue().filter(c => !own.has(c.tg) && !(pack.id && c.lesson_id === pack.id));
    if (!due.length) return [];
    const steps = pack.sentences ? lessonStepCount(pack) : 4 * (pack.count || 4);
    const n = Math.max(WARM_MIN, Math.min(WARM_MAX, Math.round(steps * WARM_SHARE)));
    const cards = due.slice(0, n + 3);                // a few spare ones in case some can't be shown
    const ids = [...new Set(cards.map(c => c.lesson_id).filter(Boolean))];
    await Promise.race([Promise.all(ids.map(id => reviewLesson(id).catch(() => null))), new Promise(r => setTimeout(r, WARM_LOAD_MS))]);
    const items = [];
    cards.forEach(c => { if (items.length >= n) return; const r = reviewSentence(c); if (r) items.push(r); });
    const ntOf = {}; items.forEach(it => { ntOf[it.s.tg] = it.s.nt; });
    SRS.fillNt(tg => ntOf[tg]);
    const sents = items.map(it => it.s), taken = new Set();
    return items.map((it, k) => {
      const s = {...it.s, i: "w" + k, warm: true};
      s.ex = reviewExercise(s, it.src, it.card, sents.filter(x => x !== it.s), taken);   // build / type / match
      if (s.ex === "build") s.distract = reviewDistractors(s, it.src, sents.filter(x => x !== it.s));
      return s;
    });
  } catch(e){ console.error("warm-up", e); return []; }
}
/** Start a full lesson with its warm-up (box: where to show the loader; null = none). */
async function startLesson(pack, box){
  const warm = await withLoader(box, t("play.review.gotovlyuRazminku"), () => pickWarmup(pack)).catch(() => []);
  startGame(pack, null, warm);
}
const warmCount = () => (G && G.warm || []).length;
// renderBuild takes its extra tiles from G.pack.sentences → for a warm-up step: the phrase + exactly its distractors,
// only while the step is being drawn (G.pack is the lesson itself, it is put back right away)
function renderStep(step, render){
  if (!step.warm || !step.s.distract) return render();
  const keep = G.pack.sentences;
  G.pack.sentences = [step.s, {tg: step.s.distract.join(" ")}];
  try { render(); } finally { G.pack.sentences = keep; }
}
// the chip above a step: "🔁 Разминка · фраза 2 из 3" on warm-up steps, "📘 Урок" on the first lesson step after them
// i: the step's place in the queue (fitStage draws steps that are not the current one)
function warmChip(step, i = G.pos){
  const n = warmCount();
  if (!n) return;
  if (step.warm){
    const k = i + 1;                         // warm-up steps come first in the queue
    $("#stage").insertAdjacentHTML("afterbegin", k === 1
      ? t("play.review.razminkaOsvezhimToChto", {n, phrasesWord: phrasesWord(n)})
      : t("play.review.razminkaFraza", {k, n}));
  } else if (i === n) $("#stage").insertAdjacentHTML("afterbegin", t("play.review.urok"));
}
// one answer in the warm-up (called by grade): the first answer of a phrase → SRS + "повторено сегодня";
// all phrases answered → its XP (warmPay) and the SRS cards are saved (also on exit, if something is not saved yet)
function warmAnswered(s, res, hints, prev){
  if (prev || G.warmResults[s.tg]) return;
  const r = hints ? "hint" : res;
  G.warmResults[s.tg] = r;
  srsReviewed(s.tg, G.queue[G.pos].type, r, "warm");
  G.warmUnsaved = true;
  if (G.warm.every(x => G.warmResults[x.tg])){
    warmPay(true);
    warmSave();
  } else if (!CLOUD) warmSave();
}
// XP of the warm-up (collected in G.warmXp) is given once, when the warm-up is complete (+WARM_DONE_XP), or —
// without the bonus — when the lesson is finished with a warm-up phrase skipped. An abandoned warm-up gives 0.
function warmPay(bonus){
  if (!G || G.warmPaid) return;
  G.warmPaid = true;
  const n = (G.warmXp || 0) + (bonus ? WARM_DONE_XP : 0);
  if (n) addXP(n);
}
function warmSave(){ if (G && G.warmUnsaved){ G.warmUnsaved = false; reviewSave(); } }
