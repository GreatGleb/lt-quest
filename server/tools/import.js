#!/usr/bin/env node
// Ф5/Ф6: the export of the sheet (exportAll() of gas/Code.gs) → Firestore. A DRY RUN unless --write.
//   node server/tools/import.js <export.json> [--target mem|firestore] [--project <id>] [--write] [--wipe] [--mem-file <file>]
// - dry run (default): reads the target (one read of every owned collection), prints per collection how many documents would be
//   created / updated / deleted / are unchanged (by content hash). Nothing is written.
// - --write: applies ONLY the differences. Run it again with the same export = 0 writes (this is the Ф6 «--diff»); a document gone
//   from the export is deleted in the target, but only in the collections the importer owns (tools/sync.js OWNED; quota/lcount are not).
// - --wipe: deletes EVERYTHING in the owned collections and in quota / lcount first, then writes all (the clean start before the real
//   import). Needs --write to do anything; the dry run shows what it would delete.
// - --target firestore needs --project <id> explicitly (no default: a wrong project must not be hit by a habit), and credentials:
//   `gcloud auth application-default login` (or GOOGLE_APPLICATION_CREDENTIALS). Nothing else is needed: no emulator, no deploy.
// - --target mem (default) is an in-memory store: it is gone when the process ends, unless --mem-file <file> keeps it (the file holds
//   the whole data: passwords hashes, tokens… keep it out of the repository and delete it afterwards).
// The export holds password hashes, login tokens, FCM tokens and private data of players: this tool prints counts only.
const fs = require('fs');
const { convertWithReport } = require('./convert');
const S = require('./sync');

function parseArgs(argv) {
  const o = { target: 'mem', write: false, wipe: false, file: null, project: null, memFile: null };
  const a = argv.slice();
  while (a.length) {
    const x = a.shift();
    if (x === '--write') o.write = true;
    else if (x === '--wipe') o.wipe = true;
    else if (x === '--target') o.target = a.shift();
    else if (x === '--project') o.project = a.shift();
    else if (x === '--mem-file') o.memFile = a.shift();
    else if (x.startsWith('--')) throw new Error('unknown option ' + x);
    else if (!o.file) o.file = x;
    else throw new Error('one export file only');
  }
  if (!o.file) throw new Error('usage: import.js <export.json> [--target mem|firestore] [--project <id>] [--write] [--wipe] [--mem-file <file>]');
  if (!['mem', 'firestore'].includes(o.target)) throw new Error('--target is mem or firestore');
  if (o.target === 'firestore' && !o.project) throw new Error('--target firestore needs --project <id> (explicit, no default)');
  return o;
}

// the whole run on an injected target → {per, totals, wrote: {set, del}, report}; log(line) prints. Used by the CLI and the tests.
async function run(opts, target, log) {
  log = log || (() => {});
  const exp = JSON.parse(fs.readFileSync(opts.file, 'utf8'));
  const { docs, report } = convertWithReport(exp);
  const extra = opts.wipe ? S.WIPE_EXTRA : [];
  const colls = [...S.OWNED, ...extra];
  const have = await S.readHashes(target.store, colls);
  const plan = S.makePlan(docs, have, { force: opts.wipe, extra });
  const t = S.totals(plan.per);
  log('export of ' + (exp.exportedAt || '?') + ' → target ' + target.name + (opts.project ? ' (' + opts.project + ')' : '') + (opts.write ? '   WRITE' : '   dry run'));
  log('collection'.padEnd(12) + 'in export'.padStart(10) + 'create'.padStart(9) + 'update'.padStart(9) + 'delete'.padStart(9) + 'unchanged'.padStart(11));
  Object.entries(plan.per).filter(([, p]) => p.want || p.delete).forEach(([c, p]) =>
    log(c.padEnd(12) + String(p.want).padStart(10) + String(p.create).padStart(9) + String(p.update).padStart(9) + String(p.delete).padStart(9) + String(p.same).padStart(11)));
  log('TOTAL'.padEnd(12) + String(t.want).padStart(10) + String(t.create).padStart(9) + String(t.update).padStart(9) + String(t.delete).padStart(9) + String(t.same).padStart(11));
  Object.entries(report).forEach(([k, n]) => log('note: ' + k + ' — ' + n));
  const wrote = { set: 0, del: 0 };
  if (opts.write) {
    await target.write(plan.ops);
    wrote.set = plan.ops.filter(o => o.op === 'set').length; wrote.del = plan.ops.length - wrote.set;
    log('written: ' + wrote.set + ' documents set, ' + wrote.del + ' deleted');
    if (!opts.wipe) {   // the check of idempotency: the target now equals the export
      const again = S.makePlan(docs, await S.readHashes(target.store, colls), {});
      log('after the write: ' + again.ops.length + ' differences left' + (again.ops.length ? '  ❌' : '  (OK)'));
      if (again.ops.length) process.exitCode = 1;
    }
  } else if (plan.ops.length) log('dry run: nothing written (add --write to apply)');
  return { per: plan.per, totals: t, wrote, report, plan };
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
  if (opts.target === 'mem' && opts.memFile && opts.write) {
    fs.writeFileSync(opts.memFile, JSON.stringify(await S.dumpStore(target.store, [...S.OWNED, ...S.WIPE_EXTRA])), { mode: 0o600 });
    console.log('mem store saved to ' + opts.memFile + ' (secrets inside: delete it when done)');
  }
}
if (require.main === module) main().catch(e => { console.error('❌ ' + (e && e.message || e)); process.exit(1); });
module.exports = { parseArgs, run };
