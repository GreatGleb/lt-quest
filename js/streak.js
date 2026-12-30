// LT Quest — home card «🔥 Серия + 🎯 Цель дня» (its bottom part — vocabulary — is js/vocab.js).
// progress.dayGoal = {day, kind:"review"|"problems"|"lesson", target (≥ 12, all done → 15), done, items?, lesson?, round?} — set at the first home
//   render of the day, then FIXED until the next day (3:00, js/srs.js dayKey). Any first answer of an exercise step today (lesson, warm-up, review,
//   problems; retry steps too, a re-answer of the same step not) → done+1 (play.js grade → goalTick).
// progress.streak = {count, best, last:"YYYY-MM-DD"} — a day counts when done reaches target (no freeze).
// Saved with progress (cloud _data / guest localStorage). Cloud: also mirrored in this browser (ltq_goal_<nick>),
// so answers given since the last server save survive a reload.
const GOAL_MIN = 12, GOAL_MAX = 20, GOAL_ALL_DONE = 15;
let goalHold = false;                 // init(): until the SRS cards are loaded / seeded the goal is not computed

// DEPRECATED (Я4): kept so the files of the other groups work until they switch to tn(); new code: tn("key", n)
const plural = (n, one, few, many) => n%10===1&&n%100!==11 ? one : [2,3,4].includes(n%10)&&![12,13,14].includes(n%100) ? few : many;   // i18n-ignore: Russian forms given by the caller
const yesterdayKey = () => SRS.addDays(todayKey(), -1);
// «tomorrow» too: another device, not in the night's session, has already begun and counted the new day
const countedToday = s => s.last === todayKey() || s.last === SRS.addDays(todayKey(), 1);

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
  if (countedToday(s)) return;
  s.count = s.last === yesterdayKey() ? (s.count || 0) + 1 : 1;
  s.best = Math.max(s.best || 0, s.count); s.last = t;
}
// the number shown: a streak not continued yesterday or today is gone
const streakShown = () => { const s = streakState(); return countedToday(s) || s.last === yesterdayKey() ? s.count : 0; };

// ---------- day goal ----------
// size of a review / problems goal: random 12…min(20, n); never below 12 — with fewer phrases the rest is made up
// in a lesson (a day must not close with a single answer)
const goalSize = n => n <= GOAL_MIN ? GOAL_MIN : GOAL_MIN + Math.floor(Math.random() * (Math.min(GOAL_MAX, n) - GOAL_MIN + 1));
// exercise steps of a lesson — exactly what startGame builds: the same lessonPlan() (play.js; read-only phrases have
// none, the stage of a chapter lesson decides the kinds); no read / learn screens
const lessonExercises = p => lessonPlan(p).steps.filter(q => EXERCISE[q.type]).length;
// the lesson of a "lesson" goal: the last started one (its FULL size, not what is left), else the first open, not
// finished lesson in the home list order; null = all finished
function goalLesson(){
  const a = [...AT.attempts].filter(x => AT.packs[x.key]).sort((x, y) => String(y.savedAt).localeCompare(String(x.savedAt)))[0];
  if (a) return AT.packs[a.key];
  const L = firstOpenLesson();           // the home list order, a locked lesson of a chapter skipped (js/chapters.js)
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
  const hit = g.done >= g.target && !countedToday(streakState());
  if (hit) streakCount();
  goalStore();
  if (hit && CLOUD) saveChain = saveChain.then(() => saveProgress());   // the new day of the streak → server now
}
// guest: the whole progress in localStorage; cloud: a mirror of goal + streak (server gets them with the next save)
function goalStore(){
  if (!CLOUD){ progress.xp = xp; store.set(ckey("ltq_progress"), progress); return; }
  if (AUTH) store.set(ckey("ltq_goal_" + AUTH.nick), {dayGoal: progress.dayGoal, streak: progress.streak, words: progress.words});
}
// cloud start (auth.js init): take the mirror where it is newer than what the server has
function goalMergeLocal(){
  const m = AUTH && store.get(ckey("ltq_goal_" + AUTH.nick), null);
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
  if (goalHold){ el.classList.add("hidden"); $("#streakChip").classList.add("hidden"); $("#goalChip").classList.add("hidden"); return; }
  const s = streakState(), g = dayGoal(), n = streakShown(), t = todayKey();
  const lit = countedToday(s), full = g.done >= g.target;
  const pct = Math.min(100, Math.round(100 * g.done / g.target));
  const k = Math.min(g.items || g.target, g.target), rest = g.target - k;
  const plus = rest ? I18N.t("play.streak.uroke", {count: tn("play.streak.zadaniy", rest)}) : "";
  const what = g.kind === "review" ? I18N.t("play.streak.povtori", {count: tn("play.streak.fraz", k), plus})
    : g.kind === "problems" ? I18N.t("play.streak.progoni", {count: tn("play.streak.problemnyhFraz", k), plus})
    : `📘 ${tn("play.streak.zadaniy", g.target)}${g.lesson ? ` · «${esc(g.lesson)}»` : ""}`;
  // B7: 🔥 and 🎯 open DIFFERENT pop-overs (one card, two parts; statPop shows the part of its chip — css .stat-pop[data-kind])
  el.innerHTML = I18N.t("play.streak.celDnya", {lit: lit ? "lit" : n ? "dim" : "off", n: n ? I18N.t("play.streak.podryad", {n, count: tn("play.streak.dney", n)}) : I18N.t("play.streak.nachniSeriyuSegodnya"), best: s.best ? I18N.t("play.streak.rekord", {best: s.best}) : "", lit2: !lit && n ? I18N.t("play.streak.sdelayZanyatieSegodnyaChtoby") : "", weekHTML: weekHTML(n, lit), lit3: lit ? I18N.t("play.streak.segodnyaZaschitan") : I18N.t("play.streak.denZaschityvaetsyaKogda", {min: Math.min(g.done, g.target), target: g.target}), full: full ? I18N.t("play.streak.celDnyaVypolnena") : what, full2: full ? " full" : "", pct, min: Math.min(g.done, g.target), target: g.target, vocabHTML: vocabHTML()});                    // 🎓 Выучено / Слов из пройденных уроков / Прочитано (js/vocab.js)
  wireVocab();
  el.classList.remove("hidden");
  renderChips(n, lit, g, full, pct);
}

