// The server without Firebase: makeApp(store).handle(rawBody) → answer object. Same protocol and the same order of
// checks as gas/Code.gs (doPost + route_); see CONTRACT.md. index.js (Cloud Functions) and tests/fakefb.js wrap it.
const A = require('./routes/auth'), L = require('./routes/lessons'), P = require('./routes/players'), G = require('./routes/progress'),
  R = require('./routes/reports'), U = require('./routes/push'), K = require('./routes/asks'), S = require('./routes/srs');
const { courseOf, ntLangOf, scope } = require('./course');
const MAX_REQUEST = 400000;

// opts.pushLimit = false switches the limit of NEW push subscriptions off (tests that create many; fakegas /__pushlimit does it too)
function makeApp(store, opts) {
  opts = Object.assign({ pushLimit: true }, opts);
  async function route(path, b, token) {
    // the course (default lt) scopes progress / SRS / lessons / reports; account, requests and push are shared (course.js)
    const course = courseOf(b), s = scope(store, course, ntLangOf(b));
    // without login (a guest sees only public lessons; with a token — his private ones too)
    const open = {
      'register': () => s.tx(t => A.register(t, b.nick, b.password)),
      'login': () => s.tx(t => A.login(t, b.nick, b.password)),
      'lessons': async () => ({ lessons: await L.lessons(s, await A.optAuth(s, token)) }),
      'lesson': async () => ({ lesson: await L.lesson(s, b.id, await A.optAuth(s, token)) }),
      'lessons-status': async () => ({ archived: await L.archivedOf(s, b.ids, await A.optAuth(s, token)) }),
      'leaderboard': async () => ({ players: await P.leaderboard(s) }),
      'request': async () => { const me = await A.optAuth(s, token); return s.tx(t => K.saveRequest(t, me, b)); },
      'decline': async () => { const me = await A.optAuth(s, token); return s.tx(t => K.saveDecline(t, me, b)); },
      'my-requests': async () => ({ requests: await K.myRequests(s, await A.optAuth(s, token), b.guest) }),
      // reminders (js/push.js): the key is the FCM token; the nick comes only from the login token
      'push-info': async () => U.pushInfo(s, await A.optAuth(s, token), b),
      'push-subscribe': async () => { const me = await A.optAuth(s, token); return s.tx(t => U.pushSubscribe(t, me, b, opts.pushLimit)); },
      'push-state': async () => { const me = await A.optAuth(s, token); return s.tx(t => U.pushState(t, me, b)); },
      'push-off': () => s.tx(t => U.pushOff(t, b))
    };
    if (Object.hasOwn(open, path)) return open[path]();
    // logged in only
    const me = await A.auth(s, token);
    const authed = {
      'logout': () => s.tx(t => A.logout(t, token)),
      'state': () => G.state(s, me), 'srs': async () => ({ srs: await S.loadSrs(s, me) }), 'add-lesson': () => s.tx(t => L.addLesson(t, me, b.pack)),
      'append-lessons': () => s.tx(t => L.appendLessons(t, me, b.ids, b.packs)),
      'delete-lesson': () => s.tx(t => L.deleteLesson(t, me, b.id)),
      'lessons-access': () => s.tx(t => L.lessonsAccess(t, me, b.ids, b.action)),
      'lessons-usage': () => L.lessonsUsage(s, me, b.ids),
      'progress': () => s.tx(t => G.saveProgress(t, me, b.progress, b.replace === true, b.srs)),
      'session': () => s.tx(t => G.saveSession(t, me, b.session, b.xp)),
      'last-input': () => s.tx(t => G.lastInput(t, me, b.text)),
      'report': () => s.tx(t => R.saveReport(t, me, b)), 'day-report': () => s.tx(t => R.saveDayReport(t, me, b)),
      'admin-import': () => s.tx(t => L.adminImport(t, me, b.lessons, b.publishNew === true))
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
  return { handle, route, opts };
}
module.exports = { makeApp };
