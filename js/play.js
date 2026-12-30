// LT Quest — game flow: queue, steps, navigation, grading, XP

// ---------- game ----------
// ---------- lesson plan (stage 4.2): which phrases are drilled and with which exercises ----------
// ONE place for startGame (the queue) and lessonExercises (streak.js, size of the day goal).
// Reading is always 100%: every phrase gets its 🆕 card / is in the 📖 story. Exercises only for the phrases that
// need them; a phrase is READ-ONLY (no exercises, no stats, not in progress.sentences / SRS from this lesson) when:
//   - its SRS card is mastered (SRS.isMastered), or
//   - every meaningful word of it (plain length ≥ 3, not a function word dueStop()) is, in the same form (norm), in
//     OTHER mastered cards, or
//   - ≤ 2 words, all function / short words, and the phrase was already met (SRS deck or progress.sentences), or
//   - the author marked it s.practice === false / s.drill === false — unless it has a meaningful word the player meets in no
//     drilled phrase (this lesson, SRS deck, progress.sentences): else that word is in no review and not in the dictionary
//     (parašyta, 2026-12-28). Lessons passed before that: lostPhrases() below → SRS.seed gives those phrases a card.
// No filter for a 🎯 mistakes run. Safety: < PLAN_MIN_STEPS exercises → the longest read-only phrases come back,
// one active step each (🧩 build / ⌨️ type), until there are enough.
// Difficulty grows to the end of a chapter («· Урок k/n», chapterOf): stage by k/n —
//   0 (no chapter): as before — 🔗 match if matchable, 🧩 build for 2+ words, ⌨️ type / 🎧 listen (every 2nd of 2+ words);
//   1 (k/n ≤ 0.34): 🔗 match + 🧩 build; 1 word → ⌨️ type; no 🎧 / ✍️ (an easy start);
//   2 (≤ 0.67): 🧩 build + ⌨️/🎧 alternating; 🔗 match only for 6+ words;
//   3 (> 0.67): no 🔗; 1–4 words with ru → ⌨️/🎧 + ✍️ translate (easy first); longer → 🧩 build + ⌨️/🎧.
// B2: a NEW phrase (no SRS card, never met) on any stage gets an extra easy step first: 🔗 match, else 🧩 build without
// decoys (easyFirst below); the stage's own exercises all stay (+1 step per new phrase).
const PLAN_MIN_STEPS = 4;
function planStage(pack){
  const ch = chapterOf(pack);
  if (!ch) return 0;
  const r = ch.k / ch.n;
  return r <= 0.34 ? 1 : r <= 0.67 ? 2 : 3;
}
const meaningfulForms = tg => tokens(tg).filter(w => { const p = plain(w); return p.length >= 3 && !dueStop().has(p); }).map(norm);
/** Why a phrase is only read ("" = it is drilled). deck: SRS deck; seen: lt → true for phrases met before. */
const authorRead = s => s.practice === false || s.drill === false;
// the author's read-only phrases that are drilled all the same. forms: words of the drilled phrases (grows: the first phrase with a new word is enough);
// has: a phrase drilled before stays drilled on a replay (its words are in forms because of itself)
function newWordPhrases(sents, forms, has){
  return sents.filter(authorRead).filter(s => {
    const m = meaningfulForms(s.tg);
    if (!has(s.tg) && m.every(f => forms.has(f))) return false;
    m.forEach(f => forms.add(f)); return true;
  });
}
// words of every phrase the player has a card or a result for
const drilledForms = (deck, seen) => new Set([...new Set([...Object.keys(deck), ...Object.keys(seen)])].flatMap(meaningfulForms));
/** Phrases of finished lessons that were only read though they have a word met nowhere else → [{tg, nt, lesson}] (for SRS.seed).
 *  Only lessons whose phrases are in the browser: the site's own, a guest's, the loaded ones.
 *  pack: only this lesson, just finished (report.js) — its queue may be older than the rule (an attempt resumed after an update). */
function lostPhrases(pack){
  const seen = progress.sentences || {}, deck = SRS.deck, done = new Set((progress.sessions || []).filter(x => x && !x.mistakesOnly).map(x => x.lessonId).filter(Boolean));
  const packs = pack ? [pack] : [...new Map([...BUILTIN, ...lessons, ...Object.values(lessonCache)].filter(P => P && P.sentences && done.has(P.id) && P.sentences.some(authorRead)).map(P => [P.id, P])).values()];
  if (!packs.length) return [];
  const forms = drilledForms(deck, seen), has = tg => !!(deck[tg] || seen[tg]);
  packs.forEach(P => P.sentences.forEach(s => { if (!authorRead(s)) meaningfulForms(s.tg).forEach(f => forms.add(f)); }));
  return packs.flatMap(P => newWordPhrases(P.sentences, forms, has).filter(s => !has(s.tg)).map(s => ({tg: s.tg, nt: s.nt || "", lesson: P.id})));
}
function readOnlyWhy(s, deck, masteredForms, seen, wanted){
  if (authorRead(s) && !wanted.has(s.i)) return "author";
  const card = deck[s.tg];
  if (card && SRS.isMastered(card)) return "mastered";
  const m = meaningfulForms(s.tg);
  if (m.length && m.every(f => (masteredForms.get(f) || []).some(tg => tg !== s.tg))) return "words";
  if (!m.length && tokens(s.tg).length <= 2 && (card || seen[s.tg])) return "easy";
  return "";
}
/** pack → {drill: Set of sentence indexes, readOnly: [indexes], stage, steps: the queue without the warm-up}.
 *  opts.only: indexes of a 🎯 mistakes run (no filter); opts.deck: SRS deck (default SRS.deck). */