// the last 7 days, today on the right: 🔥 = a day of the streak (the streak's days run back from its last day)
function weekHTML(n, lit){
  const t = todayKey(), last = lit ? t : yesterdayKey(), WD = [I18N.t("play.streak.vs"), I18N.t("play.streak.pn"), I18N.t("play.streak.vt"), I18N.t("play.streak.sr"), I18N.t("play.streak.cht"), I18N.t("play.streak.pt"), I18N.t("play.streak.sb")];
  const days = new Set(Array.from({length: Math.min(n, 7)}, (_, j) => SRS.addDays(last, -j)));
  let h = "";
  for (let k = 6; k >= 0; k--){
    const d = SRS.addDays(t, -k), [y, m, dd] = d.split("-").map(Number), on = days.has(d);
    h += `<span class="wk${on ? " on" : ""}${d === t ? " today" : ""}"><i>${on ? "🔥" : d === t ? "○" : "·"}</i>${WD[new Date(y, m - 1, dd).getDay()]}</span>`;
  }
  return `<div class="streak-week" id="streakWeek">${h}</div>`;
}

// ---------- header chips «🔥 7» «◔ 3/15»: the card above lives in a pop-over, opened by a tap on a chip ----------
// (on a phone the card took the whole first screen, so a tap on a tab changed nothing visible)
function renderChips(n, lit, g, full, pct){
  const sc = $("#streakChip"), gc = $("#goalChip"), done = Math.min(g.done, g.target);
  sc.className = "sc fire " + (lit ? "lit" : n ? "dim" : "off");
  sc.innerHTML = `🔥<b>${n}</b>`;
  sc.title = n ? t("play.streak.seriyaPodryad", {count: tn("play.streak.dney2", n), lit: lit ? "" : t("play.streak.sdelayZanyatieSegodnya")}) : t("play.streak.seriyaNachniSegodnya");
  sc.setAttribute("aria-label", sc.title);
  gc.className = "sc goal" + (full ? " full" : "");
  gc.innerHTML = `<span class="ring" style="--p:${pct}" aria-hidden="true"></span><b>${done}/${g.target}</b>`;
  gc.title = t("play.streak.celDnya2", {done, target: g.target, full: full ? t("play.streak.vypolnena") : ""});
  gc.setAttribute("aria-label", gc.title);
}
function statPop(open, from){
  const p = $("#statPop"), scr = $("#statScrim");
  if (open === undefined) open = p.classList.contains("hidden");
  p.classList.toggle("hidden", !open); scr.classList.toggle("hidden", !open);
  if (open){ const goal = from === $("#goalChip");    // B7: each chip — its own pop-over
    p.dataset.kind = goal ? "goal" : "streak"; p.setAttribute("aria-label", goal ? t("play.streak.celDnya3") : t("play.streak.seriya")); }
  ["#streakChip", "#goalChip"].forEach(id => { const b = $(id), on = open && b === from;
    b.classList.toggle("on", on); b.setAttribute("aria-expanded", String(on)); });
  if (open){
    const h = document.querySelector("header").getBoundingClientRect();
    p.style.top = Math.max(8, h.bottom + 8) + "px";
    if (from){                                   // under the chip, inside the window; the little arrow points at the chip
      const r = from.getBoundingClientRect(), w = p.offsetWidth, cx = r.left + r.width / 2;
      const left = Math.max(12, Math.min(cx - 60, innerWidth - w - 12));
      p.style.left = left + "px";
      p.style.setProperty("--ax", Math.round(Math.max(14, Math.min(cx - left - 7, w - 28))) + "px");
    }
  }
  return open;
}
onUiLang(() => {
  // the card is drawn again only when it is on screen (the pop-over is open); home (js/home.js) draws it with the whole page,
  // elsewhere it is hidden and is drawn fresh (new numbers) when the player is back home
  if (statPopOpen()){ try { renderGoal(); } catch(e){} }
  const p = $("#statPop");      // applyStatic gave an open pop-over the general label back: the part's own again
  if (p.dataset.kind && !p.classList.contains("hidden")) p.setAttribute("aria-label", p.dataset.kind === "goal" ? t("play.streak.celDnya3") : t("play.streak.seriya"));
});   // Я4: the card / chips / titles are made by JS
const statPopOpen = () => !$("#statPop").classList.contains("hidden");
$("#streakChip").onclick = e => statPop(!(statPopOpen() && e.currentTarget.classList.contains("on")), e.currentTarget);
$("#goalChip").onclick = e => statPop(!(statPopOpen() && e.currentTarget.classList.contains("on")), e.currentTarget);
$("#statScrim").onclick = () => statPop(false);
// a button / the vocabulary panel inside the card opens its own window: the pop-over goes away first
$("#statPop").addEventListener("click", e => { if (e.target.closest("button, a, .vocab")) statPop(false); });
window.addEventListener("keydown", e => {
  if (e.key === "Escape" && statPopOpen()){ statPop(false); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
addEventListener("resize", () => { if (statPopOpen()) statPop(false); });
