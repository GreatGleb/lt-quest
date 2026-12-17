// Lessons: lessons / lesson / lessons-status / add-lesson / append-lessons / delete-lesson / lessons-access /
// lessons-usage / admin-import — 1:1 with gas/Code.gs (sheets «Уроки», _lessons, _deleted, _use), same checks, same texts.
//   meta/lessonIndex  {items: [entry…]}  = the sheet «Уроки»: one entry per lesson IN ORDER OF ADDING (array order; new at
//        the end, deleted ones removed, an updated one keeps its place). `lessons` answers it reversed (newest first).
//        entry: {id, emoji, pack, level, score, author(nick), authorId, count, created ISO, plays, story, access
//        private|public, chTitle, kn «k/n», declared, base, hash, course, ntLang}. emoji/pack/chTitle/base keep the sheet
//        quirk: a text starting with = + - @ is stored with a leading «'» (cell_) and the «'» is cut on reading.
//        One doc (< 1 MiB, ~3000 lessons at ~300 B; split it before that). EVERY change of a lesson goes through ONE tx
//        that rewrites this doc → two adds with the same text conflict on it, the second reruns and sees the first (dup).
//        The hash is NOT unique (a private lesson of another author may have it), so no separate hash collection.
//   lessons/<id>      {authorId, access, course:'lt', ntLang:'ru', data: JSON STRING of the lesson as `lesson` answers it}
//   lcount/<id>:<UTC day>  {n}  lessons added today by that player (Code.gs: a script-cache counter lc:<id>:<day>)
//   deleted/<id>      {author, title, when ISO, by}   (the sheet _deleted)
//   use/<player id>   {attempts: [lesson ids], done: [lesson ids]}   (the sheet _use; written by progress/session = Ф3
//        through setUse(t, pid, kind, ids); `plays` lives in the index entry, Ф3 `report` bumps it through addPlay(t, id))
const { str, sha, fail } = require('../util');
const A = require('./auth');
const SCENES = ['cafe', 'forest', 'home', 'city', 'lake', 'shop', 'street', 'school', 'night', 'beach', 'work'];
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const LESSONS_PER_DAY = 20, LESSONS_PER_DAY_FOR = { greatgleb: 100 };
const LESSON_ID_RE = /^L[0-9a-z]{4,30}$/;
const IDX = ['meta', 'lessonIndex'];
const cell = v => typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
const unq = v => String(v).replace(/^'/, '');
const limitOf = id => Object.hasOwn(LESSONS_PER_DAY_FOR, id) ? LESSONS_PER_DAY_FOR[id] : LESSONS_PER_DAY;

// ---------- cleaning and level (verbatim from Code.gs) ----------
function cleanPack(p) {
  if (!p || !Array.isArray(p.sentences)) fail('в уроке нет sentences');
  const sentences = p.sentences.filter(x => x && x.lt && x.ru).slice(0, 30).map(x => {
    const words = {};
    if (x.words && typeof x.words === 'object') Object.keys(x.words).slice(0, 25).forEach(k => { words[str(k, 60)] = str(x.words[k], 150); });
    const s = {
      lt: str(x.lt, 200), ru: str(x.ru, 200),
      scene: SCENES.indexOf(x.scene) >= 0 ? x.scene : '',
      emoji: (Array.isArray(x.emoji) ? x.emoji : []).slice(0, 5).map(e => str(e, 16)),
      words
    };
    if (x.note) s.note = str(x.note, 300);
    if (x.practice === false) s.practice = false;
    if (x.drill === false) s.drill = false;
    return s;
  });
  if (!sentences.length) fail('в уроке нет предложений с lt и ru');
  const out = { pack: str(p.pack || 'Урок', 80), declaredLevel: str(p.level, 10), sentences };
  if (p.story === true) out.story = true;
  if (p.source === 'text') out.source = 'text';
  if (CEFR.indexOf(p.chLevel) >= 0) out.chLevel = p.chLevel;
  const c = p.chapter;
  if (c && typeof c === 'object' && str(c.title, 80) && Number(c.n) > 1 && Number(c.k) >= 1 && Number(c.k) <= Number(c.n)) {
    out.chapter = { title: str(c.title, 80), k: Math.floor(Number(c.k)), n: Math.floor(Number(c.n)) };
    if (typeof c.base === 'string' && /^c\|[^|]{1,60}\|[^|]{1,80}\|\d{1,3}$/.test(c.base)) out.chapter.base = str(c.base, 160);
  }
  return out;
}
function assessLevel(sentences) {
  const SUB = 'kad kuris kuri kurie kurios kurį kurią kurio kuriame nes jeigu jei kai nors todėl kadangi tačiau lyg kol'.split(' ');
  let words = 0, letters = 0, long = 0, sub = 0, commas = 0;
  sentences.forEach(s => {
    const w = s.lt.split(/\s+/).map(x => x.replace(/[^\p{L}]/gu, '')).filter(Boolean);
    words += w.length;
    letters += w.reduce((a, x) => a + x.length, 0);
    if (w.length > 7) long++;
    if (w.some(x => SUB.indexOf(x.toLowerCase()) >= 0)) sub++;
    commas += (s.lt.match(/,/g) || []).length;
  });
  const n = sentences.length || 1;
  const W = words / n, L = letters / Math.max(words, 1);
  const score = 0.45 * (W - 3) + 0.5 * (L - 5.5) + 2 * (long / n) + 2 * (sub / n) + 0.6 * (commas / n);
  const level = score < 1 ? 'A1' : score < 2.5 ? 'A2' : score < 6.5 ? 'B1' : 'B2';
  return { level, score: Math.round(score * 100) / 100 };
}
function lessonLevel(p) {
  const lv = assessLevel(p.sentences), decl = String(p.declaredLevel || '').toUpperCase();
  return { level: p.chLevel || (CEFR.indexOf(decl) >= 0 ? decl : lv.level), score: lv.score };
}
const lessonHash = p => sha(p.sentences.map(s => s.lt.toLowerCase()).sort().join('|')).slice(0, 20);

// ---------- the index ----------
async function loadIdx(s) { const d = await s.get(IDX[0], IDX[1]); return { items: d && Array.isArray(d.items) ? d.items : [] }; }
const saveIdx = (t, idx) => t.set(IDX[0], IDX[1], { items: idx.items });
const isPriv = e => e.access === 'private';
// who sees a lesson: public — everybody; private — its author and the admin
const canSee = (e, me) => !isPriv(e) || (!!me && (e.authorId === me.id || A.isAdmin(me)));
const byId = (idx, id) => idx.items.find(e => e.id === id);
function toIndex(e) {   // lessonIndex_ of Code.gs: what the client gets (no hash / authorId / course)
  const o = { id: e.id, emoji: String(e.emoji), pack: unq(e.pack), level: String(e.level), score: Number(e.score), author: e.author,
    count: Number(e.count), created: e.created || '', plays: Number(e.plays) || 0, story: !!e.story, access: isPriv(e) ? 'private' : 'public' };
  if (A.ADMINS.includes(e.authorId)) o.byAdmin = true;
  const kn = /^(\d+)\/(\d+)$/.exec(unq(e.kn || ''));
  if (e.chTitle && kn) { o.chapter = { title: unq(e.chTitle), k: +kn[1], n: +kn[2] }; o.chLevel = o.level; }
  if (o.chapter && e.base) o.chapter.base = unq(e.base);
  if (e.declared) o.declaredLevel = String(e.declared);
  return o;
}
// the row of the sheet for a lesson `p` (cleanPack result with .private already set)
function entryOf(p, lv, hash, author, created, plays) {
  const c = p.chapter;
  return { emoji: cell((p.sentences[0].emoji || [])[0] || '📘'), pack: cell(p.pack), level: lv.level, score: lv.score, author,
    authorId: author.toLowerCase(), count: p.sentences.length, created, plays, story: !!p.story, access: p.private ? 'private' : 'public',
    chTitle: c ? cell(c.title) : '', kn: c ? c.k + '/' + c.n : '', declared: str(p.declaredLevel, 10), base: c && c.base ? cell(c.base) : '',
    hash, course: 'lt', ntLang: 'ru' };
}
const lessonDoc = (e, lesson) => ({ authorId: e.authorId, access: e.access, course: 'lt', ntLang: 'ru', data: JSON.stringify(lesson) });
function newId(idx) {
  for (;;) {
    const id = 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    if (!byId(idx, id)) return id;   // several lessons in one ms (append-lessons) must not collide
  }
}
// insertLesson_: p is already clean; adds to idx (in memory) and writes the lesson doc
async function insertLesson(t, idx, me, p, hash) {
  const lv = lessonLevel(p), id = newId(idx), created = new Date().toISOString();
  const lesson = Object.assign(p, { id, level: lv.level, score: lv.score, author: me.nick, created });
  if (!lesson.private) delete lesson.private;
  const e = Object.assign({ id }, entryOf(p, lv, hash, me.nick, created, 0));
  e.access = lesson.private ? 'private' : 'public';
  idx.items.push(e);
  await t.set('lessons', id, lessonDoc(e, lesson));
  return lesson;
}
// the day's limit counter (UTC day); returns the new doc value to write via bump
async function takeLimit(t, me, count) {
  const key = me.id + ':' + new Date().toISOString().slice(0, 10), d = await t.get('lcount', key), cnt = d ? Number(d.n) || 0 : 0;
  const limit = limitOf(me.id);
  if (cnt + count > limit) fail('лимит: не больше ' + limit + ' уроков в день');
  await t.set('lcount', key, { n: cnt + count });
}

// ---------- reading ----------
async function lessons(s, me) {
  return (await loadIdx(s)).items.filter(e => canSee(e, me)).map(toIndex).reverse();
}
async function lesson(s, id, me) {
  id = str(id, 40);
  const d = id ? await s.get('lessons', id) : null;
  if (!d || !canSee(d, me)) fail('урок не найден');
  return JSON.parse(d.data);
}
async function usesOf(s, pid) {
  const u = await s.get('use', pid);
  return { attempts: u && Array.isArray(u.attempts) ? u.attempts : [], done: u && Array.isArray(u.done) ? u.done : [] };
}
async function archivedOf(s, ids, me) {
  ids = (Array.isArray(ids) ? ids : []).slice(0, 2000).map(x => String(x)).filter(id => LESSON_ID_RE.test(id));
  if (!ids.length) return [];
  const idx = await loadIdx(s);
  let mine = [];
  if (me) { const u = await usesOf(s, me.id); mine = u.attempts.concat(u.done); }
  const mayKnow = (id, author) => !!me && (mine.includes(id) || String(author || '').toLowerCase() === me.id);
  const gone = new Map();
  for (const id of ids) if (!byId(idx, id) && !gone.has(id)) {
    const g = await s.get('deleted', id);
    if (g) gone.set(id, { author: unq(g.author), title: unq(g.title), by: unq(g.by || '') });
  }
  return ids.filter(id => { const e = byId(idx, id); return !e || !canSee(e, me); }).map(id => {
    const e = byId(idx, id), o = { id, why: e ? 'hidden' : 'deleted' };
    const info = e ? { author: e.author, title: unq(e.pack) } : gone.get(id);
    if (info && info.author && mayKnow(id, info.author)) {
      o.author = info.author; o.title = info.title;
      if (info.by && info.by.toLowerCase() !== info.author.toLowerCase()) o.by = A.ADMINS.includes(info.by.toLowerCase()) ? 'admin' : 'owner';
    }
    return o;
  });
}

// ---------- writing (call inside s.tx) ----------
async function addLesson(t, me, raw) {
  const p = cleanPack(raw);
  p.private = !!(raw && raw.private === true);
  const hash = lessonHash(p), idx = await loadIdx(t);
  const dup = idx.items.find(e => e.hash === hash && (!isPriv(e) || e.authorId === me.id));   // another's private one must not shine through
  if (dup) return { duplicate: true, lesson: await lesson(t, dup.id, me) };
  await takeLimit(t, me, 1);
  const l = await insertLesson(t, idx, me, p, hash);
  await saveIdx(t, idx);
  return { duplicate: false, lesson: l };
}
async function appendLessons(t, me, ids, packs) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 200) fail('нужны уроки главы');
  if (!Array.isArray(packs) || !packs.length || packs.length > 30) fail('нужны новые уроки');
  const idx = await loadIdx(t), rows = ids.map(id => idx.items.findIndex(e => e.id === String(id)));
  if (rows.some(i => i < 0)) fail('урок главы не найден');
  if (rows.some(i => idx.items[i].authorId !== me.id)) fail('дописать можно только в свою главу');
  let chs = rows.map(i => { const e = idx.items[i], kn = /^(\d+)\/(\d+)$/.exec(unq(e.kn || '')); return { title: unq(e.chTitle || ''), k: kn ? +kn[1] : 0, n: kn ? +kn[2] : 0 }; });
  if (ids.length === 1) {   // a single lesson (not a chapter, not a continuation of someone else's chapter)
    const e = idx.items[rows[0]];
    if (chs[0].title || unq(e.base || '')) fail('это не отдельный урок');
    chs = [{ title: unq(e.pack).trim() || 'Глава', k: 1, n: 1 }];
  }
  const n = chs[0].n, ks = chs.map(c => c.k).sort((a, b) => a - b);
  if (!chs[0].title || chs.some(c => c.title !== chs[0].title || c.n !== n) || ks.join() !== Array.from({ length: n }, (_, i) => i + 1).join())
    fail('это не целая глава');
  const clean = packs.map(cleanPack), N = n + clean.length;
  await takeLimit(t, me, clean.length);
  const title = chs[0].title, tail = ' · Урок ' + N + '/' + N;
  const nameTitle = title.length + tail.length <= 80 ? title : title.slice(0, 80 - tail.length - 1).trim() + '…';
  const renamed = [];
  for (let j = 0; j < rows.length; j++) {
    const e = idx.items[rows[j]], k = chs[j].k, name = nameTitle + ' · Урок ' + k + '/' + N;
    e.pack = cell(name); e.chTitle = cell(title); e.kn = k + '/' + N;
    const d = await t.get('lessons', e.id), l = d && JSON.parse(d.data);
    if (l) { l.pack = name; l.chapter = { title, k, n: N }; await t.set('lessons', e.id, Object.assign(d, { data: JSON.stringify(l) })); }
    renamed.push({ id: e.id, pack: name, chapter: { title, k, n: N } });
  }
  const priv = isPriv(idx.items[rows[0]]), added = [];
  for (let j = 0; j < clean.length; j++) {
    const p = clean[j];
    p.pack = nameTitle + ' · Урок ' + (n + j + 1) + '/' + N;
    p.chapter = { title, k: n + j + 1, n: N };
    p.private = packs[j] && packs[j].private === false ? false : priv;
    added.push(await insertLesson(t, idx, me, p, lessonHash(p)));
  }
  await saveIdx(t, idx);
  return { lessons: added, renamed };
}
async function lessonsAccess(t, me, ids, action) {
  if (['publish', 'hide', 'delete'].indexOf(action) < 0) fail('неизвестное действие');
  if (!Array.isArray(ids) || !ids.length) fail('нужен список уроков');
  const res = { done: [], errors: [] }, idx = await loadIdx(t);
  for (const raw of ids.slice(0, 200)) {
    const id = str(raw, 40), i = idx.items.findIndex(e => e.id === id);
    if (i < 0 || !canSee(idx.items[i], me)) { res.errors.push({ id, error: 'урок не найден' }); continue; }
    const e = idx.items[i];
    const baseOwner = unq(e.base || '').split('|')[1] || '';   // the owner of a chapter may delete someone's continuation of it
    if (action === 'delete' && baseOwner && baseOwner === me.id) { /* allowed */ }
    else if (e.authorId !== me.id && !A.isAdmin(me)) {
      res.errors.push({ id, error: action === 'delete' ? 'удалить урок может только его автор' : 'менять доступ может только автор' }); continue;
    }
    if (action === 'delete') {
      await t.set('deleted', id, { author: cell(e.author), title: cell(unq(e.pack)), when: new Date().toISOString(), by: cell(me.nick) });
      idx.items.splice(i, 1);
      await t.del('lessons', id);
    } else {
      const priv = action === 'hide', d = await t.get('lessons', id);
      if (d) { const l = JSON.parse(d.data); if (priv) l.private = true; else delete l.private; d.data = JSON.stringify(l); d.access = priv ? 'private' : 'public'; await t.set('lessons', id, d); }
      e.access = priv ? 'private' : 'public';
    }
    res.done.push(id);
  }
  await saveIdx(t, idx);
  return res;
}
async function deleteLesson(t, me, id) {
  const r = await lessonsAccess(t, me, [id], 'delete');
  if (r.errors.length) fail(r.errors[0].error);
  return { ok: true };
}
// admin: many lessons at once; found by id → name → hash: updated (id, author, plays, access, created kept), else added
async function adminImport(t, me, list, publishNew) {
  if (!A.isAdmin(me)) fail('только для админа');
  if (!Array.isArray(list) || !list.length) fail('нужен список уроков');
  const res = { added: [], updated: [], unchanged: [], errors: [] }, idx = await loadIdx(t);
  for (const raw of list.slice(0, 100)) {
    const name = str(raw && raw.pack || '?', 80);
    try {
      const p = cleanPack(raw), hash = lessonHash(p);
      let e = raw.id ? idx.items.find(x => x.id === String(raw.id)) : null;
      if (!e) e = idx.items.find(x => unq(x.pack) === p.pack);
      if (!e) e = idx.items.find(x => x.hash === hash);
      if (!e) { p.private = raw.private === true || (raw.private !== false && !publishNew); await insertLesson(t, idx, me, p, hash); res.added.push(p.pack); continue; }
      const d = await t.get('lessons', e.id), old = d ? JSON.parse(d.data) : {};
      p.private = typeof raw.private === 'boolean' ? raw.private : isPriv(e);
      if (old.pack === p.pack && JSON.stringify(old.sentences) === JSON.stringify(p.sentences) && !!old.private === p.private) { res.unchanged.push(p.pack); continue; }
      const lv = lessonLevel(p);
      const lesson = Object.assign(p, { id: e.id, level: lv.level, score: lv.score, author: old.author || e.author, created: old.created || '', updated: new Date().toISOString() });
      if (!lesson.private) delete lesson.private;
      Object.assign(e, entryOf(p, lv, hash, lesson.author, e.created, e.plays));
      e.access = lesson.private ? 'private' : 'public';
      await t.set('lessons', e.id, lessonDoc(e, lesson));
      res.updated.push(p.pack);
    } catch (err) {
      res.errors.push({ pack: name, error: String(err && err.message || err) });
    }
  }
  await saveIdx(t, idx);
  return res;
}
// how many OTHER players have these lessons in unfinished attempts / finished (a player counts once)
async function lessonsUsage(s, me, ids) {
  if (!Array.isArray(ids) || !ids.length) fail('нужен список уроков');
  const idx = await loadIdx(s), skip = new Set([me.id]), want = [];
  for (const x of ids.slice(0, 200)) {
    const id = str(x, 40), e = byId(idx, id);
    if (!e || !canSee(e, me)) continue;
    if (e.authorId !== me.id && !A.isAdmin(me)) fail('это может только автор урока');
    skip.add(e.authorId); want.push(id);
  }
  let attempts = 0, done = 0;
  if (want.length) for (const [pid, u] of await s.all('use')) {
    if (skip.has(pid)) continue;
    const has = list => Array.isArray(list) && want.some(id => list.includes(id));
    if (has(u.attempts)) attempts++;
    if (has(u.done)) done++;
  }
  return { attempts, done };
}

