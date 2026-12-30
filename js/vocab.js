// LT Quest — vocabulary: «Прочитано» / «Уникальных» / «Выучено» + the A1–C2 scale (bottom of the #goalCard card).
// A word = norm() of each tokens(lt) word: lower case, punctuation off, diacritics KEPT (kavą ≠ kavos), all words
// (function words too, like LingQ); a token without letters is skipped.
// - Прочитано: progress.words = {read} — the only stored number. + words of the phrase on the FIRST answer of an exercise
//   step (play.js grade, same place as goalTick; retry steps count, a re-answer not) and on the FIRST view of a
//   learn card (its phrase). A story (all its sentences) — not when opened, only once the player presses «Понял историю»
//   or does an exercise after it: opened and left, or passed with the arrow › = not read. Guarded by G.seen, kept in the attempt ("look" = opened only).
//   Cloud: also mirrored in ltq_goal_<nick> (streak.js goalStore / goalMergeLocal, merge = max).
//   Missing (old player) → once estimated from progress.sentences (ok + bad + seen) and SRS review_count.
// - Слов из пройденных уроков (= «Уникальных» of the plan) / Выучено: NOT stored, worked out from SRS.deck ∪ progress.sentences every time the card is drawn.

const wordKeys = tg => tokens(String(tg || "")).map(norm).filter(k => /\p{L}/u.test(k));

// ---------- two words written the same (LANG.homo: kelias «дорога» / «несколько») ----------
// Everything about a word is kept by its id: the letters, for the second look-alike word "letters|its dictionary form" (kelias|keli).
// Which of the two a phrase has: the gloss of the word in its lesson; the lesson is not in the browser → the translation of the phrase.
const homoOf = k => (LANG.homo && Object.prototype.hasOwnProperty.call(LANG.homo, k) && LANG.homo[k]) || null;
const senseBy = (k, text) => { const H = homoOf(k); return H && H[0].test(String(text || "")) ? k + "|" + H[1] : k; };
const senseWord = id => String(id).split("|")[0];
const senseMemo = {lang: null, m: new Map()};             // phrase + word → gloss (once found, it doesn't change)
const senseOf = (tg, k) => { if (!homoOf(k)) return k; const x = senseFind(tg, k); return senseBy(k, x.g || x.nt); };
// known = by the translation of the word itself, not guessed by the translation of the phrase
const senseKnown = (tg, k) => !homoOf(k) || !!senseFind(tg, k).g;
function senseFind(tg, k){
  if (senseMemo.lang !== LANG){ senseMemo.lang = LANG; senseMemo.m.clear(); }
  const key = k + " " + tg; let g = senseMemo.m.get(key), nt = "";
  if (!g){
    const pools = [G && G.pack, ...lessons, ...Object.values(lessonCache), ...Object.values(AT.packs), ...Object.values(reviewLessons), ...BUILTIN];
    for (const P of pools) for (const s of (P && P.sentences) || []){
      if (!s || s.tg !== tg) continue;
      nt = nt || s.nt; g = glossFor(s, tokens(tg).find(w => norm(w) === k) || k);
      if (g){ senseMemo.m.set(key, g); return {g}; }
    }
    const kept = typeof glossOfPhrase === "function" && glossOfPhrase(tg, k);     // the lesson is not loaded: its words kept by the server
    if (kept){ senseMemo.m.set(key, kept); return {g: kept}; }
    nt = nt || (SRS.deck[tg] || {}).nt || ((progress.sentences || {})[tg] || {}).nt;
  }
  return {g, nt};
}
const wordIds = tg => wordKeys(tg).map(k => senseOf(tg, k));

