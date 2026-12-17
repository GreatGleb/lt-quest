// The server without Firebase: makeApp(store).handle(rawBody) → answer object. Same protocol and the same order of
// checks as gas/Code.gs (doPost + route_); see CONTRACT.md. index.js (Cloud Functions) and tests/fakefb.js wrap it.
const A = require('./routes/auth'), L = require('./routes/lessons'), P = require('./routes/players');
const MAX_REQUEST = 400000;

function makeApp(store) {
  // paths not ported yet answer this (tests/difftest.js counts them as «not done»)
  const todo = path => { throw new Error('not implemented ' + path); };
  async function route(path, b, token) {
    const s = store;
    // without login (a guest sees only public lessons; with a token — his private ones too)
    const open = {
      'register': () => s.tx(t => A.register(t, b.nick, b.password)),
      'login': () => s.tx(t => A.login(t, b.nick, b.password)),
      'lessons': async () => ({ lessons: await L.lessons(s, await A.optAuth(s, token)) }),
      'lesson': async () => ({ lesson: await L.lesson(s, b.id, await A.optAuth(s, token)) }),
      'lessons-status': async () => ({ archived: await L.archivedOf(s, b.ids, await A.optAuth(s, token)) }),
      'leaderboard': async () => ({ players: await P.leaderboard(s) }),
      'request': () => todo(path), 'decline': () => todo(path),
      'my-requests': () => todo(path), 'push-info': () => todo(path),
      'push-subscribe': () => todo(path), 'push-state': () => todo(path), 'push-off': () => todo(path)
    };
    if (Object.hasOwn(open, path)) return open[path]();
    // logged in only
    const me = await A.auth(s, token);
    const authed = {
      'logout': () => s.tx(t => A.logout(t, token)),
      'state': () => todo(path), 'srs': () => todo(path), 'add-lesson': () => s.tx(t => L.addLesson(t, me, b.pack)),
      'append-lessons': () => s.tx(t => L.appendLessons(t, me, b.ids, b.packs)),
      'delete-lesson': () => s.tx(t => L.deleteLesson(t, me, b.id)),
      'lessons-access': () => s.tx(t => L.lessonsAccess(t, me, b.ids, b.action)),
      'lessons-usage': () => L.lessonsUsage(s, me, b.ids),
      'progress': () => todo(path), 'session': () => todo(path), 'last-input': () => todo(path), 'report': () => todo(path),
      'day-report': () => todo(path), 'admin-import': () => s.tx(t => L.adminImport(t, me, b.lessons, b.publishNew === true))
    };
    if (Object.hasOwn(authed, path)) return authed[path](me);
    throw new Error('unknown path ' + path);
  }
  async function handle(raw) {
    try {
      raw = String(raw || '');
      if (raw.length > MAX_REQUEST) return { error: 'слишком большой запрос' };
      const req = JSON.parse(raw);
      return await route(String(req.path || ''), req.body || {}, req.token);
    } catch (err) {
      // a numeric code = Firestore itself failed (gRPC: conflict, unavailable…), not an answer for the player → the
      // caller answers non-JSON, the client takes it for a network error and keeps the unsaved progress
      if (typeof (err && err.code) === 'number') throw err;
      return { error: String(err && err.message || err) };
    }
  }
  return { handle, route };
}
module.exports = { makeApp };
