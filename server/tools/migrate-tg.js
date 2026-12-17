#!/usr/bin/env node
// Я2: stored documents `lt`/`ru` → `tg`/`nt` (the phrase fields, see ../norm.js). NOT required for correctness: the server reads old documents
// through the normaliser anyway; this only makes the stored data uniform (so a later cleanup can drop the old-name support).
//   node server/tools/migrate-tg.js [--target mem|firestore] [--project <id>] [--write] [--courses lt,pl] [--mem-file <file>]
// - dry run (default): reads the collections below, prints per collection how many documents hold old names and would be rewritten.
//   Nothing is written. Counts only — never a value, a nick, a phrase or an id.
// - --write: rewrites exactly those documents (batches ≤ 400). IDEMPOTENT: the second run finds 0 documents (a document is «old» only
//   if normalising it changes it). Run it with the dry run first; a document is rewritten in place, every other field is kept.
// - --target firestore needs --project <id> explicitly (no default) and credentials (`gcloud auth application-default login`);
// - --write runs each document in its own transaction (read, normalise, write): saves made while it runs are kept. Still run it at a quiet hour.
//   --target mem (default) is an in-memory store (only for tests; --mem-file keeps it between runs, secrets inside).
// Collections (per course: progress / play / srs get «-<course>» for a course other than lt, ../course.js; lessons are shared):
//   lessons/<id>    {data: JSON string of the lesson}      sentences[].lt/.ru
//   progress/<id>   {json: JSON string}                    sentences{}.ru, acts[].lt/.ru, sessions[].results[].lt/.ru
//   play/<id>       {session: JSON string | null, input}   packs{}.sentences[], attempts[].warm[]
//   srs/<id>:<k>    {json: JSON string of cards}           lt, ru
// NOT touched: users, tokens, lessonIdx, use, games, reports, … (no phrase fields), `phrases` (positional rows). Do NOT run this before
// the new server and client are live and stable: an older server version (the one before Я2) cannot read what this writes.
const fs = require('fs');
const N = require('../norm');
const S = require('./sync');

const json = (d, field, f) => {                         // → a new doc, or null when `field` holds no old names (or is no JSON)
  if (!d || typeof d[field] !== 'string' || !d[field]) return null;
  let v; try { v = JSON.parse(d[field]); } catch (e) { return null; }
  const n = f(v);
  return JSON.stringify(n) === JSON.stringify(v) ? null : Object.assign({}, d, { [field]: JSON.stringify(n) });
};
const CONV = {
  lessons: d => json(d, 'data', N.normPack),
  progress: d => json(d, 'json', N.normProgress),
  play: d => json(d, 'session', N.normSession),
  srs: d => json(d, 'json', a => Array.isArray(a) ? a.map(N.normCard) : a)
};
const SHARED = ['lessons'];
const collsFor = courses => Object.keys(CONV).flatMap(c => SHARED.includes(c) ? [c] : courses.map(k => k === 'lt' ? c : c + '-' + k));

function parseArgs(argv) {
  const o = { target: 'mem', write: false, project: null, memFile: null, courses: ['lt'] };
  const a = argv.slice();
  while (a.length) {
    const x = a.shift();
    if (x === '--write') o.write = true;
    else if (x === '--target') o.target = a.shift();
    else if (x === '--project') o.project = a.shift();
    else if (x === '--mem-file') o.memFile = a.shift();
    else if (x === '--courses') o.courses = String(a.shift() || '').split(',').filter(Boolean);
    else throw new Error('unknown option ' + x);
  }
  if (!['mem', 'firestore'].includes(o.target)) throw new Error('--target is mem or firestore');
  if (o.target === 'firestore' && !o.project) throw new Error('--target firestore needs --project <id> (explicit, no default)');
  if (!o.courses.length || o.courses.some(c => !/^[a-z]{2,3}$/.test(c))) throw new Error('--courses: codes like lt,pl');
  return o;
}

// on an injected target {name, store, write(ops)} → {per: {coll: {docs, old}}, wrote}; log(line) prints counts only
async function run(opts, target, log) {
  log = log || (() => {});
  const ops = [], per = {};
  for (const coll of collsFor(opts.courses)) {
    const base = coll.replace(/-[a-z]{2,3}$/, ''), p = per[coll] = { docs: 0, old: 0 };
    for (const [id, d] of await target.store.all(coll)) {
      p.docs++;
      const n = CONV[base](d);
      if (n) { p.old++; ops.push({ op: 'set', coll, id, doc: n }); }
    }
  }
  log('migrate-tg → ' + target.name + (opts.project ? ' (' + opts.project + ')' : '') + (opts.write ? '   WRITE' : '   dry run'));
  log('collection'.padEnd(14) + 'documents'.padStart(10) + 'old names'.padStart(11));
  Object.entries(per).forEach(([c, p]) => log(c.padEnd(14) + String(p.docs).padStart(10) + String(p.old).padStart(11)));
  const wrote = { set: 0 };
  if (opts.write && ops.length) {   // per document: read → normalise → write in ONE transaction (a save made meanwhile is never overwritten; a new-format doc is skipped)
    for (const o of ops) {
      const base = o.coll.replace(/-[a-z]{2,3}$/, '');
      if (await target.store.tx(async t => { const d = await t.get(o.coll, o.id), n = d && CONV[base](d); if (n) await t.set(o.coll, o.id, n); return !!n; })) wrote.set++;
    }
    log('written: ' + wrote.set + ' documents (of ' + ops.length + ' planned; the rest were already new when their turn came)');
  }
  else if (ops.length) log('dry run: nothing written (add --write to rewrite ' + ops.length + ' documents)');
  else log('nothing to do: no document holds old names');
  return { per, wrote, ops: ops.length };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let target;
  if (opts.target === 'firestore') target = S.realFirestore(opts.project);
  else {
    target = S.memTarget();
    if (opts.memFile && fs.existsSync(opts.memFile)) await S.restoreStore(target.store, JSON.parse(fs.readFileSync(opts.memFile, 'utf8')));
  }
  await run(opts, target, console.log);
  if (opts.target === 'mem' && opts.memFile && opts.write)
    fs.writeFileSync(opts.memFile, JSON.stringify(await S.dumpStore(target.store, [...S.OWNED, ...S.WIPE_EXTRA])), { mode: 0o600 });
}
if (require.main === module) main().catch(e => { console.error('❌ ' + (e && e.message || e)); process.exit(1); });
module.exports = { parseArgs, run, CONV, collsFor };