// ---------- Прочитано ----------
function wordsBackfill(){
  let n = 0;
  Object.entries(progress.sentences || {}).forEach(([tg, r]) => { n += ((r.ok || 0) + (r.bad || 0) + (r.seen || 0)) * wordKeys(tg).length; });
  Object.values(SRS.deck).forEach(c => { n += (c.review_count || 0) * wordKeys(c.tg).length; });
  return {read: n};
}
const wordsState = () => progress.words || (progress.words = wordsBackfill());
// lts: one phrase or a list of phrases that were just read / answered. Each word form also gets +1 meeting (wstat).
function wordsRead(lts){
  const keys = [].concat(lts).flatMap(tg => wordKeys(tg).map(k => [tg, k]));
  if (!keys.length) return;
  wordsState().read += keys.length;
  keys.forEach(([tg, k]) => wsWhenKnown(tg, k, () => { const id = senseOf(tg, k), a = wsGet(id); a[0]++; wsSet(id, a); }));
  goalStore(); wsMirror();
}
// a story opened in this attempt (G.seen "look") is now read: counted once (exercises.js renderRead / play.js grade)
function storyRead(i){
  if (!G.seen || G.seen[i] !== "look") return;
  G.seen[i] = true; wordsSeen(G.queue[i]);
}
// a learn card at its first view (play.js next), a story when it is read (storyRead)
function wordsSeen(step){
  if (step.type === "learn") wordsRead(step.s.tg);
  else if (step.type === "read") wordsRead(readSents(step, G.pack).map(s => s.tg));
}