function lessonPlan(pack, opts = {}){
  const all = pack.sentences || [];
  const only = opts.only || null;
  const sents = all.map((s,i)=>({...s, i})).filter(s=>!only||only.includes(s.i));
  const deck = opts.deck || (typeof SRS !== "undefined" ? SRS.deck : {}) || {};
  const seen = (typeof progress !== "undefined" && progress && progress.sentences) || {};
  const stage = planStage(pack);
  // forms of mastered cards → the phrases they come from
  const masteredForms = new Map();
  if (!only) Object.values(deck).forEach(c => { if (c && c.tg && SRS.isMastered(c))
    meaningfulForms(c.tg).forEach(f => { const l = masteredForms.get(f) || []; l.push(c.tg); masteredForms.set(f, l); }); });
  const wanted = new Set();
  if (!only && sents.some(authorRead)){
    const forms = drilledForms(deck, seen);
    sents.forEach(s => { if (!authorRead(s)) meaningfulForms(s.tg).forEach(f => forms.add(f)); });
    newWordPhrases(sents, forms, tg => !!(deck[tg] || seen[tg])).forEach(s => wanted.add(s.i));
  }
  const drill = new Set(sents.filter(s => only || !readOnlyWhy(s, deck, masteredForms, seen, wanted)).map(s => s.i));
  // 🎧 replaces ⌨️ for every second sentence of 2+ words (sound on, listening not paused)
  let multi = 0;
  const listenNext = s => tokens(s.tg).length > 1 && multi++ % 2 === 1 && listenOn();
  // ⌨️ or 🎧 is decided when the phrase's exercises are final (after easyFirst below)
  const typeOrListen = s => ({type: "tol", s});
  const resolveTol = out => out.map(st => st.type === "tol" ? {type: listenNext(st.s) ? "listen" : "type", s: st.s} : st);
  const exOf = s => {
    const n = tokens(s.tg).length, out = [];
    if (stage === 0){
      if (matchable(s, all)) out.push({type:"match", s});   // 🔗 pairs: only with ≥ 3 translated words
      if (n > 1) out.push({type:"build", s});
      out.push(typeOrListen(s));
    } else if (stage === 1){
      if (matchable(s, all)) out.push({type:"match", s});
      out.push({type: n > 1 ? "build" : "type", s});
    } else if (stage === 2){
      if (n >= 6 && matchable(s, all)) out.push({type:"match", s});
      if (n > 1) out.push({type:"build", s});
      out.push(typeOrListen(s));
    } else {
      // ✍️ translate is the hardest (no Lithuanian on screen): the easier ⌨️/🎧 first, then it.
      if (n <= 4 && s.nt){
        out.push(typeOrListen(s));
        out.push({type:"translate", s});
      } else {
        out.push(n > 1 ? {type:"build", s} : {type:"type", s});
        if (n > 1) out.push(typeOrListen(s));
      }
    }
    return out;
  };
  // B2 «всегда лёгкое первым»: a NEW phrase (no SRS card, never met — not a replay / 🎯 mistakes run) gets one easy
  // exercise ADDED before its usual exercises of the stage, on every stage, the last one too: 🔗 match if matchable,
  // else 🧩 build with no decoy tiles and lower-case tiles (step.easy; one word: pick it among 2 decoys). Nothing of the
  // stage is dropped (+1 step per new phrase); a phrase whose usual first step already is 🔗 gets nothing more.
  // The easy 🧩 counts in SRS like 🔗 (passive, srs.js lessonResults).
  const isNew = s => !only && !deck[s.tg] && !seen[s.tg];
  const easyFirst = (out, s) => {
    if (!isNew(s) || !out.length || out[0].type === "match") return out;
    return [matchable(s, all) ? {type:"match", s} : {type:"build", s, easy:true}, ...out];
  };
  const exFor = {};
  sents.forEach(s => { if (drill.has(s.i)) exFor[s.i] = resolveTol(easyFirst(exOf(s), s)); });
  // safety: too few exercises → the longest read-only phrases come back with one active step each
  const count = () => Object.values(exFor).reduce((a, e) => a + e.length, 0);
  const back = sents.filter(s => !drill.has(s.i)).sort((a, b) => b.tg.length - a.tg.length);
  while (count() < PLAN_MIN_STEPS && back.length){
    const s = back.shift();
    drill.add(s.i);
    exFor[s.i] = easyFirst([{type: tokens(s.tg).length > 1 ? "build" : "type", s}], s);
  }
  const steps = [];
  // A new phrase is drilled easy → hard: 🔗 match, then 🧩 build, then ⌨️/🎧, then ✍️ translate — exFor[] is built in
  // that order. The chunk's exercises must keep that within-phrase order (a flat shuffle could put a harder exercise
  // before an easier one of the same phrase), so only the phrase groups are interleaved and each group is popped from
  // the front, easy first. The greedy pass picks the largest remaining group, ties broken randomly, and never repeats
  // the previous s.i (badPrev = the phrase of the chunk's last learn card), so no two neighbours drill the same phrase;
  // when every remaining exercise belongs to the last phrase, they stay together here and spreadSteps() splits them.
  const interleave = (list, badPrev) => {
    const groups = new Map();
    list.forEach(st => { const k = st.s.i, g = groups.get(k) || []; g.push(st); groups.set(k, g); });
    const q = [...groups.entries()].map(([k, arr]) => ({ k, arr, left: arr.length }));
    const out = []; let last = badPrev == null ? null : badPrev;
    while (q.some(g => g.left > 0)){
      let cands = q.filter(g => g.left > 0 && g.k !== last);
      if (!cands.length) cands = q.filter(g => g.left > 0);
      const top = cands.filter(g => g.left === Math.max(...cands.map(x => x.left)));
      const pick = top[Math.random() * top.length | 0];
      out.push(pick.arr[pick.arr.length - pick.left]); pick.left--; last = pick.k;
    }
    return out;
  };
  const exOfChunk = (chunk, badPrev) => interleave(chunk.flatMap(s => exFor[s.i] || []), badPrev);
  if (pack.story && !only){
    // story: read the whole thing first, then practise the drilled sentences
    const pages = memePages(all);            // 😂 memes: a page per picture (js/meme.js)
    if (pages) pages.forEach((_, page) => steps.push({type:"read", page})); else steps.push({type:"read"});
    steps.push(...exOfChunk(sents));
  } else
  // learn cards in chunks of 4 (every phrase), each chunk followed by the exercises of its drilled phrases;
  // a one-phrase tail (5, 9, 13 phrases) joins the chunk before it — alone it would be 🆕A → 🔗A → 🧩A → ⌨️A
  for (let c=0; c<sents.length; c+=4){
    const chunk = sents.slice(c, sents.length - c === 5 ? c + 5 : c + 4);
    if (chunk.length === 5) c++;
    // Read-only phrases (no exercises) go LAST among the chunk's learn cards, so the first exercise after them is
    // another phrase's.
    const order = [...chunk.filter(s => drill.has(s.i)), ...chunk.filter(s => !drill.has(s.i))];
    order.forEach(s=>steps.push({type:"learn", s}));
    steps.push(...exOfChunk(chunk, order[order.length - 1].i));
  }
  spreadSteps(steps);   // B1: what the chunks could not separate (a poor chunk, one drilled phrase) is moved apart
  return {drill, readOnly: sents.filter(s => !drill.has(s.i)).map(s => s.i), stage, steps};
}

