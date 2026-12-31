// LT Quest — chapters (stage 4.1).
// A chapter = several lessons of one text, named «<title> · Урок k/n» (always ≤ 80 chars, the tail never cut). Same
// author + title + n = one chapter. Since 4.3 a lesson also carries l.chapter = {title, k, n} (server columns «Глава»,
// «Урок k/n»); lessons added before that have only the name.
// Here: auto-split of a long import, the order of the home lesson list, locks inside a chapter.
const CH_NAME_MAX = 80, CH_SPLIT_OVER = 12, CH_EX_MIN = 12, CH_EX_MAX = 20, CH_EX_AIM = 16, CH_MAX_SENTS = 120;
// i18n-ignore: « · Урок k/n» is the STORED name of a chapter lesson (data on the server, parsed by CH_RE / titleHTML, same in builtin.js)
const CH_RE = /^(.*) · Урок (\d+)\/(\d+)$/;
const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];
const levelRank = lv => { const i = CEFR.indexOf(lv); return i < 0 ? 99 : i; };      // no level → last
const levelBand = lv => { const i = CEFR.indexOf(lv); return i < 0 ? 99 : i >> 1; };  // A / B / C

// ---------- names ----------
// at most `max` UTF-16 units (what the server's str_ counts), never splitting an emoji; "…" when cut
function fitText(s, max){
  s = String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  let out = "";
  for (const ch of s){ if (out.length + ch.length > max - 1) break; out += ch; }
  return out.trimEnd() + "…";
}
// the title is cut BEFORE the tail is added, so the server's 80-char cut never reaches « · Урок k/n»; it is cut for
// the longest tail (k = n), so every lesson of a chapter has the same title (Урок 9/12 and Урок 10/12 too)
// i18n-ignore: stored name tail (data)
const chapterTail = (k, n) => ` · Урок ${k}/${n}`;
const chapterTitle = (title, n) => fitText(title, CH_NAME_MAX - chapterTail(n, n).length) || t("words.chapters.glava");
function chapterName(title, k, n){ return chapterTitle(title, n) + chapterTail(k, n); }
function chapterOf(l){
  if (l.chapter && l.chapter.title && (l.chapter.n > 1 || l.chapter.base)) return l.chapter;
  const m = CH_RE.exec(l.pack || "");
  if (!m) return null;
  const k = +m[2], n = +m[3];
  return k >= 1 && n >= 2 && k <= n ? {title: m[1], k, n} : null;
}

// display only (the stored name stays): the « · Урок k/n» tail stays with the last word of the title (never a «·» at the
// start of a line), and a title cut in the middle of a short word ends on a whole word («… kurio n…» → «… kurio…»)
function titleHTML(str){
  let t0 = String(str == null ? "" : str).replace(/\s+[^\s…]{1,4}…/, "…");
  // i18n-ignore: stored name tail (data)
  const m = / · Урок (\d+)\/(\d+)$/.exec(t0);
  if (!m) return esc(t0);
  const head = t0.slice(0, m.index), sp = head.lastIndexOf(" ");
  return esc(head.slice(0, sp + 1)) + `<span class="nw">${esc(head.slice(sp + 1))} · ${esc(I18N.t("words.chapters.urokKN", {k: m[1], n: m[2]}))}</span>`;
}
// Я8 (N2): the same for a plain-text title (the lesson bar): the stored tail « · Урок k/n» is drawn in the interface language
function titleText(s){
  s = String(s == null ? "" : s);
  // i18n-ignore: stored name tail (data)
  return s.replace(/ · Урок (\d+)\/(\d+)$/, (m0, k, n) => " · " + t("words.chapters.urokKN", {k, n}));
}