// ---------- per word: meetings and mistakes (step 4.5.1, «📖 Словарь») ----------
// progress.wstat = {word: n} or {word: [n, e, l, r]}: n — meetings (every place «Прочитано» counts: reading screens,
// first answer of an exercise step, review, warm-up), e — mistakes ON THIS WORD, l = 1 when the last graded answer
// on it was wrong, r — right answers in a row since that mistake (the retry right after a mistake doesn't count; no r =
// written before 2026-12-16, when a wrong 🧩 / ✍️ blamed every word of the phrase). ⚠️ in the dictionary = e > 0 && l = 1. Only what an exercise really asked is graded:
//   ⌨️ type — the word of the gap; 🎧 listen — each gap (a phrase typed whole: word by word); 🔗 match — each pair;
//   🧩 build / ✍️ translate — a wrong phrase marks only its meaningful words (no function words / < 3 letters, see dueKey)
//   that are missing / wrong in the answer: words in another order → none, only diacritics → none; nothing right at all
//   («Не знаю») → every meaningful word except the familiar ones (wordStats). A right one clears all its words. "meh" / a hint changes nothing.
// Old players: meetings estimated once from progress.sentences + SRS review_count (as «Прочитано»), no old mistakes
// (phrase-level errors can't tell which word was wrong). Cloud: also mirrored in ltq_wstat_<nick> (more meetings wins).
function wstatBackfill(){
  const m = {}, add = (tg, n) => { if (n > 0) wordKeys(tg).forEach(k => m[k] = (m[k] || 0) + n); };
  Object.entries(progress.sentences || {}).forEach(([tg, r]) => add(tg, (r.ok || 0) + (r.bad || 0) + (r.seen || 0)));
  Object.values(SRS.deck).forEach(c => add(c.tg, c.review_count || 0));
  return m;
}
const wsTotal = m => Object.values(m || {}).reduce((a, v) => a + (typeof v === "number" ? v : (v && v[0]) || 0), 0);
let wsMergedFor = null;
function wstat(){
  if (!progress.wstat) progress.wstat = wstatBackfill();
  if (CLOUD && AUTH && wsMergedFor !== AUTH.nick){          // once per player: a lesson left before its save
    wsMergedFor = AUTH.nick;
    const m = store.get(ckey("ltq_wstat_" + AUTH.nick), null);
    if (m && wsTotal(m) > wsTotal(progress.wstat)) progress.wstat = m;
  }
  return progress.wstat;
}
// The two look-alike words count apart, under "kelias|" and "kelias|keli". What was counted before by letters ("kelias") is left as it
// is (the server and other devices keep the bigger number, it can't be made smaller) and shared out once: the meetings by how often
// the phrases of each were met, the mistakes — to both when both were met (which of them it was, nobody knows). Not before the meaning of
// every phrase is known or the server has nothing more to say (glossSettled): until then both cards use the common counter.
function wsKey(id){
  const k = senseWord(id), H = homoOf(k); if (!H) return id;
  const m = wstat(), A = k + "|", B = k + "|" + H[1];
  if (m[k] != null && m[A] == null && m[B] == null){
    let a = 0, b = 0;
    const met = [...new Set([...Object.keys(SRS.deck), ...Object.keys(progress.sentences || {})])].filter(tg => wordKeys(tg).includes(k));
    if (typeof glossSettled === "function" && !glossSettled() && !met.every(tg => senseKnown(tg, k))) return k;
    met.forEach(tg => {
      const r = (progress.sentences || {})[tg] || {}, n = 1 + (r.ok || 0) + (r.bad || 0) + (r.seen || 0) + ((SRS.deck[tg] || {}).review_count || 0);
      if (senseOf(tg, k) === B) b += n; else a += n;
    });
    if (a + b){
      const v = typeof m[k] === "number" ? [m[k], 0, 0] : m[k], nb = Math.round(v[0] * b / (a + b)), put = (n, on) => on && (v[1] || v[2]) ? [n, ...v.slice(1)] : n;
      m[A] = put(v[0] - nb, a); m[B] = put(nb, b);
    } else if (id === k) return k;                         // its phrases are not known (yet)
  }
  return id === k ? A : B;
}
// a meeting / an answer of a look-alike word whose meaning is not known yet waits for the translations (js/gloss.js): counters only grow,
// a wrong guess would stay for good. No connection → counted by the guess, as nothing better will come.
// While the old common counter is not shared out yet (wsKey), even a known meaning waits: a mistake put into it would be copied to both words.
// No connection then → a meeting goes into the common counter (it is shared out by numbers), an answer keeps waiting for the next try.
let wsHeld = [], wsAsked = "";                            // wsAsked: whose translations are being waited for
const wsCommon = (tg, k) => wsKey(senseOf(tg, k)) === k;
function wsWhenKnown(tg, k, count, answer){
  if (!tg || !homoOf(k) || typeof glossSettled !== "function" || glossSettled() || (senseKnown(tg, k) && !wsCommon(tg, k))) return count();
  const key = glossKey(); wsHeld.push({key, tg, k, count, answer});
  if (wsAsked !== key){ wsAsked = key; glossSync().then(() => { if (wsAsked === key) wsAsked = ""; wsFlush(key); }); }
}
function wsFlush(key){
  const l = wsHeld.filter(x => x.key === key); wsHeld = wsHeld.filter(x => x.key !== key);
  if (!l.length || key !== glossKey()) return;            // the player / the course changed: not for these counters
  l.forEach(x => { if (x.answer && !glossSettled() && wsCommon(x.tg, x.k)) wsHeld.push(x); else x.count(); });
  wsMirror();
}
const wsGet = id => { const v = wstat()[wsKey(id)]; return v == null ? [0, 0, 0] : typeof v === "number" ? [v, 0, 0] : [...v]; };
const wsSet = (id, a) => { wstat()[wsKey(id)] = a[1] || a[2] ? a : a[0]; };
const wsMirror = () => { if (CLOUD && AUTH) store.set(ckey("ltq_wstat_" + AUTH.nick), wstat()); };
const wsOld = a => a.length < 4;                          // no r: its mistakes may belong to other words of the phrase
const wsStreak = a => wsOld(a) ? (a[1] && !a[2] ? 1 : 0) : a[3] || 0;   // old and not ⚠️ = answered right at least once since
const wsUnproven = a => !wsOld(a) && a[1] > 0 && !a[3];   // a mistake with no right answer since but the retry of the same round
const wsProblem = k => { const a = wsGet(k); return a[1] > 0 && a[2] === 1; };
// ---------- ✍️ written from memory = 🎓 learned (2026-12-30, Глеб) ----------
// A word is learned when the player WROTE it from the translation RECALL_N times: ⌨️ «впиши слово» on this word or ✍️ translate,
// in a review / warm-up (in a lesson the phrase was on the screen a minute ago), clean — no hint, diacritics right. 🧩 / 🔗 show the
// word and 🎧 says it: they don't count. Each time on another day, the pauses grow (RECALL_GAP days since the time before);
// an earlier right answer changes nothing. After 🎓 the same check goes on: 21, 60, then every 180 days.
// Only a real mistake in ⌨️ takes something away: a word on its way loses its last time, a learned one goes back to 2 of 3 (once a day).
// Nothing is taken, but nothing counts that day either (the answer was shown): a hint, diacritics, a slip of the finger or a synonym
// (recallSlip), a wrong ✍️ — another wording can't be told from a forgotten word, so ⌨️ asks the word later.
// progress.recall = {word id: [ms of the last answer that changed it, day, day, …]} (day = number of the day, dayOf; ≤ 6 of them).
const RECALL_N = 3, RECALL_GAP = [0, 2, 7, 21, 60, 180];
const recallDay = ms => Math.round(Date.parse(dayOf(ms) + "T00:00:00Z") / 864e5);
const recallGet = id => { const v = (progress.recall || {})[id]; return Array.isArray(v) ? v : [0]; };
const recallCount = id => recallGet(id).length - 1;
const recallLearned = id => recallCount(id) >= RECALL_N;
/** the first day (number) when a right answer counts; 0 = any day */
function recallFrom(id){
  const v = recallGet(id), n = v.length - 1;
  return Math.max(v[0] ? recallDay(v[0]) + 1 : 0, n ? v[n] + RECALL_GAP[Math.min(n, RECALL_GAP.length - 1)] : 0);
}
const recallReady = id => recallFrom(id) <= recallDay(Date.now());   // a learned word: its check is due
/** r: 1 = written right, -1 = a real mistake, 0 = neither */
function recallAnswer(id, r, now = Date.now()){
  const v = recallGet(id), day = recallDay(now), days = v.slice(1), n = days.length;
  if (r > 0){
    if (recallFrom(id) > day) return;
    days.push(day); if (days.length > RECALL_GAP.length) days.splice(-2, 1);
  } else if (r < 0 && !(v[0] && recallDay(v[0]) === day && days[n - 1] !== day)) days.length = n >= RECALL_N ? RECALL_N - 1 : Math.max(0, n - 1);
  (progress.recall = progress.recall || {})[id] = [now, ...days];
}
/** a wrong word in the gap that doesn't show the word is forgotten: one slip of the finger in a word of 5+ letters (not in its ending —
 *  that is the grammar — and not another word the player has met), or another word with the same translation */
