// The server without Firebase: makeApp(store).handle(rawBody) → answer object. Same protocol and the same order of
// checks as gas/Code.gs (doPost + route_); see CONTRACT.md. index.js (Cloud Functions) and tests/fakefb.js wrap it.
// Я2: phrase fields are `tg`/`nt` (norm.js). Every request body is normalised to them (old `lt`/`ru` are accepted); the server
// stores and works in the new names; the answer goes back in the format the client asks: `fmt: 2` in the body = new, no `fmt`
// (a cached old client) = `lt`/`ru` as before Я2 (N.oldMsg).
const A = require('./routes/auth'), L = require('./routes/lessons'), P = require('./routes/players'), G = require('./routes/progress'),
  R = require('./routes/reports'), U = require('./routes/push'), K = require('./routes/asks'), S = require('./routes/srs'), Y = require('./routes/yt'), W = require('./routes/gloss');
const { courseOf, ntLangOf, scope } = require('./course');
const N = require('./norm');
const MAX_REQUEST = 400000;
// Я4d: `code` / `vars` (a stable code of a player-visible text, see CONTRACT.md) go only to a new client (`fmt: 2`); an old one gets exactly the old answer
function stripCodes(ans) {
  if (!ans || typeof ans !== 'object' || Array.isArray(ans)) return ans;
  const out = Object.assign({}, ans); delete out.code; delete out.vars;
  if (Array.isArray(out.errors)) out.errors = out.errors.map(e => { if (!e || typeof e !== 'object') return e; const x = Object.assign({}, e); delete x.code; delete x.vars; return x; });
  return out;
}

// opts.pushLimit = false switches the limit of NEW push subscriptions off (tests that create many; fakegas /__pushlimit does it too)
function makeApp(store, opts) {
  opts = Object.assign({ pushLimit: true }, opts);
  async function route(path, b, token) {
    b = N.normMsg(b, { course: typeof b.course === 'string' && b.course || 'lt', ntLang: typeof b.ntLang === 'string' && b.ntLang || 'ru' });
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
      'push-off': () => s.tx(t => U.pushOff(t, b)),
      // the program on the admin's laptop (routes/yt.js): its own key instead of a login
      'yt-next': () => s.tx(t => Y.ytNext(t, b)), 'yt-status': () => s.tx(t => Y.ytStatus(t, b)),
      'yt-lessons': () => s.tx(t => Y.ytLessons(t, b)), 'yt-done': () => s.tx(t => Y.ytDone(t, b))
    };
    if (Object.hasOwn(open, path)) return open[path]();
    // logged in only
    const me = await A.auth(s, token);
    const authed = {
      'logout': () => s.tx(t => A.logout(t, token)),
      'state': () => G.state(s, me), 'srs': async () => ({ srs: await S.loadSrs(s, me) }), 'glosses': () => W.glosses(s, me, b.have), 'add-lesson': () => s.tx(t => L.addLesson(t, me, b.pack)),
      'append-lessons': () => s.tx(t => L.appendLessons(t, me, b.ids, b.packs)),
      'delete-lesson': () => s.tx(t => L.deleteLesson(t, me, b.id)),
      'lessons-access': () => s.tx(t => L.lessonsAccess(t, me, b.ids, b.action)),
      'lessons-usage': () => L.lessonsUsage(s, me, b.ids),
      'progress': () => s.tx(t => G.saveProgress(t, me, b.progress, b.replace === true, b.srs)),
      'session': () => s.tx(t => G.saveSession(t, me, b.session, b.xp)),
      'last-input': () => s.tx(t => G.lastInput(t, me, b.text)),
      'report': () => s.tx(t => R.saveReport(t, me, b)), 'day-report': () => s.tx(t => R.saveDayReport(t, me, b)),
      'admin-import': () => s.tx(t => L.adminImport(t, me, b.lessons, b.publishNew === true)),
      'yt-add': () => s.tx(t => Y.ytAdd(t, me, b.link)), 'yt-jobs': () => Y.ytJobs(s, me), 'yt-retry': () => s.tx(t => Y.ytRetry(t, me, b.id)),
      'yt-remove': () => s.tx(t => Y.ytRemove(t, me, b.id)), 'yt-key': () => s.tx(t => Y.ytKey(t, me))
    };
    if (Object.hasOwn(authed, path)) return authed[path](me);
    throw new Error('unknown path ' + path);
  }
  async function handle(raw) {
    let fmt2 = false;
    try {
      raw = String(raw || '');
      if (raw.length > MAX_REQUEST) return /"fmt"\s*:\s*2\b/.test(raw) ? { error: 'слишком большой запрос', code: 'request_big', fmt: 2 } : { error: 'слишком большой запрос' };
      const req = JSON.parse(raw);
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      fmt2 = body.fmt === 2;
      const ans = await route(String(req.path || ''), body, req.token);
      // fmt 2 answers carry the marker `fmt: 2`: a client that sent old-format bodies (it cannot know the server is new) switches to tg/nt after seeing it
      return body.fmt === 2 ? (ans && typeof ans === 'object' && !Array.isArray(ans) ? Object.assign({}, ans, { fmt: 2 }) : ans) : N.oldMsg(stripCodes(ans));
    } catch (err) {
      // a numeric code = Firestore itself failed (gRPC: conflict, unavailable…), not an answer for the player → the
      // caller answers non-JSON, the client takes it for a network error and keeps the unsaved progress
      if (typeof (err && err.code) === 'number') throw err;
      const msg = String(err && err.message || err);
      return fmt2 ? Object.assign({ error: msg }, err && err.ltq, { fmt: 2 }) : { error: msg };
    }
  }
  return { handle, route, opts };
}
module.exports = { makeApp };
