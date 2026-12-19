// Accounts: register / login / logout / token check — 1:1 with gas/Code.gs («accounts»). Passwords and tokens move over
// from the sheet as they are (same hash), so nobody has to log in again.
//   users/<id>  {nick, salt, hash, created, fails, lockUntil, xp, games, acc, mastered, last}   id = nick in lower case
//   tokens/<64 hex>  {id, nick, created ISO, expires ISO (= created + 90 days)}
//        `expires` is for the Firestore TTL policy (gcloud firestore fields ttls update expires --collection-group=tokens): the
//        store keeps every document as JSON, so the value is an ISO string here; store/firestore.js turns the field `expires`
//        into a real Timestamp on write (a TTL policy only looks at Timestamps) and back into the ISO string on read
//        (store/common.js: toWire / fromWire). auth() still checks `created`, so documents without `expires` keep working.
const { str, sha, uuid, fail, failAns } = require('../util');
const NICK_RE = /^[\p{L}\p{N}_\-]{3,20}$/u;
const TOKEN_DAYS = 90, MAX_FAILS = 8, LOCK_MIN = 15;
const ADMINS = ['greatgleb'];
const isAdmin = me => !!me && ADMINS.includes(me.id);

function hashPass(salt, pass) {
  let h = salt + ':' + pass;
  for (let i = 0; i < 100; i++) h = sha(salt + h);
  return h;
}
async function newToken(s, id, nick) {
  const t = (uuid() + uuid()).replace(/-/g, ''), now = Date.now();
  await s.set('tokens', t, { id, nick, created: new Date(now).toISOString(), expires: new Date(now + TOKEN_DAYS * 86400000).toISOString() });
  return t;
}
// «created» is what orders the leaderboard on equal xp (= the row order of the sheet): strictly growing inside a process, so
// two registrations in one millisecond keep their order
let lastStamp = 0;
function stamp() { let n = Date.now(); if (n <= lastStamp) n = lastStamp + 1; lastStamp = n; return new Date(n).toISOString(); }
async function register(s, nick, pass) {
  nick = str(nick, 40);
  pass = String(pass || '');
  if (!NICK_RE.test(nick)) fail('ник: 3–20 символов, буквы, цифры, _ или -', 'nick_format');
  if (pass.length < 4 || pass.length > 100) fail('пароль: минимум 4 символа', 'pass_short');
  const id = nick.toLowerCase();
  if (await s.get('users', id)) fail('этот ник уже занят', 'nick_taken');
  const salt = uuid(), now = stamp();
  await s.set('users', id, { nick, salt, hash: hashPass(salt, pass), created: now, fails: 0, lockUntil: 0,
    xp: 0, games: 0, acc: null, mastered: 0, last: '' });
  return { token: await newToken(s, id, nick), nick };
}
async function login(s, nick, pass) {
  const id = str(nick, 40).toLowerCase();
  const u = id ? await s.get('users', id) : null;   // any text: the store escapes «/» etc. (NICK_RE would refuse «İ» in lower case)
  const bad = 'неверный ник или пароль';
  if (!u) fail(bad, 'login_bad');
  const now = Date.now();
  if (Number(u.lockUntil) > now) fail('слишком много попыток — подожди ' + LOCK_MIN + ' минут', 'login_locked', { min: LOCK_MIN });
  if (hashPass(u.salt, String(pass || '')) !== u.hash) {
    const fails = Number(u.fails) + 1;
    Object.assign(u, fails >= MAX_FAILS ? { fails: 0, lockUntil: now + LOCK_MIN * 60000 } : { fails, lockUntil: 0 });
    await s.set('users', id, u);
    return failAns(bad, 'login_bad');   // NOT fail(): a throw would roll the transaction back and the counter of wrong tries with it
  }
  if (u.fails || u.lockUntil) { u.fails = 0; u.lockUntil = 0; await s.set('users', id, u); }
  return { token: await newToken(s, id, u.nick), nick: u.nick };
}
async function auth(s, token) {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) fail('auth');
  const r = await s.get('tokens', token);
  if (!r) fail('auth');
  if (Date.now() - new Date(r.created).getTime() > TOKEN_DAYS * 86400000) { await s.del('tokens', token); fail('auth'); }
  return { id: r.id, nick: r.nick };
}
// login is optional: no token / a stale one → null (guest)
async function optAuth(s, token) {
  if (!token) return null;
  try { return await auth(s, token); } catch (e) { return null; }
}
async function logout(s, token) { await s.del('tokens', token); return { ok: true }; }

module.exports = { TOKEN_DAYS, register, login, logout, auth, optAuth, isAdmin, hashPass, ADMINS };
