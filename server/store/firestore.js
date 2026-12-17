// Firestore store (production). Interface, id escaping and limits — see store/mem.js and store/common.js.
// fn of tx() may run again when two requests collide: no side effects in it besides the store.
const { encId, decId, checkColl, cleanDoc, txStore, checkQuery, toWire, fromWire } = require('./common');
function firestoreStore(db) {
  const col = coll => db.collection(checkColl(coll)), ref = (coll, id) => col(coll).doc(encId(id));
  const one = d => d.exists ? fromWire(d.data()) : null, many = q => q.docs.map(d => [decId(d.id), fromWire(d.data())]);
  return {
    async get(coll, id) { return one(await ref(coll, id).get()); },
    async set(coll, id, obj) { await ref(coll, id).set(toWire(cleanDoc(obj))); },
    async del(coll, id) { await ref(coll, id).delete(); },
    async all(coll) { return many(await col(coll).get()); },
    async query(coll, field, op, value, limit) {
      checkQuery(field, op, value, limit);
      let q = col(coll).where(field, op, value);
      if (op !== '==') q = q.orderBy(field);
      return many(await q.limit(limit).get());
    },
    tx(fn) {
      return db.runTransaction(async t => {
        const x = txStore(async (coll, id) => one(await t.get(ref(coll, id))), async coll => many(await t.get(col(coll))));
        const res = await fn(x.s);
        x.writes().forEach(([coll, e, v]) => { const r = col(coll).doc(e); if (v === null) t.delete(r); else t.set(r, toWire(v)); });
        return res;
      });
    }
  };
}
module.exports = { firestoreStore };
