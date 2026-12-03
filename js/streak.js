// LT Quest — home card «🔥 Серия + 🎯 Цель дня» (its bottom part — vocabulary — is js/vocab.js).
// progress.dayGoal = {day, kind:"review"|"problems"|"lesson", target (≥ 12, all done → 15), done, items?, lesson?, round?} — set at the first home
//   render of the day, then FIXED until midnight. Any first answer of an exercise step today (lesson, warm-up, review,
//   problems; retry steps too, a re-answer of the same step not) → done+1 (play.js grade → goalTick).
// progress.streak = {count, best, last:"YYYY-MM-DD"} — a day counts when done reaches target (no freeze).
// Saved with progress (cloud _data / guest localStorage). Cloud: also mirrored in this browser (ltq_goal_<nick>),
// so answers given since the last server save survive a reload.
const GOAL_MIN = 12, GOAL_MAX = 20, GOAL_ALL_DONE = 15;
let goalHold = false;                 // init(): until the SRS cards are loaded / seeded the goal is not computed

const plural = (n, one, few, many) => n%10===1&&n%100!==11 ? one : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? few : many;
const yesterdayKey = () => SRS.addDays(todayKey(), -1);

// ---------- streak ----------
// once: an old player without progress.streak gets it from the days of the finished lessons (progress.sessions)
function streakBackfill(){
  const days = [...new Set((progress.sessions || []).map(s => s.day || dayOf(s.date)))].sort();
  let run = 0, best = 0, prev = "";
  days.forEach(d => { run = prev && SRS.addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; });
  return {count: run, best, last: prev};
}
function streakState(){ return progress.streak || (progress.streak = streakBackfill()); }
// today is done: yesterday counted → +1, older / never → 1
function streakCount(){
  const s = streakState(), t = todayKey();
  if (s.last === t) return;
  s.count = s.last === yesterdayKey() ? (s.count || 0) + 1 : 1;
  s.best = Math.max(s.best || 0, s.count); s.last = t;
}
// the number shown: a streak not continued yesterday or today is gone
const streakShown = () => { const s = streakState(); return s.last === todayKey() || s.last === yesterdayKey() ? s.count : 0; };

// ---------- day goal ----------
// size of a review / problems goal: random 12…min(20, n); never below 12 — with fewer phrases the rest is made up
// in a lesson (a day must not close with a single answer)
const goalSize = n => n <= GOAL_MIN ? GOAL_MIN : GOAL_MIN + Math.floor(Math.random() * (Math.min(GOAL_MAX, n) - GOAL_MIN + 1));
// exercise steps of a lesson (as startGame builds them; no read / learn screens): 🔗 match if it has one, 🧩 build for
// 2+ words, ⌨️ type / 🎧 listen always
const lessonExercises = p => (p.sentences || []).reduce((n, s) =>
  n + 1 + (tokens(s.lt).length > 1 ? 1 : 0) + (matchable(s, p.sentences) ? 1 : 0), 0);
