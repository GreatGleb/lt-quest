// Ф5/Ф6: what both import.js and verify.js share — the collections the importer OWNS, the content hash of a document, the diff of
// «wanted» (convert.js) against «what is in the target», and the targets (an in-memory store, Firestore). Everything that decides
// anything is here and works on the store interface (get / set / del / all), so the Firestore path is only the thin part below.
const crypto = require('crypto');
const { cleanDoc, checkColl, encId, toWire } = require('../store/common');
const { memStore } = require('../store/mem');

// The collections the importer owns: it creates, updates AND DELETES documents there (a thing gone from the sheet is gone from
// Firestore). NOT owned, never touched without --wipe: quota/*, lcount/* (day limits written by the running server).
const OWNED = ['users', 'tokens', 'progress', 'play', 'rids', 'phrases', 'srs', 'lessonIdx', 'lessons', 'deleted', 'use', 'games', 'reports',
  'dayreports', 'requests', 'declines', 'reqmine', 'push'];
const WIPE_EXTRA = ['quota', 'lcount'];

const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
  : JSON.stringify(v);
const hashDoc = doc => crypto.createHash('sha256').update(canon(cleanDoc(doc)), 'utf8').digest('hex');

// the target's state: Map<coll, Map<id, hash>> — ONE read of every collection (store.all)
async function readHashes(store, colls) {
  const out = new Map();
  for (const c of colls) { const m = new Map(); for (const [id, d] of await store.all(c)) m.set(id, hashDoc(d)); out.set(c, m); }
  return out;
}
// → {ops: [{op: 'set'|'del', coll, id, doc?}], per: {coll: {want, create, update, delete, same}}}
// force: rewrite even the unchanged ones; wipe: also delete everything in `extra` collections (they are never in `want`)
function makePlan(want, have, opts) {
  opts = opts || {};
  const ops = [], per = {};
  const colls = [...new Set([...OWNED, ...(opts.extra || []), ...want.keys(), ...have.keys()])];
  for (const c of colls) {
    checkColl(c);
    const w = want.get(c) || new Map(), h = have.get(c) || new Map(), p = per[c] = { want: w.size, create: 0, update: 0, delete: 0, same: 0 };
    for (const [id, doc] of w) {
      const was = h.get(id), now = hashDoc(doc);
      if (was === undefined) { p.create++; ops.push({ op: 'set', coll: c, id, doc }); }
      else if (was !== now || opts.force) { p.update++; ops.push({ op: 'set', coll: c, id, doc }); }
      else p.same++;
    }
    if (OWNED.includes(c) || (opts.extra || []).includes(c)) for (const id of h.keys()) if (!w.has(id)) { p.delete++; ops.push({ op: 'del', coll: c, id }); }
  }
  return { ops, per };
}
const totals = per => Object.values(per).reduce((a, p) => ({ want: a.want + p.want, create: a.create + p.create, update: a.update + p.update, delete: a.delete + p.delete, same: a.same + p.same }),
  { want: 0, create: 0, update: 0, delete: 0, same: 0 });

// ---------- targets: {store, write(ops)} ----------
function memTarget(store) {
  store = store || memStore();
  return { name: 'mem', store, async write(ops) { for (const o of ops) { if (o.op === 'set') await store.set(o.coll, o.id, o.doc); else await store.del(o.coll, o.id); } } };
}
// db = admin.firestore() (injected: a fake in the tests). Batches of ≤ 400 operations (the limit is 500).
function firestoreTarget(db, firestoreStore, batchSize) {
  const store = firestoreStore(db), size = batchSize || 400;
  return { name: 'firestore', store, async write(ops) {
    for (let i = 0; i < ops.length; i += size) {
      const b = db.batch();
      for (const o of ops.slice(i, i + size)) {
        const ref = db.collection(checkColl(o.coll)).doc(encId(o.id));
        if (o.op === 'set') b.set(ref, toWire(cleanDoc(o.doc))); else b.delete(ref);
      }
      await b.commit();
    }
  } };
}
// the real Firestore with Application Default Credentials (gcloud auth application-default login); the project is explicit
function realFirestore(projectId) {
  const admin = require('firebase-admin');
  admin.initializeApp({ projectId });
  return firestoreTarget(admin.firestore(), require('../store/firestore').firestoreStore);
}

// a store with everything of `want` in it (a fresh in-memory one)
async function loadInto(store, want) { for (const [c, m] of want) for (const [id, doc] of m) await store.set(c, id, doc); return store; }
// a copy of the target's owned collections in a fresh in-memory store (verify must not write into the target)
async function copyToMem(store, colls) { const m = memStore(); for (const c of colls || OWNED) for (const [id, d] of await store.all(c)) await m.set(c, id, d); return m; }
// JSON file ↔ store (the mem target between two runs of the tool): {coll: {id: doc}}
async function dumpStore(store, colls) { const o = {}; for (const c of colls || OWNED) { const all = await store.all(c); if (all.length) o[c] = Object.fromEntries(all); } return o; }
async function restoreStore(store, o) { for (const [c, m] of Object.entries(o || {})) for (const [id, d] of Object.entries(m)) await store.set(c, id, d); return store; }

module.exports = { OWNED, WIPE_EXTRA, canon, hashDoc, readHashes, makePlan, totals, memTarget, firestoreTarget, realFirestore, loadInto, copyToMem, dumpStore, restoreStore };
