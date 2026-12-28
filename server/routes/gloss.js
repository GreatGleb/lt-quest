// Word translations of a player's lessons for the dictionary (js/gloss.js): `glosses`. Kept APART from the progress on purpose: the progress
// is sent whole with every save and a request is ≤ 400 000 chars, so translations inside it could one day stop it from being saved.
//   gloss/<player id>  {json}   json = {l: {<lesson id>: {d: day it was read, w: {word as written: translation | [translations]}}
//                               or 0 (no such lesson)}}   (per course, ../course.js)
// The SERVER fills it from the lessons the player has begun, finished or has cards of; the client only reads. So nothing here can touch
// the progress. A lesson that is deleted / hidden later keeps its words (the player has met them). A copy older than FRESH days is read
// again (a corrected translation comes through). Derived data: a lost document fills itself again (except deleted lessons).
const { sha } = require('../util');
const L = require('./lessons'), S = require('./srs');
const MAX = 900000, PER_CALL = 60, FRESH = 30;
const today = () => new Date().toISOString().slice(0, 10);
const old = d => (Date.parse(today()) - Date.parse(d)) / 864e5 >= FRESH;
const parse = d => { try { const x = d && JSON.parse(d.json); return x && x.l && typeof x.l === 'object' ? x : { l: {} }; } catch (e) { return { l: {} }; } };

function wordsOf(lesson) {
  const m = new Map();
  (lesson.sentences || []).forEach(s => Object.entries(s && s.words || {}).forEach(([w, g]) => {
    w = w.trim(); g = String(g == null ? '' : g).trim(); if (!w || !g || w === '__proto__') return;
    const a = m.get(w); if (!a) m.set(w, [g]); else if (!a.includes(g)) a.push(g);
  }));
  return Object.fromEntries([...m].map(([w, a]) => [w, a.length > 1 ? a : a[0]]));
}
// have = the rev the client holds → {rev, same: true}; more = lessons are left, ask again
async function glosses(s, me, have) {
  const [doc, use, cards] = await Promise.all([s.get('gloss', me.id), s.get('use', me.id), S.loadSrs(s, me)]);
  const l = parse(doc).l, own = id => Object.hasOwn(l, id);
  const ids = [...new Set([...(use && use.done || []), ...(use && use.attempts || []), ...cards.map(c => c.lesson_id)])].filter(id => L.LESSON_ID_RE.test(id));
  const want = [...ids.filter(id => !own(id)), ...ids.filter(id => own(id) && l[id] && old(l[id].d))], now = want.slice(0, PER_CALL);
  const got = {};
  await Promise.all(now.map(async id => {
    const r = await L.lessonOrGone(s, id, me);                  // the lesson | 0 = no such lesson | null = not for this player now
    if (r) got[id] = { d: today(), w: wordsOf(r) };
    else if (own(id)) got[id] = { ...l[id], d: today() };       // gone since: its words stay
    else got[id] = r === 0 ? 0 : { d: today(), w: {} };         // hidden: looked at again in FRESH days
  }));
  let json = doc ? doc.json : JSON.stringify({ l }), full = false;
  if (Object.keys(got).length) json = await s.tx(async t => {   // two devices at once: each adds to what is stored now
    const d = await t.get('gloss', me.id), x = parse(d);
    let size = Buffer.byteLength(JSON.stringify(x));
    for (const [id, v] of Object.entries(got)) {
      if (v === 0 && x.l[id]) continue;
      const add = Buffer.byteLength(JSON.stringify(v)) + id.length + 4;
      if (size + add > MAX) { full = true; continue; }          // no room: the word stays without a translation, nothing breaks
      x.l[id] = v; size += add;
    }
    const j = JSON.stringify(x);
    if (!d || d.json !== j) await t.set('gloss', me.id, { json: j });
    return j;
  });
  const out = parse({ json }).l, words = {};
  Object.keys(out).forEach(id => { if (out[id]) words[id] = out[id].w; });
  const rev = sha(JSON.stringify(words)).slice(0, 12), more = !full && want.length > now.length;
  return { rev, ...(have === rev ? { same: true } : { glosses: words }), ...(more ? { more: true } : {}) };
}
module.exports = { glosses, wordsOf };
