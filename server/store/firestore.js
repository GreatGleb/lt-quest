// Firestore store (production). Same interface as store/mem.js.
// tx(fn): a Firestore transaction; reads go through it, writes are buffered and applied at the end (Firestore wants all
// reads before writes — the handlers, ported from Code.gs, mix them; the buffer also lets a read see an earlier write).
function firestoreStore(db) {
  const ref = (coll, id) => db.collection(coll).doc(String(id));
  const plain = {
    async get(coll, id) { const d = await ref(coll, id).get(); return d.exists ? d.data() : null; },
    async set(coll, id, obj) { await ref(coll, id).set(obj); },
    async del(coll, id) { await ref(coll, id).delete(); },
    async all(coll) { const q = await db.collection(coll).get(); return q.docs.map(d => [d.id, d.data()]); },
    tx(fn) {
      return db.runTransaction(async t => {
        const buf = new Map();            // 'coll\u0000id' → obj | null (deleted)
        const key = (coll, id) => coll + '\u0000' + id;
        const s = {
          async get(coll, id) { const k = key(coll, id); if (buf.has(k)) return buf.get(k); const d = await t.get(ref(coll, id)); return d.exists ? d.data() : null; },
          async set(coll, id, obj) { buf.set(key(coll, id), JSON.parse(JSON.stringify(obj))); },
          async del(coll, id) { buf.set(key(coll, id), null); },
          async all(coll) {
            const q = await t.get(db.collection(coll)), out = new Map(q.docs.map(d => [d.id, d.data()]));
            for (const [k, v] of buf) { const [c, id] = k.split('\u0000'); if (c === coll) { if (v === null) out.delete(id); else out.set(id, v); } }
            return [...out];
          }
        };
        const res = await fn(s);
        for (const [k, v] of buf) { const [c, id] = k.split('\u0000'); if (v === null) t.delete(ref(c, id)); else t.set(ref(c, id), v); }
        return res;
      });
    }
  };
  return plain;
}
module.exports = { firestoreStore };
