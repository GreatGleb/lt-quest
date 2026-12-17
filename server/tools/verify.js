#!/usr/bin/env node
// Ф5/Ф6: the check that the imported data is the data of the sheet. Reads only: the target is copied into a fresh in-memory store
// (the login tokens that the check needs are created in THAT copy and in Code.gs's fake sheets, never in the target).
//   node server/tools/verify.js <export.json> [--target mem|firestore] [--project <id>] [--mem-file <file>] [--gas <tests/gasproc.js>] [--nicks]
//   (a) counts: every collection against the sheets of the export (counted here again, apart from convert.js)
//   (b) answers: for EVERY account of _auth — state, srs, leaderboard, lessons (as that player), my-requests, lessons-status, push-info,
//       lessons-usage, lesson × every lesson — from Code.gs (gas/Code.gs run on the export by the runner given with --gas) and from the new
//       server (server/app.js on the imported store), compared byte for byte after sorting the keys; plus the same as a guest.
//       Strict: no masking of dates or ids (both sides read the same export, the answers do not depend on the clock).
//   (c) the mirror (mirror.js buildSheets on the imported store) against the sheets of the export, cell by cell («'» of the text
//       marker ignored, 1 = "1"); Прогресс, SRS and Пуши in any row order (the order of the mirror is by design), tokens of Пуши masked.
// Output: OK / DIFF lines with PATHS and field names only — never a value (the export has hashes, tokens and private texts).
// Players are named #1, #2… (row order of _auth); --nicks prints the nick as well (for the synthetic tests only).
// --gas: the runner of Code.gs on fake sheets (tests/gasproc.js: gas() → {post(path, body, token), sheets}); it lives in tests/, so it is
// not a dependency of the tools: without --gas the default path tests/gasproc.js is tried and, if missing, (b) is reported as skipped.
const fs = require('fs'), path = require('path');
const { makeApp } = require('../app');
const M = require('../mirror');
const { sha } = require('../util');
const S = require('./sync');

const Sx = v => v == null ? '' : String(v);
const unq = v => Sx(v).replace(/^'/, '');
const nonEmpty = r => Array.isArray(r) && r.some(x => x !== '' && x != null);
const kind = v => Array.isArray(v) ? 'arr' : v && typeof v === 'object' ? 'obj' : 'prim';
// paths (never values) where a and b differ
function diffPaths(a, b, p, out, max) {
  max = max || 8; p = p || '$'; out = out || [];
  if (out.length >= max || S.canon(a) === S.canon(b)) return out;
  const ka = kind(a), kb = kind(b);
  if (ka !== kb || ka === 'prim') { out.push(p + (ka !== kb ? ' (type ' + ka + ' / ' + kb + ')' : '')); return out; }
  if (ka === 'arr') {
    if (a.length !== b.length) out.push(p + ' (length ' + a.length + ' / ' + b.length + ')');
    for (let i = 0; i < Math.min(a.length, b.length) && out.length < max; i++) diffPaths(a[i], b[i], p + '[' + i + ']', out, max);
    return out;
  }
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    if (out.length >= max) break;
    if (!(k in a)) out.push(p + '.' + k + ' (only in the new server)');
    else if (!(k in b)) out.push(p + '.' + k + ' (only in Code.gs)');
    else diffPaths(a[k], b[k], p + '.' + k, out, max);
  }
  return out;
}