// ---------- split ----------
// exercises of a sentence, as startGame builds them: ⌨️/🎧 always, 🧩 for 2+ words, 🔗 when matchable
const sentEx = (s, all) => 1 + (tokens(s.tg).length > 1 ? 1 : 0) + (matchable(s, all) ? 1 : 0);
// ≤ 12 sentences → one lesson; more → n contiguous parts, balanced by exercises, each about 12–20 (≥ 2 sentences)
function splitParts(sents){
  if (sents.length <= CH_SPLIT_OVER) return [sents];
  const ex = sents.map(s => sentEx(s, sents)), T = ex.reduce((a, b) => a + b, 0);
  let n = Math.round(T / CH_EX_AIM);
  n = Math.min(Math.max(n, Math.ceil(T / CH_EX_MAX)), Math.max(1, Math.floor(T / CH_EX_MIN)));
  n = Math.max(2, Math.min(n, Math.floor(sents.length / 2)));
  const pre = [0]; ex.forEach(e => pre.push(pre[pre.length - 1] + e));
  const cuts = [0];
  for (let k = 1; k < n; k++){
    const aim = k * T / n, lo = cuts[k - 1] + 2, hi = sents.length - 2 * (n - k);
    let best = lo;
    for (let j = lo; j <= hi; j++) if (Math.abs(pre[j] - aim) < Math.abs(pre[best] - aim)) best = j;
    cuts.push(best);
  }
  cuts.push(sents.length);
  return cuts.slice(1).map((c, i) => sents.slice(cuts[i], c));
}
// one chapter spec {title, level, story, source, sentences, raw?} → the lessons to add (raw packs, in order)
function chapterLessons(ch){
  const sents = ch.sentences.slice(0, CH_MAX_SENTS);
  const parts = splitParts(sents);
  if (parts.length === 1)                         // a single lesson: as before (old format keeps every field)
    return [ch.raw ? {...ch.raw, sentences: sents} : {pack: fitText(ch.title, CH_NAME_MAX), level: ch.level || "",
      ...(ch.story ? {story: true} : {}), ...(ch.source ? {source: ch.source} : {}), sentences: sents}];
  // the whole chapter has ONE level: the declared one (A1–C2), else the automatic one over ALL its sentences;
  // the server keeps it as the level of every lesson of the chapter (4.3)
  const decl = String(ch.level || "").toUpperCase(), n = parts.length;
  const chLevel = CEFR.includes(decl) ? decl : assessLevel(sents).level, title = chapterTitle(ch.title, n);
  return parts.map((p, i) => ({pack: chapterName(ch.title, i + 1, n), level: ch.level || "", chLevel, chapter: {title, k: i + 1, n},
    ...(ch.story ? {story: true} : {}), ...(ch.source ? {source: ch.source} : {}), sentences: p}));
}
// JSON from the «➕ Новый» box → chapter specs. Formats:
//   old {pack, level, sentences}            ≤ 12 → one lesson, more → a chapter named pack
//   {title, level?, story:[…]}              a story chapter (story = ARRAY; story:true stays the old flag)
//   {title, level?, sentences:[…]}          a chapter
//   {chapters:[{title, story|sentences}…]}  several chapters
function parseImport(raw){
  const t = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error(I18N.t("words.chapters.vizhuJsonTekste"));
  const d = normPack(JSON.parse(t.slice(a, b + 1)), {course: CURRENT_COURSE});   // Я2: lt/ru, tg/nt or <code> pairs
  const one = c => {
    if (!c || typeof c !== "object") throw new Error(I18N.t("words.chapters.glaveNetPredlozheniy"));
    c = normPack(c, {course: CURRENT_COURSE});
    const arr = Array.isArray(c.story) ? c.story : c.sentences;
    if (!Array.isArray(arr) || !arr.length) throw new Error(c.title || c.pack ? I18N.t("words.chapters.netSentences", {title: c.title || c.pack}) : I18N.t("words.chapters.urokeNetSentences"));
    const sentences = arr.filter(s => s && s.tg && s.nt);
    if (!sentences.length) throw new Error(I18N.t("words.chapters.netPredlozheniyLtRu"));
    const title = String(c.title || c.pack || I18N.t("words.chapters.urok3", {date: fmtDate(new Date())}));
    const old = !c.title && !Array.isArray(c.story);
    return {title, level: c.level || "", story: Array.isArray(c.story) || c.story === true, source: c.source === "text" ? "text" : "",
      sentences, ...(old ? {raw: {...c, pack: title}} : {})};
  };
  if (Array.isArray(d.chapters)){
    if (!d.chapters.length) throw new Error(I18N.t("words.chapters.spisokChaptersPust"));
    return d.chapters.map(one);
  }
  return [one(d)];
}

