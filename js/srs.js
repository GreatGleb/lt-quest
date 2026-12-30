// LT Quest — SRS (spaced repetition) core. No DOM.
// NOT connected to exercises yet: nothing calls addCard/answerCard, so play works exactly as before.
//
// What is repeated is a SENTENCE from a lesson (its `lt` is the key, as in progress.sentences),
// so a review can show the same phrase with the same audio, picture and lesson context.
//
// Storage: cloud — sheet «SRS» in the Google Sheet, one row per player × sentence. The cards changed
// since the last save go with the usual "progress" request (body.srs) and come back with "state" (s.srs).
// Guest — localStorage "ltq_srs". progress / progress.sentences are not changed.
//
// card = {
//   lt, lesson_id,          // the sentence and the lesson it came from (to load audio/emoji/words)
//   ru,                     // its translation — kept here so the phrase can be reviewed even if the lesson is deleted
//   next_review,            // ISO date "YYYY-MM-DD" (local day of the player)
//   interval,               // days
//   ease,                   // growth factor, 1.3…3.0
//   last_result,            // "ok" | "meh" (forgot diacritics) | "hint" (answered with a hint) | "bad" | ""
//   error_count, review_count,
//   added, last_review,     // ISO dates
//   active_ok,              // clean correct answers in ACTIVE exercises (build, type, translation)
//   hint_count              // answers given with a hint
// }