// B1: two steps in a row are never about the same phrase (🆕 card → its exercise, exercise → exercise) while the list
// has another phrase to put between them — the same phrase twice is a free hint and checks less.
const stepKey = st => st && st.s ? st.s.tg : null;
const sameNext = (a, b) => !!a && !!b && stepKey(a) != null && stepKey(a) === stepKey(b);
/** In place: every pair of neighbours about one phrase is split by moving another step between them. Only moves that
 *  keep the rules: an exercise stays after its phrase's 🆕 card and keeps its place among the phrase's own exercises
 *  (easy → hard: it never jumps over a step of its phrase); a 🆕 card moves only if its phrase has no exercises here
 *  (read-only) and never over another 🆕 card (reading order); a warm-up step stays in the warm-up. A move never makes
 *  a new pair, so the number of pairs only falls. A pair stays only when no other phrase can go there. */
function spreadSteps(steps){
  const drilled = new Set(steps.filter(st => EXERCISE[st.type]).map(stepKey));
  const movable = st => !!st.s && (EXERCISE[st.type] || (st.type === "learn" && !drilled.has(stepKey(st))));
  const pairs = () => steps.filter((st, i) => i > 0 && sameNext(steps[i - 1], st)).length;
  const stuck = new Set();                                    // pairs nothing fits into (by their second step)
  for (let guard = steps.length * 4; guard > 0; guard--){
    const i = steps.findIndex((st, j) => j > 0 && sameNext(steps[j - 1], st) && !stuck.has(st));
    if (i < 0) return steps;
    // the pair (i-1, i) needs a step m of another phrase put at i; try the nearest first
    const order = steps.map((_, m) => m).filter(m => m !== i - 1 && m !== i).sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
    let done = false;
    for (const m of order){
      const st = steps[m], k = stepKey(st);
      if (!movable(st) || k === stepKey(steps[i]) || !!st.warm !== !!steps[i].warm) continue;
      const over = m < i ? steps.slice(m + 1, i) : steps.slice(i, m);   // the steps it jumps over
      if (over.some(q => stepKey(q) === k)) continue;
      if (st.type === "learn" && (m > i || over.some(q => q.type === "learn"))) continue;
      if (sameNext(steps[m - 1], steps[m + 1])) continue;      // taking it out must not make a new pair
      const before = pairs(), at = m < i ? i - 1 : i;
      steps.splice(m, 1); steps.splice(at, 0, st);
      if (pairs() < before){ done = true; break; }
      steps.splice(at, 1); steps.splice(m, 0, st);             // no gain (should not happen) → undo
    }
    if (!done) stuck.add(steps[i]);
  }
  return steps;
}

// warm: warm-up phrases from pickWarmup() (review.js) — put before the lesson as steps with warm:true
function startGame(pack, onlyIdx, warm){
  const sents = pack.sentences.map((s,i)=>({...s, i})).filter(s=>!onlyIdx||onlyIdx.includes(s.i));
  const plan = lessonPlan(pack, {only: onlyIdx});
  const queue = plan.steps;
  const own = new Set(pack.sentences.map(s=>s.tg));
  const W = onlyIdx ? [] : (warm || []).filter(s=>!own.has(s.tg));
  queue.unshift(...W.map(s=>({type: s.ex || (tokens(s.tg).length>1 ? "build" : "type"), s, warm:true})));
  G = { aid:"a"+Date.now().toString(36)+Math.random().toString(36).slice(2,5), pack, queue, pos:0, total:queue.length, stats:{}, combo:0, correct:0, answered:0, startedAt:Date.now(), elapsedMs:0, segStart:Date.now(), xpStart:xp, xpPending:0, onlyMistakes:!!onlyIdx,
        warm:W, warmStats:{}, warmResults:{} };
  sents.forEach(s=>{ if (plan.drill.has(s.i)) G.stats[s.i]={s, ok:0, bad:0, errors:[]}; });   // read-only phrases: no stats
  W.forEach(s=>G.warmStats[s.i]={s, ok:0, bad:0, errors:[]});   // warm-up: its own stats, never in the lesson's
  if (W.length) warmShown();                                     // no other warm-up today (review.js)
  show("play"); next();
}

const EXERCISE = {match:1, build:1, type:1, listen:1, translate:1};
// XP for a lesson is given only for its FIRST full completion: answers collect it in G.xpPending, finish() adds it
// if the lesson was never finished before. A dropped attempt gives nothing; a replay / mistakes run / 2nd attempt — 0.
const lessonFinished = p => { const ps = progress.packs || {}; return !!((p.id && ps[p.id]) || ps[p.pack]); };
const noXP = () => !!G && !G.review && lessonFinished(G.pack);
const STEP_ICON = {read:"📖", learn:"🆕", match:"🔗", build:"🧩", type:"⌨️", listen:"🎧", translate:"✍️"};
const STEP_NAME = {get read(){ return t("play.play.chtenieIstorii"); }, get learn(){ return t("play.play.novayaFraza"); }, get match(){ return t("play.play.pary"); },
  get build(){ return t("play.play.soberi"); }, get type(){ return t("play.play.vpishiSlovo"); }, get listen(){ return t("play.play.naSluh"); }, get translate(){ return t("play.play.perevod"); }};