// ---------- for Ф3 (progress / session / report) ----------
const LESSON_ID = LESSON_ID_RE;
function useIds(progress, session) {   // useIds_ of Code.gs
  const out = new Set();
  if (progress && Array.isArray(progress.sessions)) progress.sessions.forEach(x => { const id = String(x && x.lessonId || ''); if (LESSON_ID.test(id)) out.add(id); });
  if (session && Array.isArray(session.attempts)) session.attempts.forEach(a => { const id = String(a && a.key || ''); if (LESSON_ID.test(id)) out.add(id); });
  return [...out];
}
// setUse_: kind 'attempts' (session) | 'done' (progress); call inside tx. No doc yet and no ids → nothing is created
async function setUse(t, pid, kind, ids) {
  if (kind !== 'attempts' && kind !== 'done') throw new Error('setUse: bad kind ' + kind);
  const d = await t.get('use', pid);
  if (d) { d[kind] = ids; await t.set('use', pid, d); }
  else if (ids.length) await t.set('use', pid, Object.assign({ attempts: [], done: [] }, { [kind]: ids }));
}
// «сыграно» +1 (report with lessonId); call inside tx; unknown id → nothing
async function addPlay(t, id) {
  const idx = await loadIdx(t), e = byId(idx, str(id, 40));
  if (e) { e.plays = (Number(e.plays) || 0) + 1; await saveIdx(t, idx); }
}
module.exports = { lessons, lesson, archivedOf, addLesson, appendLessons, lessonsAccess, deleteLesson, adminImport, lessonsUsage,
  useIds, setUse, addPlay, loadIdx, toIndex, canSee, cleanPack, lessonHash, assessLevel, LESSON_ID_RE };