// the lesson of a "lesson" goal: the last started one (its FULL size, not what is left), else the first not finished
// lesson in the list order; null = all finished
function goalLesson(){
  const a = [...AT.attempts].filter(x => AT.packs[x.key]).sort((x, y) => String(y.savedAt).localeCompare(String(x.savedAt)))[0];
  if (a) return AT.packs[a.key];
  const list = [...lessons];
  if (!list.some(x => x.id === "starter" || sentKey(x) === sentKey(STARTER))) list.push(STARTER);
  const L = list.find(l => !lessonFinished(l));
  return L ? (L.sentences ? L : lessonCache[L.id] || L) : null;
}
// cloud index without sentences (lesson not opened yet): about 2.5 exercises per sentence
const goalLessonSize = p => p.sentences ? lessonExercises(p) : Math.round(2.5 * (p.count || 4));
function dayGoal(){
  const t = todayKey();
  let g = progress.dayGoal;
  if (g && g.day === t) return g;
  const due = reviewDue().length, prob = problemCards().length;
  // items: how many phrases there are to review now (< target → the hint adds "+ N заданий в уроке")
  if (due) g = {kind: "review", target: goalSize(due), items: Math.min(due, GOAL_MAX)};
  else if (prob) g = {kind: "problems", target: goalSize(prob), items: Math.min(prob, GOAL_MAX)};
  else { const L = goalLesson(); g = {kind: "lesson", target: L ? Math.max(GOAL_MIN, goalLessonSize(L)) : GOAL_ALL_DONE, lesson: L ? L.pack : ""}; }
  progress.dayGoal = g = {day: t, ...g, done: 0};
  goalStore();
  return g;
}
// review.js pickReview: the FIRST round of the day of the goal's kind has exactly the goal's size (0 = no such round)
function goalRoundSize(mode){
  const g = progress.dayGoal;
  if (!g || g.day !== todayKey() || g.kind !== mode || g.round) return 0;
  g.round = true; goalStore();
  return g.target;
}
// one answered exercise step (play.js grade, first answer of the step)
function goalTick(){
  if (goalHold) return;
  const g = dayGoal();
  g.done = (g.done || 0) + 1;
  const hit = g.done >= g.target && streakState().last !== todayKey();
  if (hit) streakCount();
  goalStore();
  if (hit && CLOUD) saveChain = saveChain.then(() => saveProgress());   // the new day of the streak → server now
}
// guest: the whole progress in localStorage; cloud: a mirror of goal + streak (server gets them with the next save)
function goalStore(){
  if (!CLOUD){ progress.xp = xp; store.set("ltq_progress", progress); return; }
  if (AUTH) store.set("ltq_goal_" + AUTH.nick, {dayGoal: progress.dayGoal, streak: progress.streak, words: progress.words});
}
// cloud start (auth.js init): take the mirror where it is newer than what the server has
function goalMergeLocal(){
  const m = AUTH && store.get("ltq_goal_" + AUTH.nick, null);
  if (!m) return;
  const g = progress.dayGoal, lg = m.dayGoal, s = progress.streak, ls = m.streak;
  if (lg && (!g || lg.day > g.day || (lg.day === g.day && (lg.done || 0) > (g.done || 0)))) progress.dayGoal = lg;
  if (ls && (!s || String(ls.last || "") > String(s.last || ""))) progress.streak = ls;
  const w = progress.words, lw = m.words;                    // 📖 «Прочитано» (js/vocab.js): the bigger one
  if (lw && (!w || (lw.read || 0) > (w.read || 0))) progress.words = {read: lw.read || 0};
}

// ---------- card ----------
function renderGoal(){
  const el = $("#goalCard");
  if (goalHold){ el.classList.add("hidden"); return; }
  const s = streakState(), g = dayGoal(), n = streakShown(), t = todayKey();
  const lit = s.last === t, full = g.done >= g.target;
  const pct = Math.min(100, Math.round(100 * g.done / g.target));
  const k = Math.min(g.items || g.target, g.target), rest = g.target - k;
  const plus = rest ? ` + ${rest} ${plural(rest, "задание", "задания", "заданий")} в уроке` : "";
  const what = g.kind === "review" ? `🔁 повтори ${k} ${plural(k, "фразу", "фразы", "фраз")}${plus}`
    : g.kind === "problems" ? `⚠️ прогони ${k} ${plural(k, "проблемную фразу", "проблемные фразы", "проблемных фраз")}${plus}`
    : `📘 ${g.target} ${plural(g.target, "задание", "задания", "заданий")}${g.lesson ? ` · «${esc(g.lesson)}»` : ""}`;
  el.innerHTML = `<div class="streak-line ${lit ? "lit" : n ? "dim" : "off"}" id="streakLine">` +
      (n ? `🔥 <b>${n}</b> ${plural(n, "день", "дня", "дней")} подряд` : "🔥 Начни серию сегодня") +
      (s.best ? `<span class="streak-best"> · рекорд ${s.best}</span>` : "") + `</div>` +
    (!lit && n ? `<div class="streak-hint">сделай занятие сегодня, чтобы не потерять серию</div>` : "") +
    `<div class="goal-line" id="goalLine">🎯 Цель дня · ${full ? "✓ Цель дня выполнена!" : what}</div>
    <div class="goal-bar${full ? " full" : ""}"><i style="width:${pct}%"></i><span id="goalNum">${Math.min(g.done, g.target)} / ${g.target}</span></div>` +
    vocabHTML();                               // 🎓 Выучено / Уникальных / Прочитано (js/vocab.js)
  wireVocab();
  el.classList.remove("hidden");
}
