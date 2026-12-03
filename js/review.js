// LT Quest — review mode: the SRS phrases due today, one exercise each, in their own lesson context.
// Not a lesson: no attempt is kept, finish() is never called, so progress.sentences / sessions / packs,
// the «Прогресс» sheet and the reports stay as they are. Answers → SRS.answerCard, XP → progress.xp,
// count of reviewed phrases → progress.reviews {"YYYY-MM-DD": n} (last 30 days). An orphan phrase (lesson deleted)
// is shown with the ru kept in its SRS card.
// Exercise screens are the lesson ones (renderBuild / renderType + grade) — they see G.review and do the rest here.

const REVIEW_MIN = 12, REVIEW_MAX = 20;               // phrases per round: random in this range, fixed at the start
const REVIEW_XP = {ok:5, meh:3, hint:2, bad:0};        // per phrase, first answer only (a retry in the round gives 0)
const REVIEW_DONE_XP = 10;                             // every phrase of the round answered
const REVIEW_SAVE_EVERY = 5;                           // cloud: save SRS + XP every N answers (and at the end / on exit)
const REVIEW_DAYS = 30;                                // progress.reviews keeps this many days
// fallback distractors for players with few phrases: frequent A1 words
const REVIEW_COMMON = ("yra aš tu jis ji mes jūs jie ne taip labai kur kas kada kodėl čia ten dabar šiandien rytoj vakar " +
  "namo namuose gerai blogai noriu turiu einu matau žinau myliu gyvenu dirbu valgau geriu kava arbata vanduo duona " +
  "pienas namas miestas gatvė mokykla draugas mama tėtis vaikas šuo katė knyga diena naktis rytas vakaras didelis " +
  "mažas gražus geras naujas senas su be į iš ant prie ir bet").split(" ");

const reviewLessons = {};          // lesson_id → lesson | null (deleted / not found), for this page load
const reviewSkip = new Set();      // lt of due phrases that can't be shown (no translation anywhere)
let reviewBusy = false;

const phrasesWord = n => n%10===1&&n%100!==11 ? "фраза" : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? "фразы" : "фраз";
const reviewedToday = () => ((progress.reviews || {})[todayKey()]) || 0;
const reviewDue = () => SRS.due(SRS.deck).filter(c => !reviewSkip.has(c.lt));

// ---------- where a phrase comes from ----------
async function reviewLesson(id){
  if (!id) return null;
  if (id in reviewLessons) return reviewLessons[id];
  let L = null;
  if (CLOUD){
    try { L = await loadLesson({id}); }
    catch(e){ if (e.net) throw e; }               // "урок не найден" → orphan; no connection → stop and say so
  } else L = lessons.find(l => l.id === id && l.sentences) || null;
  return reviewLessons[id] = L;
}
// The sentence with its emoji / words / note: from its own lesson, else from any lesson we have that has the same lt,
// else an orphan {lt, ru} with ru kept in the SRS card. No ru anywhere → null (skipped).
function reviewSentence(card){
  const pools = [reviewLessons[card.lesson_id], ...Object.values(reviewLessons), ...Object.values(lessonCache),
                 ...lessons, ...Object.values(AT.packs), STARTER];
  let s = null, src = [];
  for (const P of pools){
    const x = P && (P.sentences || []).find(y => y.lt === card.lt);
    if (x){ s = x; src = P.sentences; break; }
  }
  const ru = (s && s.ru) || card.ru;
  if (!ru || !tokens(card.lt).length) return null;
  return { s: {...(s || {}), lt: card.lt, ru}, src };
}
async function pickReview(){
  const target = REVIEW_MIN + Math.floor(Math.random() * (REVIEW_MAX - REVIEW_MIN + 1));
  const due = reviewDue(), items = [];
  for (let k = 0; k < due.length && items.length < target; ){
    const chunk = due.slice(k, k + target - items.length); k += chunk.length;
    await Promise.all([...new Set(chunk.map(c => c.lesson_id).filter(Boolean))].map(reviewLesson));
    chunk.forEach(c => { const r = reviewSentence(c); if (r) items.push(r); else reviewSkip.add(c.lt); });
  }
  // a card still without a translation takes it from its lesson (saved with the next save)
  const ruOf = {}; items.forEach(it => { ruOf[it.s.lt] = it.s.ru; });
  SRS.fillRu(lt => ruOf[lt]);
  return items;
}

// ---------- distractors for "build": 2 extra tiles for a 2-word phrase, 3 for longer ones ----------
// Candidates: the phrase's own lesson (same topic), the other phrases of the round, the player's whole deck,
// a list of frequent words. Ranked: same ending as a word of the phrase (same grammatical form) +3,
// same lesson +2, similar length +1. Words of the phrase itself (also without diacritics) never come in.
function reviewDistractors(s, src, others){
  const words = tokens(s.lt), need = words.length >= 3 ? 3 : 2;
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
  from((src || []).flatMap(x => tokens(x.lt)), 2);
  from(others.flatMap(x => tokens(x.lt)), 0);
  from(Object.keys(SRS.deck).flatMap(tokens), 0);
  from(REVIEW_COMMON, 0);
  return cands.sort((a, b) => b.score - a.score).slice(0, need).map(c => c.w);
}