function next(){
  if (G.pos >= G.queue.length) return tryFinish();
  G.answers = G.answers || {}; G.seen = G.seen || {};
  const step = G.queue[G.pos];
  // 📖 «Прочитано» (js/vocab.js): a learn card counts at its first view; a story only opened is "look" — not read yet (storyRead)
  if (!G.seen[G.pos]){
    if (step.type === "read") G.seen[G.pos] = "look";
    else { wordsSeen(step); G.seen[G.pos] = true; }
  }
  saveSession();
  renderPlaybar();
  window.scrollTo(0,0); $(".stage-card").scrollTop = 0;   // the card itself scrolls on the reading step with a video
  if (step.type === "listen" && !listenOn() && !G.answers[G.pos]) listenFallback(step);   // 🔇 / paused → build / type
  vidStep(step);                             // 🎬 the video of this step (js/video.js)
  memeStep(step);                            // 😂 the picture of this step (js/meme.js)
  fitStage();
  const view = stepDone();
  if (view) drawAnswered(step, G.pos); else drawStep(step, G.pos);
  if (step.type !== "read") ttsAheadQueue(G.queue, G.pos);   // 🔮 the sounds of the steps ahead (js/sound.js); a story: wireStory
  const prev = G.answers[G.pos];
  if (prev && !view && EXERCISE[step.type]) $("#stage").insertAdjacentHTML("afterbegin", t("play.play.tyUzheOtvechalZdes", {res: resName(prev.res)}));
  settleStage();
}
const resName = r => r === "ok" ? t("play.play.verno") : r === "meh" ? t("play.play.pochti") : t("play.play.oshibka");
// ---------- an answered exercise opened again: first HOW it was answered, «🔁 Пройти заново» draws the exercise ----------
// G.redo = the queue index being passed again (cleared by any move and by the new answer; not saved: a reload shows the
// result). The old answer stays until the new one is given.
const stepDone = () => !!(G && G.answers && G.answers[G.pos] && G.queue[G.pos] && EXERCISE[G.queue[G.pos].type] && G.redo !== G.pos);
/** The player's answer of a step: "" = «Не знаю», null = unknown (a right answer of an attempt saved before `got`).
 *  Answers with a mistake saved before `got` have it inside err: `вид: «ответ»` + a suffix. */
