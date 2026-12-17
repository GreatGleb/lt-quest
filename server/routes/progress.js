// Progress of a player: state / progress / session / last-input — 1:1 with gas/Code.gs (state_, saveProgress_, saveSession_,
// sheets «Игроки», «Прогресс», hidden _data p:/s:/l:). Blobs are JSON STRINGS (Firestore: no arrays in arrays, ≤ 1 MiB a doc);
// a blob over 900 000 bytes is REFUSED with a clear error (real progress today: ≤ 178 KB; a request is ≤ 400 000 chars,
// so the merged progress can hardly grow past it) — no chunking.
//   progress/<id>  {json}          the progress, as Code.gs _data p:<id> (kept as merged with mergeProgress)
//   play/<id>      {session, input}  session = JSON string | null (_data s:<id>), input = the last pasted text (_data l:<id>);
//                  one doc, so `state` pays one read for both (a session + input over 900 000 bytes is refused)
//   users/<id>     counters of the sheet «Игроки»: xp (floor), games = sessions.length, acc = mean pct/100 | null,
//                  mastered = phrases with lastResult «ок», last = ISO of the last session's date | '' (salt/hash untouched)
//   phrases/<id>   {nick, n, json}   the sheet «Прогресс» of ONE player: json = array of rows [tg, nt, ok, bad, seen, last,
//                  lastResult] sorted by bad (desc), rebuilt whenever sessions.length differs from users.games (as
//                  rebuildPlayerProgress_). Sheet writer: columns Ник, Литовский (cell_), Русский (cell_), Правильно,
//                  Ошибок, Игр, Последний раз, Результат. Not written when it would not fit a doc (a derived copy).
//   use/<id>       through lessons.setUse (attempts from session, done from progress)
// The SRS deck sent with progress goes to routes/srs.js in the same transaction.
const { fail } = require('../util');
const N = require('../norm');
const { mergeProgress } = require('../merge');
const A = require('./auth'), L = require('./lessons'), S = require('./srs');
const { countersColl } = require('../course');
const MAX_BLOB = 900000;
const blob = (v, what, code) => {
  const j = JSON.stringify(v);
  if (Buffer.byteLength(j) > MAX_BLOB) fail(what + ' слишком большой для хранения (больше 900 КБ)', code);
  return j;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function state(s, me) {
  const [pd, play, u] = await Promise.all([s.get('progress', me.id), s.get('play', me.id), s.get(countersColl(s), me.id)]);
  const progress = pd ? N.normProgress(JSON.parse(pd.json)) : null, xp = u ? Number(u.xp) || 0 : 0;
  if (progress && xp > (progress.xp || 0)) progress.xp = xp;
  const session = play && play.session ? N.normSession(JSON.parse(play.session)) : null;
  const [srs, idx] = await Promise.all([S.loadSrs(s, me), L.loadIdx(s)]);
  return {
    me: { nick: me.nick, admin: A.isAdmin(me) },
    progress: progress || (xp ? { xp } : null),
    session,
    lastInput: play && play.input || '',
    srs,
    lessons: idx.items.filter(e => L.canSee(e, me)).map(L.toIndex).reverse(),
    archived: await L.archivedOf(s, L.useIds(progress, session), me, idx)
  };
}
// the doc `play` after a change of its session / input (no doc when both are empty)
async function setPlay(t, id, change) {
  const d = await t.get('play', id), now = { session: d && d.session || null, input: d && d.input || '' };
  const next = Object.assign({}, now, change);
  if (next.session && Buffer.byteLength(next.session) + Buffer.byteLength(next.input) > MAX_BLOB) fail('сессия слишком большая для хранения (больше 900 КБ)', 'session_big');
  if (!next.session && !next.input) { if (d) await t.del('play', id); }
  else if (!d || !same(now, next)) await t.set('play', id, next);
}
async function saveSession(t, me, session, xp) {
  session = N.normSession(session);
  await setPlay(t, me.id, { session: session ? blob(session, 'сессия', 'session_blob_big') : null });
  await L.setUse(t, me.id, 'attempts', L.useIds(null, session));
  if (typeof xp === 'number' && xp >= 0) {
    const uc = countersColl(t), u = await t.get(uc, me.id) || (uc === 'users' ? null : {}), x = Math.floor(xp);   // other courses: no `users` doc to keep
    if (u && u.xp !== x) { u.xp = x; await t.set(uc, me.id, u); }
  }
  return { ok: true };
}
async function lastInput(t, me, text) {
  await setPlay(t, me.id, { input: String(text || '').slice(0, 50000) });
  return { ok: true };
}
// The progress is saved WHOLE; two devices must not overwrite each other: stored ∪ incoming (mergeProgress), read and
// written in ONE transaction (Firestore reruns the loser, which then merges on top of the winner). replace = as is.
async function saveProgress(t, me, p, replace, cards) {
  if (!p || typeof p !== 'object') fail('нет прогресса', 'no_progress');
  p = N.normProgress(p);
  const gotJson = JSON.stringify(mergeProgress({}, p));
  const old = replace ? null : await t.get('progress', me.id);
  if (!replace) p = mergeProgress(old ? N.normProgress(JSON.parse(old.json)) : null, p);
  const gained = !replace && JSON.stringify(p) !== gotJson;
  const json = blob(p, 'прогресс', 'progress_big');
  if (!old || old.json !== json) await t.set('progress', me.id, { json });
  await L.setUse(t, me.id, 'done', L.useIds(p, null));
  const sessions = Array.isArray(p.sessions) ? p.sessions : [], sents = p.sentences || {};
  const mastered = Object.keys(sents).filter(k => sents[k] && sents[k].lastResult === 'ок').length;
  const acc = sessions.length ? sessions.reduce((a, s) => a + (Number(s.pct) || 0), 0) / sessions.length / 100 : null;
  const lastDate = sessions.length ? new Date(sessions[sessions.length - 1].date) : null;
  const uc = countersColl(t), u = await t.get(uc, me.id) || (uc === 'users' ? null : {});
  if (u) {
    const prevGames = Number(u.games) || 0;
    Object.assign(u, { xp: Math.floor(Number(p.xp) || 0), games: sessions.length, acc, mastered,
      last: lastDate && !isNaN(lastDate) ? lastDate.toISOString() : '' });
    await t.set(uc, me.id, u);
    if (sessions.length !== prevGames) {
      const rows = Object.keys(sents).map(tg => {
        const x = sents[tg] || {};
        return [tg, String(x.nt || ''), x.ok || 0, x.bad || 0, x.seen || 0, x.last || '', x.lastResult || ''];
      }).sort((a, b) => b[3] - a[3]);
      const pj = JSON.stringify(rows);
      if (Buffer.byteLength(pj) <= MAX_BLOB) await t.set('phrases', me.id, { nick: me.nick, n: rows.length, json: pj });
    }
  }
  const out = gained ? { ok: true, progress: p } : { ok: true };
  if (Array.isArray(cards)) out.srs = await S.saveSrs(t, me, cards);
  return out;
}
module.exports = { state, saveSession, lastInput, saveProgress };
