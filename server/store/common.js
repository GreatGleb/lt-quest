// What both stores share, so that the in-memory one is as strict as Firestore and tests catch the same mistakes.
const MAX_DOC = 1000000;   // Firestore: 1 MiB per document (a little spare for field names)
// Document ids come from outside (nicks, lesson ids, phrases). «/» would open a subcollection, «.», «..» and «__x__» are
// forbidden → escaped with %; ordinary ids stay as they are.
function encId(id) {
  id = String(id == null ? '' : id);
  if (!id) throw new Error('store: empty id');
  let e = id.replace(/%/g, '%25').replace(/\//g, '%2F');
  if (e === '.' || e === '..') e = e.replace(/\./g, '%2E');
  if (/^__[^]*__$/.test(e)) e = '%5F' + e.slice(1);
  if (Buffer.byteLength(e) > 1500) throw new Error('store: id too long');
  return e;
}
const decId = e => decodeURIComponent(e);
// path of a subcollection: sub('users', id, 'courses'). Never glue an id into a path by hand
const sub = (coll, id, name) => coll + '/' + encId(id) + '/' + name;
function checkColl(coll) {
  const p = String(coll).split('/');
  if (p.length % 2 === 0 || p.some(x => !x || x === '.' || x === '..' || /^__[^]*__$/.test(x))) throw new Error('store: bad collection ' + coll);
  return coll;
}
// a plain copy of a document; throws on what Firestore refuses: arrays directly inside arrays, too big
function cleanDoc(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('store: a document must be an object');
  const json = JSON.stringify(obj);
  if (Buffer.byteLength(json) > MAX_DOC) throw new Error('store: document too big');
  const out = JSON.parse(json);
  (function walk(v, inArr) {
    if (Array.isArray(v)) { if (inArr) throw new Error('store: nested array'); v.forEach(x => walk(x, true)); }
    else if (v && typeof v === 'object') Object.values(v).forEach(x => walk(x, false));
  })(out, false);
  return out;
}
// Fields that Firestore must hold as a Timestamp (the TTL policy of tokens looks at `expires`): the store interface keeps ISO strings
// (cleanDoc is JSON), the Firestore store converts at the border: toWire(doc) → a Date for the SDK, fromWire(doc) → back to ISO.
const TS_FIELDS = ['expires'];
const toWire = doc => { const o = Object.assign({}, doc); TS_FIELDS.forEach(f => { if (typeof o[f] === 'string' && !isNaN(Date.parse(o[f]))) o[f] = new Date(o[f]); }); return o; };
const fromWire = doc => { const o = Object.assign({}, doc); TS_FIELDS.forEach(f => { const v = o[f]; if (v && typeof v.toDate === 'function') o[f] = v.toDate().toISOString(); else if (v instanceof Date) o[f] = v.toISOString(); }); return o; };
const byId = (a, b) => Buffer.compare(Buffer.from(a[0]), Buffer.from(b[0]));   // Firestore's order of all()
// The store handed to a transaction: writes wait in a buffer (Firestore wants all reads first; a throw = nothing is
// written), reads see them. get0(coll, id) / all0(coll) read the base; ids in the buffer are encoded.
function txStore(get0, all0) {
  const buf = new Map();   // coll → Map(encoded id → object | null = deleted)
  const b = coll => { checkColl(coll); if (!buf.has(coll)) buf.set(coll, new Map()); return buf.get(coll); };
  const copy = v => v == null ? null : JSON.parse(JSON.stringify(v));
  const s = {
    async get(coll, id) { const m = b(coll), e = encId(id); return m.has(e) ? copy(m.get(e)) : get0(coll, id); },
    async set(coll, id, obj) { b(coll).set(encId(id), cleanDoc(obj)); },
    async del(coll, id) { b(coll).set(encId(id), null); },
    async all(coll) {
      const m = b(coll), out = new Map((await all0(coll)).map(([id, v]) => [encId(id), v]));
      m.forEach((v, e) => { if (v === null) out.delete(e); else out.set(e, copy(v)); });
      return [...out].sort(byId).map(([e, v]) => [decId(e), v]);
    }
  };
  return { s, writes: () => [...buf].flatMap(([coll, m]) => [...m].map(([e, v]) => [coll, e, v])) };
}
// query(coll, field, op, value, limit): documents whose top-level `field` has the type of `value` (number | string) and satisfies
// op (< <= == >= >), ordered by that field and then by id (Firestore: orderBy(field) + the document name; an equality query is
// ordered by id only). Same on both stores; a single-field query needs no composite index.
const QUERY_OPS = { '<': (a, b) => a < b, '<=': (a, b) => a <= b, '==': (a, b) => a === b, '>=': (a, b) => a >= b, '>': (a, b) => a > b };
function checkQuery(field, op, value, limit) {
  if (!Object.hasOwn(QUERY_OPS, op)) throw new Error('store: bad operator ' + op);
  if (!field || /[.\/]/.test(field)) throw new Error('store: bad field ' + field);
  if (typeof value !== 'number' && typeof value !== 'string') throw new Error('store: bad query value');
  if (!(limit >= 1 && limit <= 10000)) throw new Error('store: bad limit');
}
module.exports = { toWire, fromWire, TS_FIELDS, QUERY_OPS, checkQuery, encId, decId, sub, checkColl, cleanDoc, txStore, byId };