function answerGot(a){
  if (a.got != null) return a.got;
  // i18n-ignore: the stored text of grade()
  const m = /^.*?: (?:ответил )?«([^]*)»(?: с подсказкой| — забыл диакритику)?$/.exec(String(a.err || "").replace(/^впиши «.*?»: /, "впиши: "));
  return !m ? null : m[1] === "(не знаю)" ? "" : m[1];
}
function answeredHTML(step, a){
  const s = step.s, got = answerGot(a), words = tokens(s.tg);
  const dunno = `<span class="muted">${t("play.play.neZnayu")}</span>`;
  if (step.type === "match"){                 // the wrong pairs the player tried, then the right ones
    const row = (cls, l, r) => `<div class="av-pair ${cls}"><span>${cls === "bad" ? "✗" : "✓"}</span><b>${esc(l)}</b><span>→ ${esc(r)}</span></div>`;
    return (a.err && got ? got.split("; ") : []).map(p => { const k = p.indexOf(" → "); return row("bad", p.slice(0, k), p.slice(k + 3)); }).join("")
      + matchWords(s).map(p => row("ok", p.w, p.tr)).join("");
  }
  const cls = a.res;
  if (a.marks && a.marks.length && (step.type === "type" || step.type === "listen")){   // the phrase with the answer in its gaps
    const vals = got == null ? a.marks.map(i => words[i]) : a.marks.length === 1 ? [got] : got.split(" … ");
    return `<div class="tg tw">${twPhrase(s.tg, (k, part) => {
      const n = a.marks.indexOf(k);
      if (n < 0) return null;
      const v = (vals[n] || "").trim(), w = words[k];
      const c = norm(v) === norm(w) ? (a.hint ? "meh" : "ok") : v && plain(v) === plain(w) ? "meh" : "bad";
      return `<span class="av-gap ${c}">${v ? esc(v) : "—"}</span>${esc((part.match(/[.,!?;:…"»“)]+$/) || [""])[0])}`;
    })}</div>${got === "" ? dunno : ""}`;
  }
  const text = got == null ? (a.res === "ok" ? s.tg : "") : got;
  if (!text) return got === "" ? dunno : "";
  return step.type === "build" ? `<div class="av-tiles">${text.split(" ").map(w => `<span class="av-tile ${cls}">${esc(w)}</span>`).join("")}</div>`
                               : `<div><span class="av-gap ${cls}">${esc(text)}</span></div>`;
}
function drawAnswered(step, i){
  const s = step.s, a = G.answers[i], mine = answeredHTML(step, a), fit = (G.sceneFit || {})[stepFitId(step, i)];
  $("#stage").innerHTML = `<div class="task">${STEP_ICON[step.type]} ${STEP_NAME[step.type]}</div>${fit === "none" ? "" : sceneHTML(s)}
    <div class="nt" style="color:var(--text)">${esc(s.nt)}</div><div class="stage-grow"></div>
    ${mine ? `<div class="av-label">${t("play.play.tvoyOtvet")}</div><div class="av" id="avMine">${mine}</div>` : ""}<div id="fb"></div>`;
  if (fit === "low") $("#stage > .scene").classList.add("low");
  wireScene();
  warmChip(step, i);
  showFeedback(s, a, resName(a.res) + (a.hint ? " · " + t("play.play.sPodskazkoy") : ""));
  $("#fb").insertAdjacentHTML("beforeend", `<div class="row" style="margin-top:10px"><button class="btn ghost small" id="redoBtn">${t("play.play.proytiZanovo")}</button></div>`);
  $("#redoBtn").onclick = () => { stopSound(); G.redo = G.pos; next(); };
}
// step number i of the queue into #stage, with everything over it: 🎧-off bar, warm-up chip, «без XP» note
// (fitStage draws every step the same way into its hidden copy, so the measured card = the real one)
function drawStep(step, i){
  if (G.review) reviewBeforeStep(step);     // review mode: distractor tiles for this phrase
  renderStep(step, () => ({read:renderRead, learn:renderLearn, match:renderMatch, build:renderBuild, type:renderType, listen:renderListen, translate:renderTranslate})[step.type](step.s, step));
  pinStageBottom(step.type);
  const fit = SCENE_FIT[step.type] && (G.sceneFit || {})[stepFitId(step, i)], scene = fit && $("#stage > .scene");
  if (scene) fit === "none" ? scene.remove() : scene.classList.add("low");
  if (EXERCISE[step.type] && listenOffHTML()){ $("#stage").insertAdjacentHTML("afterbegin", listenOffHTML()); wireListenOff($("#stage")); }
  warmChip(step, i);                         // warm-up: "🔁 Разминка · фраза k из n" / "📘 Урок"
  if (i === warmCount() && noXP()) $("#stage").insertAdjacentHTML("afterbegin", t("play.play.povtornoeProhozhdenieBezXp"));
}
// The card keeps the height of the tallest card of this lesson / round, so the navbar right under it stays in one
// place from step to step. Every step except the story read-through (a whole text: the card scrolls, the navbar sticks
// to the bottom of the screen) is drawn once into a hidden copy of the card and measured in its tallest states:
// before the check with 💡 hints and the layout tip open, and after it (controls gone, the longest feedback with the
// marked word and the rule). Measured again when the width, the steps (a 🔇 fallback, a retry) or the 🎧-off bar change.
// Random tiles / decoys may still come out a line taller for real: settleStage() then grows the card, never shrinks it.
// 🔗 / 🎧 / ✍️ have the emoji scene only as far as the screen lets them: a step that would not fit over the arrows with
// it (a phone, many pairs) gets a low scene, or none at all. Decided in fitStage by the step
// as it opens; hints and a long feedback may scroll, as in the other exercises.
const SCENE_FIT = {match:1, listen:1, translate:1}, SCENE_LOW = 76;   // px, css .scene.low
const stepFitId = (st, i) => [st.type, st.s && st.s.tg, st.easy ? "e" : "", st.warm ? "w" : "", i === 0 || i === warmCount() ? i : ""].join("|");
const fitLongMsg = () => t("play.play.pochtiProverBukvyHvostikami");
function fitStage(){
  const card = $(".stage-card"), w = card.clientWidth;
  const key = [w, G.queue.map(q => q.type).join(), !!listenOffHTML(), warmCount(), noXP(), document.body.classList.contains("vid-on"), document.body.classList.contains("meme-on")].join("|");
  if (!w || G.fitKey === key) return applyStageHeight();
  // the real stage leaves the page while the copy is drawn: the renderers look their elements up by id
  const real = $("#stage"), mark = document.createComment("stage"), box = card.cloneNode(false);
  box.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;width:" + card.offsetWidth + "px;min-height:0";
  real.replaceWith(mark); box.innerHTML = '<div id="stage"></div>'; document.body.appendChild(box);
  // no sound, no focus jumps; shuffle → longest first, so the random extra tiles are the widest ones
  const keep = {say, saySent, applySoundUI, shuffle, sents: G.pack.sentences};
  say = saySent = () => {}; applySoundUI = () => {}; shuffle = a => [...a].sort((x, y) => String(y).length - String(x).length);
  const done = new Set(), room = stageRoom();
  let h = 0, own = 0;                          // own: the tallest state of the step being measured
  const grow = () => { own = Math.max(own, box.offsetHeight); };
  G.sceneFit = {};                             // measured with the full scene
  try {
    G.queue.forEach((st, i) => {
      if (st.type === "read") return;
      if (st.type === "listen" && !listenOn() && !(G.answers || {})[i]){ st = {...st}; listenFallback(st); }   // as next() will draw it
      const id = stepFitId(st, i);
      if (done.has(id)) return;
      done.add(id);
      own = 0;
      drawStep(st, i);
      const sceneH = SCENE_FIT[st.type] && box.querySelector(".scene") ? box.querySelector(".scene").offsetHeight : 0;   // 0: hidden by a video
      const q = s => box.querySelector(s), show = e => e && e.classList.remove("hidden");
      if (sceneH && box.offsetHeight > room){
        const scene = q(".scene");
        if (box.offsetHeight - Math.max(0, sceneH - SCENE_LOW) <= room){ G.sceneFit[id] = "low"; scene.classList.add("low"); }
        else { G.sceneFit[id] = "none"; scene.remove(); }
      }
      grow();
      // before the check: everything a step can open
      show(q("#layoutTip"));
      const blank = q("#blank"), letters = q("#letters");
      if (blank && letters){ letters.innerHTML = [...blank.textContent].map(() => `<button class="tile">ž</button>`).join(""); show(letters); }
      const trHint = q("#trHint");
      if (trHint){ trHint.textContent = translateSkeleton(st.s.tg, 1); show(trHint); }
      const ans = q("#ans");                   // build: the whole phrase laid out in the answer area (may take 2 lines)
      if (ans) ans.innerHTML = tokens(st.s.tg).map(w => `<button class="tile">${esc(w)}</button>`).join("");
      grow();
      const fb = q("#fb");
      if (!fb){ h = Math.max(h, own); return; }
      // after the check: controls gone, the longest feedback (marked word + rule)
      ["#checkBtn","#skipBtn","#ltkeys","#hintBtn","#letters","#typeHint","#noListenBtn"].forEach(s => { const e = q(s); if (e) e.remove(); });
      const note = q("#mLeftNote"); if (note) note.textContent = t("play.play.vseParyNaydenyZacherknutye");
      const marks = blank ? [tokens(st.s.tg).findIndex(t => t.length === blank.textContent.length)] : null;
      fb.innerHTML = t("play.play.escheRazMedlennoDalshe", {FIT_LONG_MSG: fitLongMsg(), markedTg: markedTg(st.s.tg, marks), nt: esc(st.s.nt), note: st.s.note ? `<div class="sol">💡 ${esc(st.s.note)}</div>` : ""});
      grow();
      h = Math.max(h, own);
    });
  } finally {
    say = keep.say; saySent = keep.saySent; applySoundUI = keep.applySoundUI; shuffle = keep.shuffle; G.pack.sentences = keep.sents;
    box.remove(); mark.replaceWith(real);
  }
  // the same width: never lower than before (a retry step / the 🔇 bar re-measure; settleStage may have grown it)
  G.fitH = G.fitW === w ? Math.max(h, G.fitH || 0) : h;
  G.fitKey = key; G.fitW = w;
  applyStageHeight();
}
// min-height = the tallest card, but not past the screen: on a phone a tall card would push its buttons below the fold
// and leave the screen empty over the arrows. Then the card fills the screen down to the navbar (buttons pinned right
// over it); a step whose content is taller still grows and scrolls.
function stageRoom(){                          // px for the card between its top and the navbar
  const card = $(".stage-card"), nav = $(".navbar");
  return innerHeight - (card.getBoundingClientRect().top + scrollY) - (parseFloat(getComputedStyle(card).marginBottom) || 0)
             - nav.offsetHeight - (parseFloat(getComputedStyle(nav).bottom) || 0);
}
function applyStageHeight(){
  const card = $(".stage-card");
  memeFit();                                  // 😂 the picture takes the room the card leaves (js/meme.js)
  if (!G.fitH) return card.style.minHeight = "";
  card.style.minHeight = Math.min(G.fitH, Math.max(stageRoom(), 0)) + "px";
}
// the real card turned out taller than measured (random tiles, a longer decoy) → this height for the rest of the round
function settleStage(){
  const card = $(".stage-card"), st = G.queue[G.pos];
  if (!card || !st || st.type === "read") return applyStageHeight();
  card.style.minHeight = "";
  if (card.offsetHeight > (G.fitH || 0)) G.fitH = card.offsetHeight;
  applyStageHeight();
}
// the free space of a shorter card goes ABOVE its buttons/answer area, so they always sit right over the
// navbar: «Понятно →» / «Проверить» / «Дальше →» and the ‹ › arrows stay a short hop apart
const STAGE_BOTTOM = {learn:"#stage > .row:last-child", match:"#stage > .match", build:"#ans", type:"#typeIn",
                      listen:"#stage > .ex-lt, #lIn", translate:"#trHint"};
function pinStageBottom(type){
  let el = STAGE_BOTTOM[type] && $(STAGE_BOTTOM[type]);
  if (type === "type" && el) el = el.parentElement;
  if (el) el.insertAdjacentHTML("beforebegin", '<div class="stage-grow"></div>');
}
addEventListener("resize", () => {
  // a phone keyboard opening also resizes the window: keep the card as it is then, no jump while typing
  if (G && !$("#play").classList.contains("hidden") && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) fitStage();
});
function advance(){ goTo(G.pos + 1); }
function goTo(i){
  // the phrase that is playing is NOT cut off: it plays to the end, or until the next card starts its own sound
  // (say() stops the previous audio itself). A story read-through stops after the current phrase.
  stopStory(); closeSteps();
  G.pendingAdvance = false; G.redo = null;
  if (i === G.pos + 1) storyRead(G.pos);     // «Понял историю» / › : the story is read (a jump over the steps says nothing)
  G.pos = Math.max(0, Math.min(i, G.queue.length));
  next();
}
function stepStatus(i){
  const a = G.answers && G.answers[i];
  if (a) return a.res;                       // ok | meh | bad
  return G.seen && G.seen[i] && !EXERCISE[G.queue[i].type] ? "seen" : "";
}
function renderPlaybar(){
  const n = G.queue.length;
  const cur = G.queue[G.pos] || {};
  $("#pbTitle").innerHTML = (cur.warm || G.review ? "" : ytIcon(G.pack)) + esc(cur.warm ? t("play.play.razminka", {pos: G.pos+1, warmCount: warmCount()}) : titleText(G.pack.pack) + (noXP() ? t("play.play.bezXp") : ""));
  $("#stepsBtn").textContent = `${Math.min(G.pos+1, n)}/${n} ▾`;
  $("#prevStepBtn").disabled = G.pos <= 0;
  $("#segs").innerHTML = G.queue.map((s,i)=>`<div class="seg ${stepStatus(i)}${i===G.pos?" cur":""}${s.warm?" warm":""}${s.warm&&!(G.queue[i+1]||{}).warm?" warm-end":""}" data-i="${i}" title="${i+1}. ${s.warm?t("play.play.razminka2"):""}${STEP_NAME[s.type]}"></div>`).join("");
}
// Я4: the language switched — the bar of the open lesson is drawn again (the exercise itself changes from the next step)
onUiLang(() => { if (document.body.dataset.screen === "play" && G && G.queue){ renderPlaybar(); if (!$("#stepsSheet").classList.contains("hidden")) openSteps(); } });
$("#segs").onclick = e => {
  const r = $("#segs").getBoundingClientRect();
  goTo(Math.floor((e.clientX - r.left) / r.width * G.queue.length));
};
$("#prevStepBtn").onclick = () => goTo(G.pos - 1);
$("#nextStepBtn").onclick = () => goTo(G.pos + 1);
$("#exitBtn").onclick = exitGame;
function exitGame(){
  if (G.review) return exitReview();          // review mode: no attempt to keep
  // warm-up SRS answers + day goal / streak → saved now (sessions don't change, «Прогресс» is not rebuilt)
  if (G.warmUnsaved || Object.keys(G.answers || {}).length){ G.warmUnsaved = false; reviewSave(); }
  stopStory(); stopSound(); closeSteps(); saveSession();
  const unsaved = !AT.attempts.some(a=>a.aid === G.aid);
  renderHome(); focusBack();                   // ✕ / Enter on ✕ was focused and is gone → the active tab (js/core.js)
  if (unsaved) toast(t("play.play.tyOtvetilNiOdno"));   // on home: bottom, full time
}
function openSteps(){
  $("#stepsList").innerHTML = G.queue.map((s,i)=>{
    const st = stepStatus(i);
    const mark = {ok:"✅", meh:"🟡", bad:"❌", seen:"👁"}[st] || "";
    // exercises show the Russian side only — the Lithuanian text would give the answer away
    const label = s.type==="read" ? (s.page != null ? t("play.meme.step", {k: s.page + 1}) : STEP_NAME.read) : s.type==="learn" ? `${STEP_NAME.learn}: ${s.s.tg}` : `${STEP_NAME[s.type]}: ${s.s.nt}`;
    return `<button class="step-item${i===G.pos?" cur":""}" data-i="${i}"><span class="si-n">${i+1}</span><span>${STEP_ICON[s.type]}</span><span class="si-t">${s.warm?"🔁 ":""}${esc(label)}${s.retry?" 🔁":""}</span><span>${mark}</span></button>`;
  }).join("");
  $("#stepsList").querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>goTo(+b.dataset.i));
  $("#stepsSheet").classList.remove("hidden");
  const cur = $("#stepsList .cur"); if (cur) cur.scrollIntoView({block:"center"});
}
function closeSteps(){ $("#stepsSheet").classList.add("hidden"); }
$("#stepsBtn").onclick = openSteps;
$("#attemptsClose").onclick = closeAttempts;
$("#attemptsSheet").onclick = e => { if (e.target.id === "attemptsSheet") closeAttempts(); };
$("#sheetClose").onclick = closeSteps;
$("#stepsSheet").onclick = e => { if (e.target.id === "stepsSheet") closeSteps(); };
$("#restartBtn").onclick = () => goTo(0);
$("#finishNowBtn").onclick = () => { closeSteps(); tryFinish(); };
function tryFinish(){
  if (G.review) return finishReview();        // review mode: its own end screen, never finish()
  const skipped = G.queue.map((s,i)=>i).filter(i=>EXERCISE[G.queue[i].type] && !G.answers[i]);
  if (skipped.length && !confirm(t("play.play.propuschenoZadaniyZakonchit", {length: skipped.length}))){
    G.pos = skipped[0]; return next();
  }
  stopStory(); closeSteps();
  G.pos = G.queue.length;
  finish();
}
document.addEventListener("keydown", e => {
  if ($("#play").classList.contains("hidden")) return;
  if (e.key === "Enter" && e.repeat){ e.preventDefault(); return; }   // held Enter must not skip steps
  // Esc: an open sheet closes first (the steps list here; any other sheet — by its own Esc handler), else out of the
  // lesson as ✕ (the attempt is kept) — also from a text field: Esc types nothing, only ←/→ belong to the field
  if (e.key === "Escape"){
    if (e.repeat) return;
    if (!$("#stepsSheet").classList.contains("hidden")) return closeSteps();
    if (document.querySelector(".sheet:not(.hidden)")) return;
    e.preventDefault(); exitGame(); return;
  }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === "ArrowLeft" && G.pos > 0) goTo(G.pos - 1);
  else if (e.key === "ArrowRight") goTo(G.pos + 1);
});

// the Lithuanian phrase as HTML with the words number `marks` (indexes in tokens()) marked — the word(s) the exercise
// asked for; `bad` — the words answered wrong now (red wavy, priority over `marks`);
// punctuation stays outside the mark. Every word can be tapped (exercises.js twWord): its sound + the word card
function markedTg(tg, marks, bad){
  let first = true;
  return `<span class="tw">${twPhrase(tg, (k, part) => {
    const isBad = bad && bad.includes(k), isMark = !isBad && marks && marks.includes(k), f = first;
    first = false;
    return twWord(part, f, isBad ? "sol-bad" : isMark ? "sol-mark" : "",
      isBad ? t("play.play.etomSloveOshibka") : isMark ? t("play.play.etoSlovoSprashivalos") : "");
  })}</span>`;
}
// a tap on a marked word in the solution line → a bubble with the reason (why this word is marked)
function solWhy(el){
  const old = $("#solWhy"); if (old) old.remove();
  const tip = document.createElement("div");
  tip.id = "solWhy"; tip.className = "sol-tip"; tip.textContent = el.dataset.why;
  const card = $("#stage").closest(".stage-card") || $("#stage");
  $("#stage").appendChild(tip);
  const cr = card.getBoundingClientRect(), wr = el.getBoundingClientRect(), tw = tip.offsetWidth;
  const center = wr.left - cr.left + wr.width / 2;
  const left = Math.max(8, Math.min(center - tw / 2, cr.width - tw - 8));
  tip.style.top = (wr.bottom - cr.top + 8) + "px";
  tip.style.left = left + "px";
  tip.style.setProperty("--ax", Math.max(14, Math.min(center - left - 6, tw - 26)) + "px");
  const close = () => tip.remove();
  tip.addEventListener("click", close);
  setTimeout(() => document.addEventListener("click", close, { once: true }), 0);
  // M8: a mouse click on the word took the focus off «Дальше» (to body) → Enter would no longer go on; give it back
  // (a button, not a field: no phone keyboard; preventScroll: the page doesn't jump)
  const cont = $("#contBtn"); if (cont) cont.focus({preventScroll: true});
}
// B1: the retry of a wrong step goes as late as it can, but with another phrase right before it and right after it
// (not glued to the step just answered, not to another retry of the same phrase). The wrong step is the last one of
// the round → there is nothing to put between: one more exercise of another phrase of this round (one with mistakes
// first, else the one practised longest ago) goes before the retry, marked retry too (review: no XP, no SRS).
// The phrase is the only one of the round → the retry simply goes last. Answers / seen are keyed by the queue index:
// the ones after the new step move up by one.
function queueRetry(step){
  const Q = G.queue, k = stepKey(step), from = G.pos + 1;
  const insert = (at, st) => {
    Q.splice(at, 0, st);
    const shift = o => { const r = {}; Object.keys(o || {}).forEach(i => { r[+i >= at ? +i + 1 : i] = o[i]; }); return r; };
    G.answers = shift(G.answers); G.seen = shift(G.seen);
    G.total = Q.length;
  };
  for (let at = Q.length; at > from; at--)
    if (stepKey(Q[at - 1]) !== k && (at === Q.length || stepKey(Q[at]) !== k)) return insert(at, step);
  // no place: a bridge of another phrase (lesson steps only, never a warm-up phrase)
  const others = Q.map((q, i) => ({q, i})).filter(({q}) => EXERCISE[q.type] && !q.warm && q.s && stepKey(q) !== k);
  if (!others.length) return insert(Q.length, step);
  const lastAt = {};
  others.forEach(({q, i}) => { lastAt[stepKey(q)] = {q, i}; });
  const bad = q => { const st = G.stats[q.s.i]; return st ? st.bad + st.errors.length : 0; };
  const pick = Object.values(lastAt).sort((a, b) => bad(b.q) - bad(a.q) || a.i - b.i)[0].q;
  insert(Q.length, {type: pick.type, s: pick.s, retry: true});
  insert(Q.length, step);
}
// ws: {word: "ok" | "meh" | "bad"} — the words this exercise really asked (js/vocab.js wordsAnswered → ⚠️ in «📖 Словарь»)
function grade(s, res, kind, got, hints=0, marks=null, ws=null, bad=null){
  const W = !!G.queue[G.pos].warm;            // warm-up step: own stats, not in the lesson's accuracy / report
  const st = W ? G.warmStats[s.i] : G.stats[s.i];
  G.answers = G.answers || {};
  const prev = G.answers[G.pos];
  if (prev){                                   // answering this step again → undo the old answer
    if (!W){ G.answered--; if (prev.okd) G.correct--; }
    if (prev.okd) st.ok--; else st.bad--;
    if (prev.err){ const j = st.errors.indexOf(prev.err); if (j >= 0) st.errors.splice(j, 1); }
  }
  // a re-answer of an earlier step gives no XP and leaves the combo alone (no inflation, no restore, no reset)
  let err = null, okd = true, gain = 0, combo = G.combo;
  // i18n-ignore: stored in the attempt (errors / grade kind), HINT_RE in srs.js reads it
  if (hints){ res = "meh"; combo = 0; gain = 4; err = `${kind}: ответил «${got}» с подсказкой`; }
  else if (res==="ok"){ combo++; gain = 10 + Math.min(combo,5)*2; }
  // i18n-ignore: stored in the attempt (errors / grade kind), HINT_RE in srs.js reads it
  else if (res==="meh"){ combo = 0; gain = 5; err = `${kind}: «${got}» — забыл диакритику`; }
  else {
    okd = false; combo = 0; err = `${kind}: «${got}»`;
    // retry this sentence later in the round (once per step)
    const cur = G.queue[G.pos];
    if (!cur.retry && !cur.retryAdded && !cur.warm){ cur.retryAdded = true; queueRetry({type:cur.type, s:cur.s, retry:true, ...(cur.easy ? {easy:true} : {})}); }
  }
  if (G.review){ gain = G.queue[G.pos].retry ? 0 : REVIEW_XP[hints ? "hint" : res]; combo = 0; }   // review: own XP, no combo
  if (W){ gain = REVIEW_XP[hints ? "hint" : res]; combo = G.combo; }   // warm-up: review XP, combo untouched
  if (!W){ G.answered++; if (okd) G.correct++; }
  if (okd) st.ok++; else st.bad++;
  if (err) st.errors.push(err);
  if (!prev){                                   // XP and combo only for the first answer of a step
    G.combo = combo;
    // XP waits for the end: lesson → finish(), review / problems round → finishReview(), warm-up → warmPay()
    if (gain){ if (W) G.warmXp = (G.warmXp||0) + gain; else G.xpPending = (G.xpPending||0) + gain; }
    goalTick();                                 // 🎯 day goal: one more exercise done today (js/streak.js)
    const qt = G.queue[G.pos].type, written = (G.review || W) && (qt === "type" || qt === "translate")
      && {hint: hints > 0, loss: qt === "type" && res === "bad" && !recallSlip(got, tokens(s.tg)[marks[0]])};
    wordsAnswered(ws, !!G.queue[G.pos].retry, s.tg, written);                  // 📖 Словарь: mistakes on the asked words only (js/vocab.js)
    G.queue.forEach((q, i) => { if (i < G.pos) storyRead(i); });   // an exercise done after a story → it was read
    wordsRead(s.tg);                            // 📖 «Прочитано» + meetings: words of this phrase (js/vocab.js)
    if (res==="ok" && !hints && combo>=3) comboFlash(combo);
  }
  // got / marks (the words of the gaps) / bad / hint: the result is shown again when the player comes back (drawAnswered)
  G.answers[G.pos] = {res, okd, err, ...(err ? {got: got === "(не знаю)" ? "" : got} : {}), ...(marks ? {marks} : {}), ...(bad && bad.length ? {bad} : {}), ...(hints ? {hint: 1} : {})};   // i18n-ignore
  G.redo = null;
  if (G.review) reviewAnswered(s, res, hints, prev);   // review mode: the answer goes to SRS
  if (W) warmAnswered(s, res, hints, prev);             // warm-up: the same, inside the lesson
  renderPlaybar();
  G.pendingAdvance = true; saveSession();  // answer counted → on resume go to the next step
  closeWordPop();                              // a word card opened before the check: locked, and over the result
  const P = langPraise();   // Я9: in the learned language (js/langs/<code>.js)
  const msg = {ok: P.ok[Math.random()*P.ok.length|0], meh: hints ? t("play.play.estPodskazkoy") : t("play.play.pochtiProverBukvyHvostikami"), bad: P.bad}[res];
  showFeedback(s, G.answers[G.pos], msg);
  settleStage();                               // the feedback is in: the card may only grow, the navbar stays put
}
// the result under an exercise (a = its answer): right after the check and when the player comes back to it
function showFeedback(s, a, msg){
  const {res, marks, bad} = a;
  memeShow(s);                                // 😂 the text of the meme is no secret now (js/meme.js)
  $("#fb").innerHTML = t("play.play.escheRazMedlennoDalshe2", {res, msg, markedTg: markedTg(s.tg, marks, bad), nt: esc(s.nt), note: s.note&&res!=="ok"?`<div class="sol">💡 ${esc(s.note)}</div>`:""});
  // sound buttons appear only after the answer — before it, hearing the phrase would give the answer away
  $("#sayBtn").onclick = () => saySent(s);
  $("#slowBtn").onclick = () => saySent(s, true);
  $("#fb").onclick = e => { const w = e.target.closest("[data-why]"); if (w) solWhy(w); };
  applySoundUI();
  // the result stays on screen until "Дальше" / a second Enter; a keyboard press arriving together with
  // the check itself (detail 0 = keyboard) is ignored, mouse/touch clicks always work
  const shownAt = Date.now();
  $("#contBtn").onclick = e => { if (e.detail === 0 && Date.now() - shownAt < 400) return; advance(); };
  $("#contBtn").focus();
}

function addXP(n){ xp+=n; $("#xp").textContent=xp; if (!CLOUD){ progress.xp=xp; store.set(ckey("ltq_progress"), progress); } } // cloud: XP goes with the step save
function comboFlash(n){ const c=$("#combo"); c.textContent=t("play.play.kombo", {n}); c.classList.add("show"); setTimeout(()=>c.classList.remove("show"),900); }
function confetti(){ const e=["🎉","⭐",LANG.flag,"✨","🥳","☕"]; for(let i=0;i<40;i++){ const d=document.createElement("div"); d.className="confetti"; d.textContent=e[i%e.length]; d.style.left=Math.random()*100+"vw"; d.style.animationDelay=Math.random()*.6+"s"; document.body.appendChild(d); setTimeout(()=>d.remove(),2400);} }