// ---------- start ----------
async function startReview(more){
  if (reviewBusy) return;
  reviewBusy = true;
  try {
    const items = await withLoader(more ? $("#playSave") : $("#homeSave"), "собираю фразы для повтора…", pickReview);
    if (!more && !$("#play").classList.contains("hidden")) return;   // something else was opened meanwhile
    if (!items.length){ banner("ℹ️ Сейчас нечего повторять."); renderHome(); return; }
    startReviewGame(items);
  } catch(e){ banner("⚠️ " + esc(e.message)); if (more) renderHome(); }
  finally { reviewBusy = false; }
}
function startReviewGame(items){
  const sents = items.map((it, i) => ({...it.s, i}));
  const queue = sents.map(s => ({type: tokens(s.lt).length > 1 ? "build" : "type", s}));
  // renderBuild takes its extra tiles from G.pack.sentences → for each build step: the phrase + exactly its distractors
  const pools = {};
  queue.forEach((st, k) => { if (st.type === "build")
    pools[st.s.lt] = [st.s, {lt: reviewDistractors(st.s, items[k].src, sents.filter(x => x !== st.s)).join(" ")}]; });
  G = { review:true, reviewSents:sents, reviewPools:pools, reviewResults:{}, reviewCount:0,
        aid:"r"+Date.now().toString(36), pack:{pack:"🔁 Повторение", sentences:sents}, queue, pos:0, total:queue.length,
        stats:{}, combo:0, correct:0, answered:0, startedAt:Date.now(), elapsedMs:0, segStart:Date.now(), xpStart:xp,
        answers:{}, seen:{} };
  sents.forEach(s => G.stats[s.i] = {s, ok:0, bad:0, errors:[]});
  banner(""); show("play"); next();
}
// called by next() before a review step is drawn (also for the retry of a wrong phrase)
function reviewBeforeStep(step){ G.pack.sentences = (step.s && G.reviewPools[step.s.lt]) || G.reviewSents; }

// ---------- one answer (called by grade) ----------
// Only the first answer of a phrase counts: a re-answer of the same step or the retry later in the round doesn't
// (wrong, then right = wrong). mark as in lessons: hint → "hint", no diacritics → "meh".
function reviewAnswered(s, res, hints, prev){
  const step = G.queue[G.pos];
  if (prev || step.retry || G.reviewResults[s.lt]) return;
  const r = hints ? "hint" : res;
  G.reviewResults[s.lt] = r;
  try { SRS.answerCard(s.lt, r !== "bad", step.type, undefined, r === "hint" || r === "meh" ? r : ""); }
  catch(e){ console.error("SRS", e); }
  const R = progress.reviews = progress.reviews || {}, day = todayKey(), from = SRS.addDays(day, -(REVIEW_DAYS - 1));
  R[day] = (R[day] || 0) + 1;
  Object.keys(R).forEach(d => { if (d < from) delete R[d]; });
  G.reviewCount++;
  if (!CLOUD || G.reviewCount % REVIEW_SAVE_EVERY === 0) reviewSave();
}
// SRS cards (body.srs) + progress.xp + progress.reviews with the usual "progress" request; sessions don't change,
// so the server doesn't rebuild «Прогресс». Guest: localStorage.
function reviewSave(){
  if (CLOUD) saveChain = saveChain.then(() => saveProgress());
  else saveProgress();
}

// ---------- end ----------
function finishReview(){
  stopStory(); closeSteps();
  G.pos = G.queue.length; renderPlaybar();
  if (!G.reviewDone){
    G.reviewDone = true;
    if (G.reviewSents.every(s => G.reviewResults[s.lt])) addXP(REVIEW_DONE_XP);
    if (G.reviewCount || xp !== G.xpStart) reviewSave();
  }
  const res = Object.values(G.reviewResults), n = res.length;
  const good = res.filter(r => r !== "bad").length, bad = n - good;
  const left = reviewDue().length, gained = Math.max(0, xp - G.xpStart), today = reviewedToday();
  $("#stage").innerHTML = `<div class="review-done">
    <div style="font-size:56px">${left ? "✅" : "🎉"}</div>
    <h2 style="margin:6px 0">${left ? "Заход пройден" : "Готово, на сегодня всё!"}</h2>
    <div class="muted">${n ? `Верно ${good} из ${n} · +${gained} XP` : "Ни одной фразы не отвечено"}</div>
    ${bad ? `<div class="muted" style="margin-top:4px">❌ ${bad} ${phrasesWord(bad)} с ошибкой — ${bad%10===1&&bad%100!==11 ? "вернётся" : "вернутся"} завтра</div>` : ""}
    <div class="review-count">🔁 Повторено сегодня: <b>${today}</b> ${phrasesWord(today)}</div>
    <div class="row" style="justify-content:center;margin-top:16px">
      ${left ? `<button class="btn" id="revMoreBtn">Ещё ${left} → продолжить</button>` : ""}
      <button class="btn${left ? " ghost" : ""}" id="revHomeBtn">На главную</button></div></div>`;
  if (left) $("#revMoreBtn").onclick = () => startReview(true);
  $("#revHomeBtn").onclick = exitReview;
  ($("#revMoreBtn") || $("#revHomeBtn")).focus();
}
function exitReview(){
  stopStory(); stopSound(); closeSteps();
  if (!G.reviewDone && G.reviewCount) reviewSave();
  G.reviewDone = true;
  renderHome();
}