function recallSlip(got, want){
  const a = plain(got), b = plain(want), k = norm(got);
  if (!a || !b) return false;
  const main = g => String(g).split(/[(;,\/—]/)[0].trim().toLowerCase(), of = w => {
    const out = new Set(), add = g => { const x = main(g); if (x) out.add(x); };
    [...lessons, ...Object.values(lessonCache), ...Object.values(AT.packs), ...Object.values(reviewLessons), ...BUILTIN].forEach(P => (P && P.sentences || []).forEach(s =>
      Object.entries(s && s.words || {}).forEach(([x, g]) => { if (g && norm(x) === w) add(g); })));
    if (typeof glossMaps === "function") glossMaps().forEach(m => (m.get(w) || []).forEach(add));
    return out; };
  const met = [...new Set([...Object.keys(SRS.deck), ...Object.keys(progress.sentences || {})])].some(tg => wordKeys(tg).includes(k));
  const mine = of(k);
  if (mine.size && [...of(norm(want))].some(x => mine.has(x))) return true;
  if (met || mine.size || b.length < 5) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  if (x.length === y.length && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)) return true;   // two letters swapped
  return a.slice(-2) === b.slice(-2) && (x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1));
}
/** the word of the phrase to be written now ("" = none): a due check of a learned one and the closest to learned first,
 *  then the longest; taken = words this round asks already */