// ---------- (a) counts, from the sheets ----------
function expectedCounts(exp) {
  const rows = n => ((exp.sheets || {})[n] || []).slice(1).filter(nonEmpty);
  const blob = r => { const b = r.slice(1).map(Sx).filter(s => s.startsWith('~')).map(s => s.slice(1)).join(''); if (!b) return null; try { return JSON.parse(Buffer.from(b, 'base64').toString('utf8')); } catch (e) { return undefined; } };
  const first = new Map(); rows('_data').forEach(r => { if (Sx(r[0]) && !first.has(Sx(r[0]))) first.set(Sx(r[0]), blob(r)); });
  const keys = pre => [...first].filter(([k, v]) => k.startsWith(pre) && v !== null && v !== undefined);
  const ids = new Set(); rows('Игроки').forEach(r => Sx(r[0]) && ids.add(Sx(r[0]).toLowerCase())); rows('_auth').forEach(r => Sx(r[0]) && ids.add(Sx(r[0])));
  const playIds = new Set(); keys('s:').forEach(([k, v]) => v && playIds.add(k.slice(2))); keys('l:').forEach(([k, v]) => Sx(v) && playIds.add(k.slice(2)));
  const prog = rows('Прогресс').filter(r => Sx(r[0])), srs = rows('SRS').filter(r => Sx(r[1]) && /^\d{4}-\d{2}-\d{2}$/.test(unq(r[3])));
  const lessonRows = rows('Уроки').filter(r => Sx(r[0])), lessonBlobs = new Set(rows('_lessons').map(r => Sx(r[0])).filter(Boolean));
  const uniq = (rs, f) => new Set(rs.map(f).filter(Boolean)).size;
  return {
    users: ids.size, tokens: uniq(rows('_tokens'), r => Sx(r[0])), progress: keys('p:').length, play: playIds.size,
    rids: keys('r:').filter(([, v]) => Array.isArray(v) && v.length).length,
    phrases: uniq(prog, r => Sx(r[0]).toLowerCase()), 'phrases rows': prog.length, srs: uniq(srs, r => Sx(r[0]).toLowerCase()), 'srs cards': srs.length,
    'lessonIdx entries': lessonRows.length, lessons: uniq(lessonRows.filter(r => lessonBlobs.has(Sx(r[0]))), r => Sx(r[0])),
    'deleted ids': uniq(rows('_deleted'), r => Sx(r[0])), use: rows('_use').filter(r => Sx(r[0]) && (Sx(r[1]) || Sx(r[2]))).length,
    games: rows('Игры').length, reports: rows('Отчёты').length, dayreports: rows('Отчёты за день').filter(r => Sx(r[0])).length,
    requests: rows('Запросы').length, declines: rows('Отказы').length, reqmine: uniq(rows('Запросы'), r => unq(r[1])),
    push: uniq(rows('Пуши'), r => unq(r[0]).trim())
  };
}
async function storeCounts(store) {
  const c = {}, all = async n => (await store.all(n));
  for (const n of ['users', 'tokens', 'progress', 'play', 'rids', 'phrases', 'srs', 'lessons', 'use', 'games', 'reports', 'dayreports', 'requests', 'declines', 'reqmine', 'push']) c[n] = (await all(n)).length;
  c['lessonIdx entries'] = (await all('lessonIdx')).reduce((a, [, d]) => a + d.items.length, 0);
  c['deleted ids'] = (await all('deleted')).reduce((a, [, d]) => a + Object.keys(d.items).length, 0);
  c['phrases rows'] = (await all('phrases')).reduce((a, [, d]) => a + JSON.parse(d.json).length, 0);
  c.phrases = c.phrases;
  const srs = await all('srs'); c['srs cards'] = srs.reduce((a, [, d]) => a + JSON.parse(d.json).length, 0);
  c.srs = new Set(srs.map(([id]) => id.slice(0, id.lastIndexOf(':')))).size;
  return c;
}

// ---------- (c) the cells ----------
const cellN = v => v == null ? '' : unq(typeof v === 'number' ? String(v) : v);
const norm = (rows, width, tokenCol) => rows.map(r => {
  const o = Array.from({ length: width }, (_, i) => cellN(r[i]));
  if (tokenCol != null && o.length > tokenCol) o[tokenCol] = '<tok>';
  while (o.length && o[o.length - 1] === '') o.pop();
  return o;
});
const SORTED = { 'Прогресс': 1, 'SRS': 1, 'Пуши': 1 };

