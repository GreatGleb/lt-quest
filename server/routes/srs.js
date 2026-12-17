// SRS (the sheet «SRS»: one row = player × phrase) — 1:1 with loadSrs_ / saveSrs_ of gas/Code.gs.
//   srs/<player id>:<k>  {nick, shards: K, json: JSON STRING of an array of cards}   k = 1…K, the deck of ONE player in
//        shards of ≤ 400 000 bytes (a doc is 1 MiB; one card is ~300 B, ≤ ~1.9 KB in the worst case the checks allow, so a
//        500-card deck is ONE doc in practice and loading it costs 1 read; the worst case needs 3). The array keeps the
//        order of the sheet rows (new phrases appended, an existing one is updated in place); shard 1 says how many shards
//        there are. A card = what loadSrs_ answers (Я2: tg / nt; a card stored with lt / ru is read through norm.js): {tg, lesson_id, next_review, interval, ease, last_result, error_count,
//        review_count, added, last_review, active_ok, hint_count, nt}; the key of a card is tg (the phrase text, per player).
//        Sheet writers (Ф4 mirror): the columns are ник, предложение (cell_ guard on tg / nt), then the card fields in this order.
//   SRS_MAX = 500 cards per REQUEST (the deck may hold more; every request updates what it sends, the rest stays).
const { str } = require('../util');
const N = require('../norm');
const SRS_MAX = 500, SRS_RESULTS = ['ok', 'meh', 'hint', 'bad'], DAY_RE = /^\d{4}-\d{2}-\d{2}$/, SHARD = 400000;
const day = v => { const s = String(v || '').replace(/^'/, ''); return DAY_RE.test(s) ? s : ''; };   // srsDay_
const key = (id, k) => id + ':' + k;

// → the shard docs of a player (array, [] when none); 1 read for a deck that fits one shard
async function loadShards(s, id) {
  const d1 = await s.get('srs', key(id, 1));
  if (!d1) return [];
  const out = [d1];
  for (let k = 2; k <= (Number(d1.shards) || 1); k++) { const d = await s.get('srs', key(id, k)); if (d) out.push(d); }
  return out;
}
const cardsOf = docs => docs.flatMap(d => JSON.parse(d.json).map(N.normCard));   // stored cards may still be `lt`/`ru` (Я2)
async function loadSrs(s, me) { return cardsOf(await loadShards(s, me.id)).filter(c => c.tg && c.next_review); }

// cut the deck into shards by size (order kept)
function split(cards) {
  const parts = [[]];
  let size = 2;
  for (const c of cards) {
    const b = Buffer.byteLength(JSON.stringify(c)) + 1;
    if (size + b > SHARD && parts[parts.length - 1].length) { parts.push([]); size = 2; }
    parts[parts.length - 1].push(c); size += b;
  }
  return parts;
}
// saveSrs_: call inside s.tx; → n = how many cards were taken
async function saveSrs(t, me, cards) {
  const docs = await loadShards(t, me.id), deck = cardsOf(docs);
  const at = new Map(), ntOf = new Map();   // tg → place in deck; ntOf = the translation stored BEFORE this request
  deck.forEach((c, i) => { at.set(c.tg, i); ntOf.set(c.tg, c.nt); });
  let n = 0;
  cards.slice(0, SRS_MAX).forEach(c => {
    c = N.normCard(c);
    const tg = str(c && c.tg, 200), next = day(c && c.next_review);
    if (!tg || !next) return;
    const v = {
      tg, lesson_id: str(c.lesson_id, 40), next_review: next,
      interval: Math.max(1, Math.min(3650, Math.round(Number(c.interval) || 1))),
      ease: Math.max(1.3, Math.min(3, Number(c.ease) || 2.5)),
      last_result: SRS_RESULTS.indexOf(c.last_result) >= 0 ? c.last_result : '',
      error_count: Math.max(0, Math.floor(Number(c.error_count) || 0)), review_count: Math.max(0, Math.floor(Number(c.review_count) || 0)),
      added: day(c.added), last_review: day(c.last_review), active_ok: Math.max(0, Math.floor(Number(c.active_ok) || 0)),
      hint_count: Math.max(0, Math.floor(Number(c.hint_count) || 0)),
      nt: str(c.nt, 300) || ntOf.get(tg) || ''   // an empty nt does not overwrite the stored one
    };
    if (at.has(tg)) deck[at.get(tg)] = v; else { at.set(tg, deck.length); deck.push(v); }
    n++;
  });
  if (!deck.length) return n;
  const parts = split(deck), old = new Map(docs.map((d, i) => [i + 1, d]));
  for (let k = 1; k <= parts.length; k++) {
    const json = JSON.stringify(parts[k - 1]), o = old.get(k);
    if (!o || o.json !== json || o.shards !== parts.length || o.nick !== me.nick) await t.set('srs', key(me.id, k), { nick: me.nick, shards: parts.length, json });
  }
  for (let k = parts.length + 1; k <= docs.length; k++) await t.del('srs', key(me.id, k));
  return n;
}
module.exports = { loadSrs, saveSrs, SRS_MAX, split };   // split: also for tools/convert.js (the same shards as a save makes)