function recallGap(tg, taken = new Set()){
  const ids = [...new Set(wordIds(tg))].filter(k => dueKey(senseWord(k)) && !taken.has(senseWord(k)) && !taken.has("~" + senseWord(k)) && recallReady(k));
  return senseWord(ids.sort((a, b) => recallCount(b) - recallCount(a) || senseWord(b).length - senseWord(a).length)[0] || "");
}
// grade() (play.js), first answer of a step: res = {word: "ok" | "meh" | "bad"}
// retry = the repeat of a step answered wrong in this round: it clears ⚠️ as before, but isn't a proof the word is known
// tg = the phrase of the exercise: which of two look-alike words was asked
// written = ⌨️ / ✍️ in a review: {loss: a mistake here is a real one, hint} → recallAnswer
function wordsAnswered(res, retry, tg, written){
  const now = Date.now();
  Object.entries(res || {}).forEach(([w, r]) => {
    if (r === "meh" && !written) return;
    wsWhenKnown(tg, w, () => {
      const k = tg ? senseOf(tg, w) : w, a = wsGet(k);
      if (r === "bad"){ a[1]++; a[2] = 1; a[3] = 0; }
      else if (r === "ok"){ a[2] = 0; if (a[1] && !retry) a[3] = wsStreak(a) + 1; }
      if (r !== "meh") wsSet(k, a);
      if (written && !retry) recallAnswer(k, r === "ok" && !written.hint ? 1 : r === "bad" && written.loss ? -1 : 0, now);
    }, true);
  });
}
const WS_RANK = {ok: 0, meh: 1, bad: 2};
const wsWorst = (a, b) => !a ? b : WS_RANK[b] > WS_RANK[a] ? b : a;   // a word twice in a phrase: the worse answer
// What the SRS cards say about each word form: ph — phrases with it, learned (written from memory, recallLearned),
// mastered (some phrase isMastered), last — its latest
// answer day, known — «familiar»: learned, mastered, or answered right (clean, active) in ≥ KNOWN_PHRASES different phrases, at
// least KNOWN_SHARE of the answered ones, on ≥ 2 different days (so one new lesson can't make its words familiar).
const KNOWN_PHRASES = 3, KNOWN_SHARE = 0.75;
function wordStats(){
  const m = new Map();
  Object.values(SRS.deck).forEach(c => {
    const good = c.last_result === "ok" && c.active_ok > 0, mastered = SRS.isMastered(c);
    new Set(wordIds(c.tg)).forEach(k => {
      let x = m.get(k); if (!x) m.set(k, x = {ph: 0, done: 0, ok: 0, days: new Set(), learned: recallLearned(k), mastered: false, last: "", fresh: ""});
      x.ph++; if (c.last_result) x.done++;
      if (good){ x.ok++; [c.added, c.last_review].forEach(d => { if (d) x.days.add(String(d)); }); }
      if (mastered) x.mastered = true;
      if (String(c.last_review || "") > x.last) x.last = String(c.last_review);
      [c.last_review, c.added].forEach(d => { if (d && String(d) > x.fresh) x.fresh = String(d); });
    });
  });
  m.forEach(x => { x.known = x.learned || x.mastered || (x.ok >= KNOWN_PHRASES && x.ok >= KNOWN_SHARE * x.done && x.days.size > 1); });
  return m;
}
// 🧩 build / ✍️ translate: the whole phrase is the answer (got = what was built / typed)
function phraseWordRes(tg, res, got){
  const out = {};
  if (res === "ok") wordKeys(tg).forEach(k => out[k] = "ok");
  else if (res === "bad"){
    const r = typedWordRes(got, tg), none = Object.values(r).every(x => x === "bad"), st = none ? wordStats() : null;
    tokens(tg).forEach(w => { const k = dueKey(w); if (k && r[k] === "bad" && !(none && (st.get(senseOf(tg, k)) || {}).known)) out[k] = "bad"; });
  }
  return out;
}
// 🎧 a short phrase typed whole: each word of the phrase against the answer (its place first, then anywhere — a lost
// or an extra word must not shift the rest); same form = ok, only diacritics differ = meh, else bad
function typedWordRes(typed, tg){
  const got = tokens(String(typed || "")), out = {};
  tokens(tg).forEach((w, i) => {
    const k = norm(w); if (!/\p{L}/u.test(k)) return;
    const r = (got[i] && norm(got[i]) === k) || got.some(g => norm(g) === k) ? "ok"
            : got.some(g => plain(g) === plain(w)) ? "meh" : "bad";
    out[k] = wsWorst(out[k], r);
  });
  return out;
}

// ---------- Уникальных / Выучено ----------
// learned — written from memory (above); mastered — words of the phrases remembered for long (SRS.isMastered; «Выучено» before 2026-12-30)
function vocabCounts(){
  const uniq = new Set(), mastered = new Set();
  const add = (set, tg) => wordIds(tg).forEach(k => set.add(k));
  Object.values(SRS.deck).forEach(c => { add(uniq, c.tg); if (SRS.isMastered(c)) add(mastered, c.tg); });
  Object.keys(progress.sentences || {}).forEach(tg => add(uniq, tg));
  const learned = [...uniq].filter(recallLearned).length;
  return {uniq: uniq.size, learned, mastered: mastered.size, soon: [...mastered].filter(k => !recallLearned(k)).length, read: wordsState().read};
}
// the level being aimed at: the first threshold not reached yet; null = C2 reached
const vocabGoal = learned => LANG.vocabLevels.find(([, t]) => learned < t) || null;