// ---------- the lesson list ----------
// groups: a chapter (its lessons by k) or a single lesson; all lessons of a chapter get the chapter's level
// (chLevel from the import if the lesson has it — guest; else the most frequent server level, ties → the lower one)
// a continuation of someone else's chapter (js/append.js, chapter.base = that chapter's key) joins that chapter at its end
// (after its lessons, by k); its chapter is gone → it stays a chapter of its own (its author's)
const chKeyOf = (l, c) => "c|" + String(l.author || "").toLowerCase() + "|" + c.title + "|" + c.n;
// the base chapter may have grown since (its owner appended lessons: n changed) → found by author + title as well
const chKeyStem = k => String(k || "").replace(/\|\d+$/, "");
function lessonGroups(list){
  const groups = [], byKey = {};
  const keys = new Set(), stems = {};
  list.forEach(l => { const c = chapterOf(l); if (c && !c.base){ const k = chKeyOf(l, c); keys.add(k); stems[chKeyStem(k)] = stems[chKeyStem(k)] || k; } });
  const baseOf = b => keys.has(b) ? b : stems[chKeyStem(b)] || "";
  list.forEach((l, i) => {
    const c = chapterOf(l);
    const key = c ? (c.base && baseOf(c.base) ? baseOf(c.base) : chKeyOf(l, c)) : "l|" + (l.id || l.pack) + "|" + i;
    let g = byKey[key];
    if (!g){ g = byKey[key] = {key, chapter: c, title: c ? c.title : l.pack, lessons: [], order: groups.length}; groups.push(g); }
    else if (c && !c.base && g.chapter && g.chapter.base){ g.chapter = c; g.title = c.title; }
    l._k = c ? c.k : 1;
    g.lessons.push(l);
  });
  groups.forEach(g => {
    // the chapter's own lessons by k, then the continuations (js/append.js) by k
    const isC = l => !!(l.chapter && l.chapter.base) && g.chapter && !g.chapter.base;
    g.lessons.sort((a, b) => isC(a) - isC(b) || a._k - b._k);
    // with continuations the number shown is the place in the chapter (an own lesson appended later gets the same k)
    if (g.lessons.some(isC)) g.lessons.forEach((l, i) => { l._k = i + 1; });
    const ls = g.lessons;
    const declared = ls.map(l => l.chLevel).find(Boolean);
    const scored = ls.filter(l => typeof l.score === "number" && isFinite(l.score) && lessonCount(l));
    if (declared) g.level = declared;
    else if (g.chapter && scored.length === ls.length){
      // the server's per-lesson scores, weighted by sentences ≈ the score of the whole chapter (assessLevel)
      const n = scored.reduce((a, l) => a + lessonCount(l), 0), sc = scored.reduce((a, l) => a + l.score * lessonCount(l), 0) / n;
      g.level = sc < 1 ? "A1" : sc < 2.5 ? "A2" : sc < 6.5 ? "B1" : "B2";
    } else {
      const cnt = {};
      ls.forEach(l => { cnt[l.level || ""] = (cnt[l.level || ""] || 0) + 1; });
      g.level = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || levelRank(a) - levelRank(b))[0] || "";
    }
    if (g.chapter) ls.forEach(l => { l.level = g.level; });
    g.done = ls.filter(lessonFinished).length;
    g.finished = g.done === ls.length;
    g.attempt = ls.some(l => attemptsFor(l).length);
    g.active = !g.finished && (g.attempt || g.done > 0);        // started right now
    g.created = ls.reduce((m, l) => String(l.created || "") > m ? String(l.created) : m, "");
    g.lastPlayed = ls.reduce((m, l) => { const t = lastPlayedOf(l); return t > m ? t : m; }, "");
    g.author = ls[0].author || "";
  });
  // a book (lesson.book = {title, i}: chapter i of the book): its chapters in order, chapter i opens when the one
  // before it is finished; g.bookKey / bookNo / bookPrev (bookGroups wraps them for the list)
  const books = {};
  groups.forEach(g => {
    const b = bookOf(g.lessons[0]);
    if (!b) return;
    g.bookKey = "b|" + String(g.author).toLowerCase() + "|" + b.title; g.bookI = +b.i || 1;
    (books[g.bookKey] = books[g.bookKey] || []).push(g);
  });
  Object.values(books).forEach(cs => {
    cs.sort((a, b) => a.bookI - b.bookI || a.order - b.order);
    cs.forEach((g, i) => { g.bookNo = i + 1; g.bookPrev = cs[i - 1] || null; });
  });
  return groups;
}
const bookOf = l => l && l.book && l.book.title ? l.book : null;
// the list's units: the chapters of a book → one book group {isBook, key, title, chapters, cur (the chapter to do now),
// lessons (all), level (of cur), levels, done / finished (chapters), active, created, lastPlayed, author}; others as they are
function bookGroups(groups){
  const out = [], byKey = {};
  groups.forEach(g => {
    if (!g.bookKey){ out.push(g); return; }
    let B = byKey[g.bookKey];
    if (!B){ B = byKey[g.bookKey] = {key: g.bookKey, isBook: true, title: bookOf(g.lessons[0]).title, chapters: [], order: g.order}; out.push(B); }
    B.chapters.push(g);
  });
  Object.values(byKey).forEach(B => {
    const cs = B.chapters.sort((a, b) => a.bookNo - b.bookNo);
    B.lessons = cs.flatMap(g => g.lessons);
    B.done = cs.filter(g => g.finished).length;
    B.finished = B.done === cs.length;
    B.cur = cs.find(g => !g.finished) || cs[cs.length - 1];
    B.level = B.cur.level;
    B.levels = [...new Set(cs.map(g => g.level))].sort((a, b) => levelRank(a) - levelRank(b));
    B.attempt = cs.some(g => g.attempt);
    B.active = !B.finished && (B.attempt || B.lessons.some(lessonFinished));
    B.created = cs.reduce((m, g) => g.created > m ? g.created : m, "");
    B.lastPlayed = cs.reduce((m, g) => g.lastPlayed > m ? g.lastPlayed : m, "");
    B.author = cs[0].author;
  });
  return out;
}
// the lesson rows of a list unit (a book → the lessons of its chapters, each with its chapter group)
const unitParts = g => g.isBook ? g.chapters : [g];
// when a lesson was last finished (progress.sessions), "" = never
function lastPlayedOf(l){
  let m = "";
  (progress.sessions || []).forEach(s => {
    if ((l.id && s.lessonId === l.id) || (!s.lessonId && s.pack === l.pack)) if (String(s.date) > m) m = String(s.date);
  });
  return m;
}
// lesson k of a chapter is open when every lesson before it is finished (finished = reached the results screen);
// a chapter of a book — also when the chapter before it is finished
function lessonLocked(g, l){
  if (g.bookPrev && !g.bookPrev.finished) return true;
  const i = g.lessons.indexOf(l);
  return i > 0 && g.lessons.slice(0, i).some(x => !lessonFinished(x));
}
// base order: A1 → C2 (no level last); inside a level: started now, then the newest added, built-in ones as listed
function baseSort(groups){
  return [...groups].sort((a, b) => levelRank(a.level) - levelRank(b.level) || (b.active - a.active)
    || (a.created && b.created ? b.created.localeCompare(a.created) : (!!b.created - !!a.created) || a.order - b.order));
}
// the compact home list: {earlier: older finished, last: the last finished, current, main: the rest within the
// current CEFR band and below, advanced: higher bands (folded), nolevel}
function compactLayout(groups){
  const sorted = baseSort(groups);
  const fin = sorted.filter(g => g.finished).sort((a, b) => lastTouch(b).localeCompare(lastTouch(a)));   // a replay in progress counts
  const todo = sorted.filter(g => !g.finished);
  const act = todo.filter(g => g.active).sort((a, b) => lastTouch(b).localeCompare(lastTouch(a)));
  const current = act[0] || todo.find(g => levelRank(g.level) < 99) || todo[0] || null;
  // the CEFR band of what the player is doing now (A = A1–A2, B, C); higher bands are folded below
  const band = Math.max(0, ...[current, ...act].filter(Boolean).map(g => levelBand(g.level)).filter(x => x < 99));
  const rest = todo.filter(g => g !== current), bd = g => levelBand(g.level);
  return {
    earlier: fin.slice(1), last: fin[0] || null, current,
    main: rest.filter(g => bd(g) <= band),
    advanced: rest.filter(g => bd(g) > band && bd(g) < 99),
    nolevel: rest.filter(g => bd(g) === 99)
  };
}
// last time a group was touched: an attempt saved or a lesson finished
function lastTouch(g){
  let m = g.lastPlayed;
  g.lessons.forEach(l => attemptsFor(l).forEach(a => { if (String(a.savedAt || "") > m) m = String(a.savedAt); }));
  return m;
}
// 🔒 a private lesson of another player: only the admin gets them from the server (to hide / delete); they are
// listed only in the admin's «все (админ)» view
const foreignPrivate = l => l.access === "private" && !isMine(l);
// the whole list: the lessons I can play (+ the built-in ones — only the tests have one) ; all = with foreign private
// Я6: by default only the lessons whose translation is in the interface language (l.ntLang, no key = ru) — those with progress
// or an attempt stay anyway, with the WHOLE chapter they belong to (else a half-read chapter looks finished and can't be continued),
// and my own lessons; «🌐 Все языки перевода» (js/home.js, ltq_ntall) shows the rest. allNt = true: no such filter
// (the dictionary and the review read every lesson).
const lessonNt = l => l.ntLang || "ru";
const ntShowAll = () => !!store.get("ltq_ntall", false);
const hasOtherNt = () => lessons.some(l => lessonNt(l) !== uiNtLang());
const ntStarted = l => !!(progress.packs || {})[l.id] || attemptsFor(l).length > 0;
const ntVisible = l => lessonNt(l) === uiNtLang() || ntShowAll() || isMine(l) || ntStarted(l);
const chStem = l => { const c = chapterOf(l); return c ? chKeyStem(c.base || chKeyOf(l, c)) : ""; };
function allLessons(all, allNt){
  const begun = allNt ? null : new Set(lessons.filter(l => lessonNt(l) !== uiNtLang() && (isMine(l) || ntStarted(l))).map(chStem).filter(Boolean));
  const list = lessons.filter(l => (all || !foreignPrivate(l)) && (allNt || ntVisible(l) || begun.has(chStem(l))));
  BUILTIN.forEach(B => { if (!list.some(x => x.id === B.id || sentKey(x) === sentKey(B))) list.push({...B, ...assessLevel(B.sentences)}); });
  return list;
}
// the first lesson that is open and not finished, in the home order (streak.js goalLesson)
function firstOpenLesson(){
  const groups = bookGroups(lessonGroups(allLessons())), L = compactLayout(groups);
  for (const u of [L.current, ...L.main, ...L.advanced, ...L.nolevel].filter(Boolean))
    for (const g of unitParts(u)) for (const l of g.lessons) if (!lessonFinished(l) && !lessonLocked(g, l)) return l;
  return null;
}

// ---------- import (➕ Новый) ----------
// adds the lessons one by one («добавляю урок 3/10…»); a limit / connection error stops it — what was added stays,
// the same import again goes on from there (the server finds the added ones by their sentences)
async function addLessons(packs, box){
  const out = [];
  for (let i = 0; i < packs.length; i++){
    const r = await withLoader(box, packs.length > 1 ? t("words.chapters.dobavlyayuUrok", {i: i + 1, length: packs.length}) : t("words.chapters.dobavlyayuUrok2"),
      () => addLesson(packs[i])).catch(e => { e.added = out; throw e; });
    out.push(r);
  }
  return out;
}
