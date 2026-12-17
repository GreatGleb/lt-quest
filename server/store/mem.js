// In-memory store for tests (tests/fakefb.js). Same interface and the same limits as store/firestore.js (store/common.js):
//   await get(coll, id) → object | null      await set(coll, id, obj)      await del(coll, id)
//   await all(coll) → [[id, obj], …] (by id)   await query(coll, field, op, value, limit) → [[id, obj], …] (see common.js)
//   await tx(async s => …) — s has get / set / del / all (no query: a query reads outside of a transaction)
// coll: 'users' or sub('users', id, 'courses'). Inside tx use only s; a nested tx would wait for itself.
// reads: a counter of documents read (for the «state ≤ 10 reads» checks). Not imitated: retries of a transaction.
const { encId, decId, checkColl, cleanDoc, txStore, byId, QUERY_OPS, checkQuery } = require('./common');
function memStore() {
  const colls = new Map();
  const c = name => { checkColl(name); if (!colls.has(name)) colls.set(name, new Map()); return colls.get(name); };
  let chain = Promise.resolve();
  const s = {
    reads: 0,
    async get(coll, id) { s.reads++; const v = c(coll).get(encId(id)); return v ? cleanDoc(v) : null; },
    async set(coll, id, obj) { c(coll).set(encId(id), cleanDoc(obj)); },
    async del(coll, id) { c(coll).delete(encId(id)); },
    async all(coll) { const m = c(coll); s.reads += m.size || 1; return [...m].sort(byId).map(([e, v]) => [decId(e), cleanDoc(v)]); },
    async query(coll, field, op, value, limit) {
      checkQuery(field, op, value, limit);
      const out = [...c(coll)].filter(([, v]) => typeof v[field] === typeof value && QUERY_OPS[op](v[field], value))
        .sort((a, b) => op === '==' || a[1][field] === b[1][field] ? byId(a, b) : a[1][field] < b[1][field] ? -1 : 1).slice(0, limit);
      s.reads += out.length || 1;
      return out.map(([e, v]) => [decId(e), cleanDoc(v)]);
    },
    tx(fn) {   // one at a time: handlers await between reads and writes
      const run = chain.then(async () => {
        const t = txStore(s.get, s.all), res = await fn(t.s);
        t.writes().forEach(([coll, e, v]) => { if (v === null) c(coll).delete(e); else c(coll).set(e, v); });
        return res;
      });
      chain = run.catch(() => {}); return run;
    }
  };
  return s;
}
module.exports = { memStore };