const SRS = (() => {
  const P = {
    START_EASE: 2.5, MIN_EASE: 1.3, MAX_EASE: 3.0,
    EASE_UP: 0.05,        // correct (scaled by exercise weight)
    EASE_DOWN: 0.2,       // wrong
    MAX_INTERVAL: 180,    // days
    PASSIVE_CAP: 7,       // passive exercises alone can't push a card beyond 7 days
    MASTERED_DAYS: 21     // interval from which a card counts as learned (only with active answers)
  };

  // How much one correct answer is worth. Active production = 1, passive recognition < 1.
  // Unknown exercise types count as passive (0.5) so they never inflate progress.
  const WEIGHTS = {
    build:     1.0,   // 🧩 build the sentence from words (exists, step type "build")
    type:      1.0,   // ⌨️ type the missing word (exists, step type "type")
    translate: 1.0,   // future: write the translation
    listen:    0.6,   // 🎧 type what you hear, no translation (step type "listen")
    match:     0.5,   // 🔗 match the words of a sentence with their translations (step type "match")
    pick:      0.4    // 👀 choose the translation (removed from the game; kept only for old data)
  };
  const ACTIVE = w => w >= 1;
  const weightOf = ex => typeof ex === "number" ? Math.max(0, Math.min(1, ex)) : (WEIGHTS[ex] ?? 0.5);

  // ---- local days "YYYY-MM-DD" (dayOf in report.js = dayKey) ----
  const p2 = n => String(n).padStart(2, "0");
  // calDay = the calendar day; dayKey = the day of the GAME (2026-12-30, Глеб): who plays around midnight is still in yesterday's
  // session → no new reviews, warm-up, goal. The new day begins at NIGHT_END; for a player who sits on since the night
  // (never NIGHT_GAP without a sign of life) — at NIGHT_MAX, or as soon as he makes such a break.
  // localStorage ltq_nights = {calendar day: ms of the last sign of life of that night's session}, written by seen().
  const NIGHT_END = 3, NIGHT_MAX = 7, NIGHT_GAP = 3600000;
  const calDay = (d = new Date()) => { d = new Date(d); return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`; };
  const addDays = (day, n) => { const [y, m, d] = day.split("-").map(Number); return calDay(new Date(y, m - 1, d + n)); };
  const nights = () => { try { return JSON.parse(localStorage.getItem("ltq_nights")) || {}; } catch(e){ return {}; } };
  const dayKey = (d = new Date()) => {
    d = new Date(d);
    const h = d.getHours(), day = calDay(d);
    return h < NIGHT_END || (h < NIGHT_MAX && +d <= (nights()[day] || 0) + NIGHT_GAP) ? addDays(day, -1) : day;
  };
  /** a sign of life (any screen; js/activetime.js): the night's session goes on */
  function seen(now = Date.now()){
    const h = new Date(now).getHours();
    if (h >= NIGHT_MAX) return;
    const N = nights(), day = calDay(now), last = N[day] || 0;
    if (h >= NIGHT_END && !(last && now <= last + NIGHT_GAP)) return;      // came after the night: the new day
    if (now >= last && now - last < 20000) return;
    N[day] = now;
    Object.keys(N).sort().slice(0, -30).forEach(d => delete N[d]);
    try { localStorage.setItem("ltq_nights", JSON.stringify(N)); } catch(e){}
  }
  const daysBetween = (a, b) => {
    const t = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
    return Math.round((t(b) - t(a)) / 86400000);
  };

  /** New card for a sentence met in a lesson: first review tomorrow. Existing card is returned untouched. */
  function add(deck, sentence, lessonId = "", today = dayKey()){
    const tg = typeof sentence === "string" ? sentence : sentence.tg;
    if (!tg) return null;
    if (deck[tg]) return deck[tg];
    return deck[tg] = {
      tg, lesson_id: lessonId || "", nt: (typeof sentence === "object" && sentence.nt) || "", added: today,
      next_review: addDays(today, 1), interval: 1, ease: P.START_EASE,
      last_result: "", last_review: "", error_count: 0, review_count: 0, active_ok: 0, hint_count: 0
    };
  }

  /**
   * Apply one answer. exercise = a WEIGHTS key or a number 0…1.
   * mark: "" — clean answer; "meh" — right but without diacritics (grows as usual, not counted in active_ok);
   *       "hint" — right with a hint: interval does NOT grow, error_count stays, hint_count+1.
   * - wrong  → interval 1, review tomorrow, error_count+1, ease down.
   * - right  → interval grows by ease, scaled by the exercise weight; passive answers alone stop at PASSIVE_CAP.
   * - The interval grows at most once per day (one lesson has several exercises on the same sentence),
   *   and a correct answer BEFORE the card is due counts only partly (you saw it recently, recall was easy).
   */
  function answer(deck, tg, correct, exercise, today = dayKey(), mark = ""){
    const c = deck[tg];
    if (!c) return null;
    const w = weightOf(exercise);
    const sameDay = c.last_review === today;
    c.review_count++;
    c.last_review = today;

    if (!correct){
      c.error_count++;
      c.last_result = "bad";
      c.interval = 1;
      c.ease = Math.max(P.MIN_EASE, round2(c.ease - P.EASE_DOWN));
      c.next_review = addDays(today, 1);
      return c;
    }

    if (mark === "hint"){
      c.hint_count = (c.hint_count || 0) + 1;
      c.last_result = "hint";
      if (!sameDay) c.next_review = addDays(today, c.interval);   // same interval, counted from today
      return c;
    }
    c.last_result = mark === "meh" ? "meh" : "ok";
    if (ACTIVE(w) && mark !== "meh") c.active_ok++;
    if (sameDay) return c;                                  // already moved today

    // reviewed early → only the part of the interval that actually passed counts
    const elapsed = Math.max(0, daysBetween(addDays(c.next_review, -c.interval), today));
    const base = Math.min(c.interval, Math.max(1, elapsed));
    const growth = 1 + (c.ease - 1) * w;                    // active 2.5×, passive 0.5 → 1.75×
    let next = Math.max(c.interval + (w >= 0.5 ? 1 : 0), Math.round(base * growth));
    next = Math.min(next, P.MAX_INTERVAL);
    if (!ACTIVE(w) && next > P.PASSIVE_CAP) next = Math.max(c.interval, P.PASSIVE_CAP);

    c.interval = next;
    c.ease = Math.min(P.MAX_EASE, round2(c.ease + P.EASE_UP * w));
    c.next_review = addDays(today, next);
    return c;
  }
  const round2 = x => Math.round(x * 100) / 100;

  /** Cards with next_review <= today: most overdue first, then the ones with more errors. */
  function due(deck, today = dayKey(), limit = Infinity){
    return Object.entries(deck)
      .filter(([, c]) => c.next_review <= today)
      .map(([, c]) => ({ ...c, overdue: daysBetween(c.next_review, today) }))
      .sort((a, b) => b.overdue - a.overdue || b.error_count - a.error_count)
      .slice(0, limit);
  }

  /** Learned = long interval reached AND at least one active correct answer (recognition alone is not enough). */
  const isMastered = c => c.interval >= P.MASTERED_DAYS && c.active_ok > 0;

  // ---------- the player's deck + saving ----------
  let deck = {};                 // lt → card
  const dirty = new Set();       // lt of cards changed since the last successful cloud save
  const FIELDS = ["tg","lesson_id","nt","next_review","interval","ease","last_result","error_count","review_count","added","last_review","active_ok","hint_count"];
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const changed = tg => { dirty.add(tg); if (typeof CLOUD !== "undefined" && !CLOUD) store.set(ckey("ltq_srs"), deck); };

  /** Replace the deck with cards from the server (rows of sheet «SRS») or from localStorage. */
  function load(cards){
    deck = {}; dirty.clear();
    (Array.isArray(cards) ? cards : Object.values(cards || {})).map(normCard).forEach(r => {   // Я2: old cards (lt / ru) → tg / nt
      if (!r || !r.tg || !DAY_RE.test(r.next_review)) return;
      const c = {};
      FIELDS.forEach(f => c[f] = r[f]);
      ["interval","error_count","review_count","active_ok","hint_count"].forEach(f => c[f] = Number(c[f]) || 0);
      c.ease = Number(c.ease) || P.START_EASE; c.interval = Math.max(1, c.interval);
      ["lesson_id","nt","last_result","added","last_review"].forEach(f => c[f] = c[f] == null ? "" : String(c[f]));
      deck[c.tg] = c;
    });
    return deck;
  }

  /**
   * Every sign-in: cards for the phrases of past lessons (progress.sentences) that have none — the first start with SRS,
   * a lesson finished with skipped exercises before 2026-12-24, a guest's progress moved without its cards.
   * Existing cards are not touched. They join the queue gradually: SEED_PER_DAY per day from today, weaker phrases (more mistakes) first.
   * lesson_id is taken from the latest session that had the phrase. Returns how many cards were created.
   */
  const SEED_PER_DAY = 15;
  // the phrase as the server stores it in a card (str() of server/util.js, 200): a long phrase comes back cut → it HAS a card
  const storedKey = tg => String(tg).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200);
  // extra: [{tg, nt, lesson}] — phrases that were only read but have a word met nowhere else (play.js lostPhrases); they go last
  function seed(progress, extra = [], today = dayKey()){
    const sents = (progress && progress.sentences) || {};
    const lessonOf = {};
    (progress.sessions || []).forEach(s => (s.results || []).forEach(r => { if (s.lessonId) lessonOf[r.tg] = s.lessonId; }));
    const todo = Object.keys(sents)
      .filter(tg => sents[tg] && storedKey(tg) && !deck[tg] && !deck[storedKey(tg)])
      .sort((a, b) => (sents[b].bad || 0) - (sents[a].bad || 0) || (sents[a].last || "").localeCompare(sents[b].last || ""));
    const more = new Map(extra.filter(x => x && storedKey(x.tg) && !sents[x.tg] && !deck[x.tg] && !deck[storedKey(x.tg)]).map(x => [x.tg, x]));
    todo.push(...more.keys());
    todo.forEach((tg, i) => {
      const x = more.get(tg), c = add(deck, {tg, nt: (x || sents[tg]).nt || ""}, x ? x.lesson || "" : lessonOf[tg] || "", today);
      c.next_review = addDays(today, Math.floor(i / SEED_PER_DAY));
      changed(tg);
    });
    return todo.length;
  }

  /** For the game (later): a sentence was met in a lesson / answered in an exercise. */
  function addCard(sentence, lessonId, today){ const tg = sentence.tg || sentence, had = !!deck[tg];
    const c = add(deck, sentence, lessonId, today); if (c && !had) changed(c.tg); return c; }
  function answerCard(tg, correct, exercise, today, mark){ const c = answer(deck, tg, correct, exercise, today, mark); if (c) changed(tg); return c; }

  /**
   * A finished lesson → SRS. Called from finish() with the FINAL answers (re-answers already undone by grade()).
   * Steps that count: "build", "type", "translate" (active), "match" (🔗 pairs) and "listen" (🎧 by ear) — both passive. The exercise written to the card is the
   * active one when the sentence had an answered build/type step in the lesson, else "match" (weight 0.5: ≤ 7 days,
   * active_ok doesn't grow) — so a passive step never replaces an active answer. A mistake in any of them = "bad".
   * One result per sentence for the whole lesson:
   *   any wrong answer (even if fixed later on the retry) → "bad"; else any hint → "hint";
   *   else any diacritics slip → "meh"; else "ok".
   * A sentence new to the deck: card created, first review tomorrow — the lesson itself is the first
   * encounter, not a review (review_count stays 0), but its result is recorded (errors, hints, last_result).
   * A sentence already in the deck → a normal review via answer().
   */
  const LESSON_STEPS = { build: 1, type: 1, translate: 1, match: 1, listen: 1 };
  // i18n-ignore: matches the stored error text of grade()
  const HINT_RE = /с подсказкой$/;          // grade() writes "…: ответил «…» с подсказкой" for hinted answers
  function lessonResults(queue, answers){
    const by = {};
    (queue || []).forEach((step, i) => {
      const a = answers && answers[i];
      if (!a || !step || !step.s || !LESSON_STEPS[step.type]) return;
      // B2: the easy 🧩 of a new phrase (no decoys / pick one word, step.easy) counts like 🔗 match — passive
      const kind = step.type === "build" && step.easy ? "match" : step.type;
      const r = by[step.s.tg] || (by[step.s.tg] = { tg: step.s.tg, nt: step.s.nt || "", exercise: kind, bad: false, hint: false, meh: false });
      if (ACTIVE(weightOf(kind)) && !ACTIVE(weightOf(r.exercise))) r.exercise = kind;   // active beats passive
      if (!a.okd) r.bad = true;
      else if (a.res === "meh"){ if (HINT_RE.test(a.err || "")) r.hint = true; else r.meh = true; }
    });
    return Object.values(by).map(r => ({ tg: r.tg, nt: r.nt, exercise: r.exercise,
      result: r.bad ? "bad" : r.hint ? "hint" : r.meh ? "meh" : "ok" }));
  }
  function recordLesson(queue, answers, lessonId, today = dayKey()){
    return lessonResults(queue, answers).map(r => {
      const isNew = !deck[r.tg];
      const c = add(deck, {tg: r.tg, nt: r.nt}, lessonId, today);
      if (!c.nt && r.nt) c.nt = r.nt;
      if (!isNew) answer(deck, r.tg, r.result !== "bad", r.exercise, today, r.result === "ok" || r.result === "bad" ? "" : r.result);
      else {
        c.last_review = today; c.last_result = r.result;
        if (r.result === "bad"){ c.error_count++; c.ease = Math.max(P.MIN_EASE, round2(c.ease - P.EASE_DOWN)); }
        if (r.result === "hint") c.hint_count++;
        if (r.result === "ok" && ACTIVE(weightOf(r.exercise))) c.active_ok++;
      }
      if (!c.lesson_id && lessonId) c.lesson_id = lessonId;
      changed(r.tg);
      return { ...r, isNew };
    });
  }

  /**
   * Cards without a translation get one from ruOf(lt) (e.g. a lesson sentence, or — once, on load — the ru that
   * progress.sentences already has; it is only read). Returns how many cards were filled; they go with the next save.
   */
  function fillNt(ntOf){
    let n = 0;
    Object.values(deck).forEach(c => { if (c.nt) return; const nt = ntOf(c.tg); if (nt){ c.nt = String(nt); changed(c.tg); n++; } });
    return n;
  }

  /**
   * Fresh cards from the server (another device / an older tab saved meanwhile, 2026-12-14): the server's card wins,
   * unless this tab changed it and hasn't saved it yet (then the one with more reviews); cards the server doesn't have yet stay.
   */
  function refresh(cards){
    const old = deck, mine = [...dirty].filter(tg => old[tg]);
    load(cards);
    Object.keys(old).forEach(tg => { if (!deck[tg]) deck[tg] = old[tg]; });
    mine.forEach(tg => { const c = old[tg], s = deck[tg];
      if (s === c || c.review_count >= s.review_count){ deck[tg] = c; dirty.add(tg); } });
    return deck;
  }

  /** A guest's cards moved into the account (auth.js offerGuestTransfer): a card with more reviews wins; all go with the next save. */
  function take(cards){
    const own = deck, mine = [...dirty];
    const got = load(cards);
    deck = own; mine.forEach(tg => dirty.add(tg));
    Object.values(got).forEach(c => { if (!deck[c.tg] || c.review_count > deck[c.tg].review_count){ deck[c.tg] = c; changed(c.tg); } });
  }

  /** Cards to send with the next "progress" request; savedCards() after the server confirmed. */
  const pending = (max = 500) => [...dirty].filter(tg => deck[tg]).slice(0, max).map(tg => ({ ...deck[tg] }));
  function savedCards(sent){ sent.forEach(c => { if (deck[c.tg] && JSON.stringify(deck[c.tg]) === JSON.stringify(c)) dirty.delete(c.tg); }); }

  return { P, WEIGHTS, weightOf, dayKey, calDay, seen, addDays, add, answer, due, isMastered,
           load, refresh, take, seed, fillNt, addCard, answerCard, lessonResults, recordLesson, pending, savedCards, get deck(){ return deck; } };
})();