async function verify(exp, store0, opts) {
  opts = opts || {};
  const lines = [], res = { ok: 0, diff: 0, skipped: 0, lines };
  const out = (ok, name, detail) => { ok ? res.ok++ : res.diff++; const l = (ok ? 'OK   ' : 'DIFF ') + name + (detail ? ' — ' + detail : ''); lines.push(l); if (opts.log) opts.log(l); };
  const skip = (name, why) => { res.skipped++; const l = 'SKIP ' + name + ' — ' + why; lines.push(l); if (opts.log) opts.log(l); };
  const store = await S.copyToMem(store0);   // never touch the target

  // (a) counts
  const want = expectedCounts(exp), got = await storeCounts(store);
  const bad = Object.keys(want).filter(k => want[k] !== got[k]);
  Object.keys(want).forEach(k => out(want[k] === got[k], '(a) count ' + k + ': export ' + want[k] + ' / store ' + got[k]));

  // (b) answers: Code.gs on the export vs the new server on the store
  let gasFn = opts.gas;
  if (typeof gasFn === 'string') { try { gasFn = require(path.resolve(gasFn)).gas; } catch (e) { gasFn = null; } }
  if (!gasFn) skip('(b) answers of Code.gs vs the new server', 'no Code.gs runner (--gas tests/gasproc.js)');
  else {
    const g = gasFn();
    Object.entries(exp.sheets || {}).forEach(([n, rows]) => { if (g.sheets[n]) g.sheets[n].d = rows.map(r => r.slice()); });
    const app = makeApp(store, { pushLimit: false });
    const old = (p, b, t) => JSON.parse(JSON.stringify(g.post(p, b || {}, t))), now = async (p, b, t) => JSON.parse(JSON.stringify(await app.handle(JSON.stringify({ path: p, body: b || {}, token: t }))));
    const rows = n => ((exp.sheets || {})[n] || []).slice(1).filter(nonEmpty);
    const accounts = rows('_auth').filter(r => Sx(r[0])).map((r, i) => ({ i: i + 1, id: Sx(r[0]), nick: Sx(r[1]), token: sha('verify-token:' + Sx(r[0])) }));
    for (const a of accounts) {   // a login in both worlds (the memory copy and the fake sheets only)
      const at = new Date(), iso = at.toISOString();
      g.sheets._tokens.d.push([a.token, a.id, a.nick, at]);
      await store.set('tokens', a.token, { id: a.id, nick: a.nick, created: iso, expires: new Date(at.getTime() + 90 * 86400000).toISOString() });
    }
    const lessonIds = rows('Уроки').map(r => Sx(r[0])).filter(Boolean);
    const deleted = rows('_deleted').map(r => Sx(r[0])).filter(Boolean);
    const compare = async (label, p, body, token) => {
      let a, b;
      try { a = old(p, body, token); b = await now(p, body, token); } catch (e) { out(false, label + ' ' + p, 'crashed: ' + String(e && e.message || e).slice(0, 80)); return; }
      const d = diffPaths(a, b);
      out(!d.length, label + ' ' + p, d.length ? d.join('; ') : '');
    };
    const bulk = async (label, p, bodies, token) => {   // many calls of one path: one line
      const fails = [];
      for (const [k, body] of bodies) {
        let a, b; try { a = old(p, body, token); b = await now(p, body, token); } catch (e) { fails.push(k + ' crashed'); continue; }
        const d = diffPaths(a, b, '$', [], 3); if (d.length) fails.push(k + ': ' + d.join(', '));
      }
      out(!fails.length, label + ' ' + p + ' × ' + bodies.length, fails.slice(0, 6).join('; '));
    };
    const lessonCalls = lessonIds.map((id, k) => ['#' + (k + 1), { id }]);
    await compare('guest', 'lessons'); await compare('guest', 'leaderboard');
    await compare('guest', 'lessons-status', { ids: lessonIds.concat(deleted, ['Lzzzzzzzz']) });
    await bulk('guest', 'lesson', lessonCalls);
    for (const a of accounts) {
      const label = 'player #' + a.i + (opts.nicks ? ' ' + a.nick : '');
      await compare(label, 'state', {}, a.token);
      await compare(label, 'srs', {}, a.token);
      await compare(label, 'leaderboard', {}, a.token);
      await compare(label, 'lessons', {}, a.token);
      await compare(label, 'my-requests', {}, a.token);
      // the ids of the progress (sessions' lessonId, attempts' key), plus the deleted ones and the lessons of other authors
      const st = old('state', {}, a.token), ids = new Set(deleted.concat(lessonIds));
      ((st.progress && st.progress.sessions) || []).forEach(s => s && s.lessonId && ids.add(String(s.lessonId)));
      ((st.session && st.session.attempts) || []).forEach(x => x && x.key && ids.add(String(x.key)));
      await compare(label, 'lessons-status', { ids: [...ids] }, a.token);
      await bulk(label, 'lesson', lessonCalls, a.token);
      const mine = rows('Уроки').filter(r => Sx(r[5]).toLowerCase() === a.id).map(r => Sx(r[0]));
      if (mine.length) await compare(label, 'lessons-usage', { ids: mine }, a.token);
      const p = rows('Пуши').find(r => unq(r[1]).trim() === a.nick);
      await compare(label, 'push-info', { fcm: p ? unq(p[0]).trim() : '' }, a.token);
    }
    const guests = [...new Set(rows('Запросы').map(r => unq(r[1])).filter(n => n.startsWith('гость·')))];
    if (guests.length) await bulk('guest', 'my-requests', guests.map((n, k) => ['#' + (k + 1), { guest: n.slice('гость·'.length) }]));
  }

  // (c) the mirror against the sheets
  const mirror = await M.buildSheets(store, { note: false });
  for (const name of Object.keys(mirror)) {
    const theirs = ((exp.sheets || {})[name] || []).filter((r, i) => i === 0 || nonEmpty(r));
    const head = mirror[name][0] || [], width = Math.max(head.length, ...theirs.map(r => r.length), ...mirror[name].map(r => r.length), 1);
    const tok = name === 'Пуши' ? 0 : null;
    let a = norm(mirror[name], width, tok), b = norm(theirs, width, tok), detail = '';
    if (name === 'Игроки') {   // «Зарегистрирован»: two accounts of one millisecond get created + 1 ms (the leaderboard ties go by the row order) — ≤ 50 ms is the same
      const c = head.indexOf('Зарегистрирован');
      a.forEach((r, i) => { if (b[i] && r[c] && b[i][c] && Math.abs(Date.parse(r[c]) - Date.parse(b[i][c])) <= 50) r[c] = b[i][c]; });
    }
    if (SORTED[name]) {
      const ha = a.shift(), hb = b.shift(), key = r => JSON.stringify(r), ka = a.map(key).sort(), kb = b.map(key).sort();
      const sameHead = key(ha) === key(hb);
      let at = -1; for (let i = 0; i < Math.max(ka.length, kb.length); i++) if (ka[i] !== kb[i]) { at = i; break; }
      const cols = []; if (at >= 0) { const x = JSON.parse(ka[at] || '[]'), y = JSON.parse(kb[at] || '[]'); for (let c = 0; c < width; c++) if (x[c] !== y[c]) cols.push(head[c] || c); }
      detail = (sameHead ? '' : 'header; ') + (at >= 0 ? 'rows ' + a.length + ' / ' + b.length + ', first difference in sorted row ' + at + ', columns: ' + cols.join(',') : '');
      out(sameHead && at < 0, '(c) mirror ' + name + ' (' + a.length + ' rows, any order)', detail);
    } else {
      const d = []; let rowsDiff = 0;
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if (JSON.stringify(a[i]) === JSON.stringify(b[i])) continue;
        rowsDiff++;
        if (d.length < 4) { const cols = []; for (let c = 0; c < width; c++) if ((a[i] || [])[c] !== (b[i] || [])[c]) cols.push(head[c] || c); d.push('row ' + (i + 1) + ' cols ' + cols.join(',')); }
      }
      out(!rowsDiff, '(c) mirror ' + name + ' (' + (a.length - 1) + ' rows)', rowsDiff ? rowsDiff + ' rows differ (' + a.length + ' / ' + b.length + '): ' + d.join('; ') : '');
    }
  }
  return res;
}

