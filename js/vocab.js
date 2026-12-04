// LT Quest — vocabulary: «Прочитано» / «Уникальных» / «Выучено» + the A1–C2 scale (bottom of the #goalCard card).
// A word = norm() of each tokens(lt) word: lower case, punctuation off, diacritics KEPT (kavą ≠ kavos), all words
// (function words too, like LingQ); a token without letters is skipped.
// - Прочитано: progress.words = {read} — the only stored number. + words of the phrase on the FIRST answer of an exercise
//   step (play.js grade, same place as goalTick; retry steps count, a re-answer not) and on the FIRST view of a reading
//   screen (learn card: its phrase; story: all its sentences; guarded by G.seen, kept in the attempt).
//   Cloud: also mirrored in ltq_goal_<nick> (streak.js goalStore / goalMergeLocal, merge = max).
//   Missing (old player) → once estimated from progress.sentences (ok + bad + seen) and SRS review_count.
// - Уникальных / Выучено: NOT stored, worked out from SRS.deck ∪ progress.sentences every time the card is drawn.
const VOCAB_LEVELS = [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]];

const wordKeys = lt => tokens(String(lt || "")).map(norm).filter(k => /\p{L}/u.test(k));
const fmtNum = n => Number(n || 0).toLocaleString("ru");

// ---------- Прочитано ----------
function wordsBackfill(){
  let n = 0;
  Object.entries(progress.sentences || {}).forEach(([lt, r]) => { n += ((r.ok || 0) + (r.bad || 0) + (r.seen || 0)) * wordKeys(lt).length; });
  Object.values(SRS.deck).forEach(c => { n += (c.review_count || 0) * wordKeys(c.lt).length; });
  return {read: n};
}
const wordsState = () => progress.words || (progress.words = wordsBackfill());
// lts: one phrase or a list of phrases that were just read / answered
function wordsRead(lts){
  const n = [].concat(lts).reduce((a, lt) => a + wordKeys(lt).length, 0);
  if (!n) return;
  wordsState().read += n;
  goalStore();
}
// play.js next(): first view of a reading screen of this attempt
function wordsSeen(step){
  if (step.type === "learn") wordsRead(step.s.lt);
  else if (step.type === "read") wordsRead(G.pack.sentences.map(s => s.lt));
}

// ---------- Уникальных / Выучено ----------
function vocabCounts(){
  const uniq = new Set(), learned = new Set();
  const add = (set, lt) => wordKeys(lt).forEach(k => set.add(k));
  Object.values(SRS.deck).forEach(c => { add(uniq, c.lt); if (SRS.isMastered(c)) add(learned, c.lt); });
  Object.keys(progress.sentences || {}).forEach(lt => add(uniq, lt));
  return {uniq: uniq.size, learned: learned.size, read: wordsState().read};
}
// the level being aimed at: the first threshold not reached yet; null = C2 reached
const vocabGoal = learned => VOCAB_LEVELS.find(([, t]) => learned < t) || null;

// ---------- card + sheet ----------
function vocabHTML(){
  const v = vocabCounts(), g = vocabGoal(v.learned);
  const top = g ? `🎓 Цель ${g[0]} · Выучено ${fmtNum(v.learned)} / ${fmtNum(g[1])}` : `🎓 Уровень C2 · Выучено ${fmtNum(v.learned)}`;
  const pct = g ? Math.floor(100 * v.learned / g[1]) : 100;
  return `<div class="vocab" id="vocabBox">
    <div class="vocab-line" id="vocabLine">${top}</div>
    <div class="vocab-bar"><i style="width:${pct}%"></i></div>
    <button class="vocab-sub" id="vocabSub">Уникальных: ${fmtNum(v.uniq)} · Прочитано: ${fmtNum(v.read)} ${plural(v.read, "слово", "слова", "слов")} <span class="vocab-i">ⓘ</span></button></div>`;
}
// the whole block (easier to hit on a phone) → the «📖 Словарь» tab (js/dict.js); the A1–C2 sheet opens from its button
function wireVocab(){ $("#vocabBox").onclick = openDict; }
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
function closeVocab(){ $("#vocabSheet").classList.add("hidden"); }
$("#vocabClose").onclick = closeVocab;
$("#vocabSheet").onclick = e => { if (e.target.id === "vocabSheet") closeVocab(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#vocabSheet").classList.contains("hidden")) closeVocab(); });
