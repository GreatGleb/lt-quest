// In-memory store for tests (tests/fakefb.js). Same interface as store/firestore.js:
//   await get(coll, id) → object | null      await set(coll, id, obj)      await del(coll, id)
//   await all(coll) → [[id, obj], …] (insertion order)                    await tx(async s => …) — s has the same methods
// coll is a path like 'users' or 'users/<id>/courses'. Values are deep-copied in and out (as Firestore would).
// reads: a counter of documents read (for the «state ≤ 10 reads» checks).
const copy = v => v == null ? null : JSON.parse(JSON.stringify(v));
function memStore() {
  const colls = new Map();
  const c = name => { if (!colls.has(name)) colls.set(name, new Map()); return colls.get(name); };
  let chain = Promise.resolve();
  const s = {
    reads: 0,
    async get(coll, id) { s.reads++; return copy(c(coll).get(String(id))); },
    async set(coll, id, obj) { c(coll).set(String(id), copy(obj)); },
    async del(coll, id) { c(coll).delete(String(id)); },
    async all(coll) { const m = c(coll); s.reads += m.size || 1; return [...m].map(([k, v]) => [k, copy(v)]); },
    // one transaction at a time (Node is single-threaded, but handlers await between reads and writes)
    // fn throws → everything it wrote is rolled back, as in Firestore (no nested tx: it would wait for itself)
    tx(fn) {
      const run = chain.then(async () => {
        const before = new Map([...colls].map(([k, m]) => [k, new Map(m)]));
        try { return await fn(s); } catch (e) { colls.clear(); before.forEach((m, k) => colls.set(k, m)); throw e; }
      });
      chain = run.catch(() => {}); return run;
    },
    dump() { return Object.fromEntries([...colls].map(([k, m]) => [k, Object.fromEntries(m)])); }
  };
  return s;
}
module.exports = { memStore };