// ---------- card + sheet ----------
// «Слов из пройденных уроков» (was «Уникальных», «В словаре», «Пройдено слов» — all unclear next to «Прочитано: 137»)
// — different words of the lessons finished to the end (= the 📖 Словарь tab); «Прочитано всего» — every word read,
// repeats included. Two parts that never break inside: on a phone the second one goes to its own line.
const vocabSubTip = () => t("words.vocab.subTip");
function vocabHTML(){
  const v = vocabCounts(), g = vocabGoal(v.learned);
  const top = g ? t("words.vocab.celVyucheno", {v: g[0], learned: fmtNum(v.learned), v2: fmtNum(g[1])}) : t("words.vocab.urovenC2Vyucheno", {learned: fmtNum(v.learned)});
  const pct = g ? Math.floor(100 * v.learned / g[1]) : 100;
  return t("words.vocab.slovProydennyhUrokovProchitano", {top, pct, VOCAB_SUB_TIP: esc(vocabSubTip()), uniq: fmtNum(v.uniq), read: fmtNum(v.read)});
}
// the whole block (easier to hit on a phone) → the A1–C2 sheet with what each number means (2026-12-13: it went to the
// «📖 Словарь» tab, which looked like «nothing happens» when that tab was already open); the tab has the same sheet's button
// «Прочитано всего» → its own sheet (what it counts and why it matters, 2026-12-14)
function wireVocab(){ $("#vocabBox").onclick = e => e.target.closest("#vocabRead") ? openRead() : openVocab(); }
function openVocab(){
  const v = vocabCounts(), g = vocabGoal(v.learned);
  $("#vocabScale").innerHTML = LANG.vocabLevels.map(([lv, t]) => {
    const done = v.learned >= t, cur = g && g[0] === lv;
    return I18N.t("words.vocab.slov", {done: done ? " done" : "", cur: cur ? " cur" : "", lv, t: fmtNum(t), done2: done ? "✓" : cur ? I18N.t("words.vocab.cel") : ""});
  }).join("");
  const left = g ? g[1] - v.learned : 0;
  $("#vocabLeft").textContent = g ? t("words.vocab.ostalosVyucheno", {v: g[0], count: tn("words.vocab.slov2", left, {n: fmtNum(left)}), learned: fmtNum(v.learned)})
                                  : t("words.vocab.urovenC2SlovaryuDostignut", {learned: fmtNum(v.learned)});
  if (v.soon) $("#vocabLeft").insertAdjacentHTML("beforeend", t("words.vocab.soon", {count: tn("words.vocab.slov2", v.soon, {n: fmtNum(v.soon)})}));
  $("#vocabSheet").classList.remove("hidden");
}
// 📖 «Прочитано всего» sheet: the number, ≈ book pages (a page ≈ 250 words), what counts, why it matters
function openRead(){
  const r = wordsState().read, pages = Math.round(r / 250);
  $("#readNum").textContent = `${tn("words.vocab.slov2", r, {n: fmtNum(r)})}`;
  $("#readPages").textContent = pages >= 1 ? t("words.vocab.knigiStranica250Slov", {count: tn("words.vocab.stranic", pages, {n: fmtNum(pages)})}) : t("words.vocab.mensheStranicyKnigiStranica");
  $("#readSheet").classList.remove("hidden");
}
function closeRead(){ $("#readSheet").classList.add("hidden"); }
$("#readClose").onclick = closeRead;
$("#readSheet").onclick = e => { if (e.target.id === "readSheet") closeRead(); };
$("#readScale").onclick = () => { closeRead(); openVocab(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#readSheet").classList.contains("hidden")) closeRead(); });
function closeVocab(){ $("#vocabSheet").classList.add("hidden"); }
$("#vocabClose").onclick = closeVocab;
$("#vocabSheet").onclick = e => { if (e.target.id === "vocabSheet") closeVocab(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#vocabSheet").classList.contains("hidden")) closeVocab(); });

// the interface language changed: an open A1–C2 / «Прочитано всего» sheet is drawn again (the box on home: renderHome)
onUiLang(() => { if (!$("#vocabSheet").classList.contains("hidden")) openVocab(); if (!$("#readSheet").classList.contains("hidden")) openRead(); });
