// LT Quest — vocabulary: «Прочитано» / «Уникальных» / «Выучено» + the A1–C2 scale (bottom of the #goalCard card).
// A word = norm() of each tokens(lt) word: lower case, punctuation off, diacritics KEPT (kavą ≠ kavos), all words
// (function words too, like LingQ); a token without letters is skipped.
// - Прочитано: progress.words = {read} — the only stored number. + words of the phrase on the FIRST answer of an exercise
//   step (play.js grade, same place as goalTick; retry steps count, a re-answer not) and on the FIRST view of a reading
//   screen (learn card: its phrase; story: all its sentences; guarded by G.seen, kept in the attempt).
//   Cloud: also mirrored in ltq_goal_<nick> (streak.js goalStore / goalMergeLocal, merge = max).
//   Missing (old player) → once estimated from progress.sentences (ok + bad + seen) and SRS review_count.
// - Слов из пройденных уроков (= «Уникальных» of the plan) / Выучено: NOT stored, worked out from SRS.deck ∪ progress.sentences every time the card is drawn.
const VOCAB_LEVELS = [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]];

const wordKeys = tg => tokens(String(tg || "")).map(norm).filter(k => /\p{L}/u.test(k));
const fmtNum = n => Number(n || 0).toLocaleString("ru");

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
  const keys = [].concat(lts).flatMap(wordKeys);
  if (!keys.length) return;
  wordsState().read += keys.length;
  keys.forEach(k => { const a = wsGet(k); a[0]++; wsSet(k, a); });
  goalStore(); wsMirror();
}
// play.js next(): first view of a reading screen of this attempt
function wordsSeen(step){
  if (step.type === "learn") wordsRead(step.s.tg);
  else if (step.type === "read") wordsRead(G.pack.sentences.map(s => s.tg));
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
const wsGet = k => { const v = wstat()[k]; return v == null ? [0, 0, 0] : typeof v === "number" ? [v, 0, 0] : [...v]; };
const wsSet = (k, a) => { wstat()[k] = a[1] || a[2] ? a : a[0]; };
const wsMirror = () => { if (CLOUD && AUTH) store.set(ckey("ltq_wstat_" + AUTH.nick), wstat()); };
const wsOld = a => a.length < 4;                          // no r: its mistakes may belong to other words of the phrase
const wsStreak = a => wsOld(a) ? (a[1] && !a[2] ? 1 : 0) : a[3] || 0;   // old and not ⚠️ = answered right at least once since
const wsUnproven = a => !wsOld(a) && a[1] > 0 && !a[3];   // a mistake with no right answer since but the retry of the same round
const wsProblem = k => { const a = wsGet(k); return a[1] > 0 && a[2] === 1; };
// grade() (play.js), first answer of a step: res = {word: "ok" | "meh" | "bad"}
// retry = the repeat of a step answered wrong in this round: it clears ⚠️ as before, but isn't a proof the word is known
function wordsAnswered(res, retry){
  Object.entries(res || {}).forEach(([k, r]) => {
    if (r === "meh") return;
    const a = wsGet(k);
    if (r === "bad"){ a[1]++; a[2] = 1; a[3] = 0; }
    else { a[2] = 0; if (a[1] && !retry) a[3] = wsStreak(a) + 1; }
    wsSet(k, a);
  });
}
const WS_RANK = {ok: 0, meh: 1, bad: 2};
const wsWorst = (a, b) => !a ? b : WS_RANK[b] > WS_RANK[a] ? b : a;   // a word twice in a phrase: the worse answer
// What the SRS cards say about each word form: ph — phrases with it, learned (some phrase isMastered), last — its latest
// answer day, known — «familiar»: learned, or answered right (clean, active) in ≥ KNOWN_PHRASES different phrases, at
// least KNOWN_SHARE of the answered ones, on ≥ 2 different days (so one new lesson can't make its words familiar).
const KNOWN_PHRASES = 3, KNOWN_SHARE = 0.75;
function wordStats(){
  const m = new Map();
  Object.values(SRS.deck).forEach(c => {
    const good = c.last_result === "ok" && c.active_ok > 0, mastered = SRS.isMastered(c);
    new Set(wordKeys(c.tg)).forEach(k => {
      let x = m.get(k); if (!x) m.set(k, x = {ph: 0, done: 0, ok: 0, days: new Set(), learned: false, last: "", fresh: ""});
      x.ph++; if (c.last_result) x.done++;
      if (good){ x.ok++; [c.added, c.last_review].forEach(d => { if (d) x.days.add(String(d)); }); }
      if (mastered) x.learned = true;
      if (String(c.last_review || "") > x.last) x.last = String(c.last_review);
      [c.last_review, c.added].forEach(d => { if (d && String(d) > x.fresh) x.fresh = String(d); });
    });
  });
  m.forEach(x => { x.known = x.learned || (x.ok >= KNOWN_PHRASES && x.ok >= KNOWN_SHARE * x.done && x.days.size > 1); });
  return m;
}
// 🧩 build / ✍️ translate: the whole phrase is the answer (got = what was built / typed)
function phraseWordRes(tg, res, got){
  const out = {};
  if (res === "ok") wordKeys(tg).forEach(k => out[k] = "ok");
  else if (res === "bad"){
    const r = typedWordRes(got, tg), none = Object.values(r).every(x => x === "bad"), st = none ? wordStats() : null;
    tokens(tg).forEach(w => { const k = dueKey(w); if (k && r[k] === "bad" && !(none && (st.get(k) || {}).known)) out[k] = "bad"; });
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
function vocabCounts(){
  const uniq = new Set(), learned = new Set();
  const add = (set, tg) => wordKeys(tg).forEach(k => set.add(k));
  Object.values(SRS.deck).forEach(c => { add(uniq, c.tg); if (SRS.isMastered(c)) add(learned, c.tg); });
  Object.keys(progress.sentences || {}).forEach(tg => add(uniq, tg));
  return {uniq: uniq.size, learned: learned.size, read: wordsState().read};
}
// the level being aimed at: the first threshold not reached yet; null = C2 reached
const vocabGoal = learned => VOCAB_LEVELS.find(([, t]) => learned < t) || null;

// ---------- card + sheet ----------
// «Слов из пройденных уроков» (was «Уникальных», «В словаре», «Пройдено слов» — all unclear next to «Прочитано: 137»)
// — different words of the lessons finished to the end (= the 📖 Словарь tab); «Прочитано всего» — every word read,
// repeats included. Two parts that never break inside: on a phone the second one goes to its own line.
const VOCAB_SUB_TIP = "Слов из пройденных уроков — разные слова из уроков, пройденных до конца (они же во вкладке «Словарь»). Прочитано всего — все прочитанные слова, с повторами, даже в незаконченных уроках.";
function vocabHTML(){
  const v = vocabCounts(), g = vocabGoal(v.learned);
  const top = g ? `🎓 Цель ${g[0]} · Выучено ${fmtNum(v.learned)} / ${fmtNum(g[1])}` : `🎓 Уровень C2 · Выучено ${fmtNum(v.learned)}`;
  const pct = g ? Math.floor(100 * v.learned / g[1]) : 100;
  return `<div class="vocab" id="vocabBox">
    <div class="vocab-line" id="vocabLine">${top}</div>
    <div class="vocab-bar"><i style="width:${pct}%"></i></div>
    <button class="vocab-sub" id="vocabSub" title="${esc(VOCAB_SUB_TIP)}"><span>Слов из пройденных уроков: ${fmtNum(v.uniq)}</span><span id="vocabRead">Прочитано всего: ${fmtNum(v.read)} <span class="vocab-i">ⓘ</span></span></button></div>`;
}
// the whole block (easier to hit on a phone) → the A1–C2 sheet with what each number means (2026-12-13: it went to the
// «📖 Словарь» tab, which looked like «nothing happens» when that tab was already open); the tab has the same sheet's button
// «Прочитано всего» → its own sheet (what it counts and why it matters, 2026-12-14)
function wireVocab(){ $("#vocabBox").onclick = e => e.target.closest("#vocabRead") ? openRead() : openVocab(); }
function openVocab(){
  const v = vocabCounts(), g = vocabGoal(v.learned);
  $("#vocabScale").innerHTML = VOCAB_LEVELS.map(([lv, t]) => {
    const done = v.learned >= t, cur = g && g[0] === lv;
    return `<div class="vs-item${done ? " done" : ""}${cur ? " cur" : ""}"><b>${lv}</b><span>${fmtNum(t)} слов</span><span>${done ? "✓" : cur ? "◀ цель" : ""}</span></div>`;
  }).join("");
  const left = g ? g[1] - v.learned : 0;
  $("#vocabLeft").textContent = g ? `До ${g[0]} осталось ${fmtNum(left)} ${plural(left, "слово", "слова", "слов")} · выучено ${fmtNum(v.learned)}`
                                  : `Уровень C2 по словарю достигнут · выучено ${fmtNum(v.learned)}`;
  $("#vocabSheet").classList.remove("hidden");
}
// 📖 «Прочитано всего» sheet: the number, ≈ book pages (a page ≈ 250 words), what counts, why it matters
function openRead(){
  const r = wordsState().read, pages = Math.round(r / 250);
  $("#readNum").textContent = `${fmtNum(r)} ${plural(r, "слово", "слова", "слов")}`;
  $("#readPages").textContent = pages >= 1 ? `≈ ${fmtNum(pages)} ${plural(pages, "страница", "страницы", "страниц")} книги (страница ≈ 250 слов)` : "меньше страницы книги (страница ≈ 250 слов)";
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