async function main() {
  const a = process.argv.slice(2), o = { target: 'mem', gas: path.join(__dirname, '..', '..', 'tests', 'gasproc.js') };
  let file = null;
  while (a.length) {
    const x = a.shift();
    if (x === '--target') o.target = a.shift(); else if (x === '--project') o.project = a.shift(); else if (x === '--mem-file') o.memFile = a.shift();
    else if (x === '--gas') o.gas = a.shift(); else if (x === '--nicks') o.nicks = true; else if (x.startsWith('--')) throw new Error('unknown option ' + x); else file = x;
  }
  if (!file) throw new Error('usage: verify.js <export.json> [--target mem|firestore] [--project <id>] [--mem-file <file>] [--gas <gasproc.js>] [--nicks]');
  if (o.target === 'firestore' && !o.project) throw new Error('--target firestore needs --project <id> (explicit, no default)');
  const exp = JSON.parse(fs.readFileSync(file, 'utf8'));
  let store;
  if (o.target === 'firestore') store = S.realFirestore(o.project).store;
  else if (o.memFile) store = await S.restoreStore(require('../store/mem').memStore(), JSON.parse(fs.readFileSync(o.memFile, 'utf8')));
  else store = await S.loadInto(require('../store/mem').memStore(), require('./convert').convert(exp));   // the import, in memory
  if (!fs.existsSync(o.gas)) o.gas = null;
  const r = await verify(exp, store, { gas: o.gas, nicks: o.nicks, log: console.log });
  console.log('\n' + r.ok + ' OK, ' + r.diff + ' DIFF' + (r.skipped ? ', ' + r.skipped + ' skipped' : ''));
  process.exitCode = r.diff ? 1 : 0;
}
if (require.main === module) main().catch(e => { console.error('❌ ' + (e && e.stack || e)); process.exit(1); });
module.exports = { verify, diffPaths, expectedCounts };
