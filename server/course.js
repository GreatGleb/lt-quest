// Course = the target language (lt, pl, en…), see ПЛАН-РЕФАКТОР.md «Часть Я». Layout (decided in Я1, NO migration of live data):
//   course «lt» = EXACTLY the collections that already exist (progress, play, srs, phrases, use, dayreports, lessonIdx, deleted, games,
//   reports, users counters); any other course c keeps the same documents (same ids) in SEPARATE collections named «<coll>-<c>»
//   (progress-pl, lessonIdx-pl/c0001, srs-pl/<id>:<k>, users-pl/<id> = per-course xp/games/acc/mastered/last…). Shared by all courses:
//   account (users, tokens), lessons (global ids; the doc says its `course`), lcount (day's limit of new lessons), rids, quota,
//   requests, declines, reqmine, push, meta. The leaderboard reads users (lt counters) only — unchanged for now.
// scope(store, course, ntLang) wraps a store (and the store of every transaction it opens) so the course-scoped collections map to
// their course's names; route code stays as it was and reads `s.course` / `s.ntLang` where it needs them.
const { fail } = require('./util');
const COURSE_RE = /^[a-z]{2,3}$/, DEFAULT_COURSE = 'lt', DEFAULT_NT = 'ru';
const SCOPED = new Set(['progress', 'play', 'srs', 'phrases', 'use', 'dayreports', 'lessonIdx', 'deleted', 'games', 'reports', 'gloss']);
const empty = v => v == null || v === '';
function courseOf(b) {
  const c = empty(b.course) ? DEFAULT_COURSE : b.course;
  if (typeof c !== 'string' || !COURSE_RE.test(c)) fail('неизвестный курс', 'course_unknown');
  return c;
}
function ntLangOf(b) {   // the language of the lesson's translation (a lesson property, not a course's)
  const n = empty(b.ntLang) ? DEFAULT_NT : b.ntLang;
  if (typeof n !== 'string' || !COURSE_RE.test(n)) fail('неизвестный язык перевода', 'ntlang_unknown');
  return n;
}
const collOf = (coll, course) => course === DEFAULT_COURSE || !SCOPED.has(coll) ? coll : coll + '-' + course;
function scope(store, course, ntLang) {
  const w = base => {
    const o = { course, ntLang,
      get: (c, id) => base.get(collOf(c, course), id), set: (c, id, v) => base.set(collOf(c, course), id, v),
      del: (c, id) => base.del(collOf(c, course), id), all: c => base.all(collOf(c, course)) };
    if (base.query) o.query = (c, ...a) => base.query(collOf(c, course), ...a);
    if (base.tx) o.tx = fn => base.tx(t => fn(w(t)));
    return o;
  };
  return w(store);
}
// the collection of a player's per-course counters (xp, games, acc, mastered, last): users itself for lt
const countersColl = s => s.course === DEFAULT_COURSE ? 'users' : 'users-' + s.course;
module.exports = { courseOf, ntLangOf, scope, collOf, countersColl, SCOPED, DEFAULT_COURSE, DEFAULT_NT };
