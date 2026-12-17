// Ф5: the export of the Google Sheet (exportAll() of gas/Code.gs: {exportedAt, sheets: {name: rows[][] with the header row}}) → the
// documents of the new server. PURE and DETERMINISTIC: no clock, no randomness, no network — the same export gives byte-identical
// documents, so a second import writes nothing (tools/sync.js compares content hashes). Order that the sheet kept by ROW POSITION is
// kept by fields the server sorts on (ids / `created` / `rowAt`) — see the notes at each collection.
//   convert(json)            → Map<collection, Map<id, doc>>   (ids are RAW: the store escapes them)
//   convertWithReport(json)  → {docs, report}  report = counters of oddities (counts only, never values): skipped, bumped, …
// What becomes what (collection = the layout in the headers of routes/*.js):
//   _auth + Игроки      → users/<id>        id = nick in lower case; counters from Игроки; `created` = «Зарегистрирован» (made strictly
//                                           growing in the ROW order of Игроки: that order is the tie-break of the leaderboard)
//   _tokens             → tokens/<token>    + expires = created + 90 days (TTL, see routes/auth.js)
//   _data p: s: l: r:   → progress/<id> {json}, play/<id> {session, input}, rids/<id> {list}
//   Прогресс            → phrases/<id> {nick, n, json}
//   SRS                 → srs/<id>:<k> shards (the same split() as a save makes; lt / ru WITHOUT the sheet's «'»)
//   Уроки + _lessons    → lessonIdx/c0001… (the same ≤ 700 KB chunking as the server) + lessons/<id> {data, chunk, …}
//   _deleted            → deleted/d0001…
//   _use                → use/<id> {attempts, done}
//   Игры, Отчёты        → games/<seq>, reports/<seq>        seq = see seqIds(): running maximum of `at` + position → oldest first
//   Отчёты за день      → dayreports/<id>:<day>             `created` = `at` = the day, made strictly growing in row order
//   Запросы, Отказы     → requests/<seq>, declines/<seq>;   reqmine/<nick> = what my-requests answers (the last 50, newest first)
//   Пуши                → push/<fcm>                        times in ms; rowAt = created, made strictly growing in row order
// NOT built: quota, lcount (Code.gs kept them in CacheService only), the summary sheets («… — итоги»: the mirror counts them).
// A text cell that Sheets may have turned into a number (a nick «0123» → 123, an all-digit pack name, a hash) is read with String().
const { cleanDoc } = require('../store/common');
const { split } = require('../routes/srs');
const P = require('../push');
const { TOKEN_DAYS } = require('../routes/auth');

const MAX_BLOB = 900000, MAX_CHUNK = 700000, DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const S = v => v == null ? '' : String(v);
const unq = v => S(v).replace(/^'/, '');                    // a leading «'» (the text marker of the sheet)
const ung = v => S(v).replace(/^'(?=[=+\-@])/, '');         // the formula guard of cell_ only: «'=x» → «=x»
const plain = v => unq(v).trim();
const num = v => Number(v) || 0;
const cell = v => typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
const bytes = v => Buffer.byteLength(JSON.stringify(v));
const isoOf = v => { const s = S(v); const d = new Date(unq(s)); return s && !isNaN(d) ? d.toISOString() : unq(s); };
const msOf = v => { const x = new Date(plain(v)).getTime(); return isNaN(x) ? 0 : x; };
const emptyRow = r => !r || r.every(x => x === '' || x == null);

// seq ids of an appended sheet: all() lists ids in BYTE order and the new server's ids start with the UTC time (util.seqId) → the id =
// the running maximum of the `at` strings so far + «-i» + the row position: row order is kept even when a clock went backwards
function seqIds(ats) {
  let max = '';
  return ats.map((a, i) => { if (a > max) max = a; return max + '-i' + String(i + 1).padStart(6, '0'); });
}
// strictly growing ms values in row order: [ms | 0] → [ms] (a smaller / equal / unknown value becomes previous + 1)
function growing(values, report, key) {
  let prev = 0;
  return values.map(v => { let m = v; if (!(m > prev)) { m = prev + 1; if (prev) report[key] = (report[key] || 0) + 1; } prev = m; return m; });
}

function convertWithReport(json) {
  const sheets = (json && json.sheets) || {}, report = {};
  const bump = (k, n) => { report[k] = (report[k] || 0) + (n === undefined ? 1 : n); };
  const out = new Map();
  const put = (coll, id, doc) => {
    id = S(id);
    if (!id) { bump('skipped: empty id in ' + coll); return; }
    try { cleanDoc(doc); } catch (e) { bump('skipped: ' + coll + ' (' + e.message + ')'); return; }
    if (!out.has(coll)) out.set(coll, new Map());
    if (out.get(coll).has(id)) { bump('duplicate id kept first: ' + coll); return; }
    out.get(coll).set(id, doc);
  };
  const rows = name => (sheets[name] || []).slice(1).map(r => Array.isArray(r) ? r : []);
  const live = name => rows(name).filter(r => !emptyRow(r));

  // ---------- blobs (_data) ----------
  const blobOf = r => {   // decode_ of Code.gs
    const b = r.slice(1).map(S).filter(s => s.startsWith('~')).map(s => s.slice(1)).join('');
    if (!b) return null;
    return JSON.parse(Buffer.from(b, 'base64').toString('utf8'));
  };
  const data = new Map();
  rows('_data').forEach(r => {
    const key = S(r[0]);
    if (!key || data.has(key)) return;   // findRow_: the first row wins
    try { data.set(key, blobOf(r)); } catch (e) { bump('skipped: _data blob is not JSON'); }
  });

  // ---------- users ----------
  const auth = new Map();   // id → _auth row (the first)
  rows('_auth').forEach(r => { const id = S(r[0]); if (id && !auth.has(id)) auth.set(id, r); });
  const players = new Map();   // nick → Игроки row (findRow_: the first)
  const playerRows = rows('Игроки').filter(r => S(r[0]));
  playerRows.forEach(r => { if (!players.has(S(r[0]))) players.set(S(r[0]), r); });
  const nickOf = new Map();   // id → nick
  const userList = [];        // {id, nick, a: _auth row | null, p: Игроки row | null, created ms}
  const seenId = new Set();
  const add = (id, nick, a, p, created) => {
    if (seenId.has(id)) { bump('skipped: two players with one id'); return; }
    seenId.add(id); nickOf.set(id, nick); userList.push({ id, nick, a, p, created });
  };
  playerRows.forEach(r => {
    const nick = S(r[0]);
    if (players.get(nick) !== r) { bump('skipped: Игроки row with a repeated nick'); return; }
    const a = [...auth.values()].find(x => S(x[1]) === nick) || null;   // Code.gs looks the player up by nick, the account by id
    if (!a) bump('player without an account (_auth)');
    add(a ? S(a[0]) : nick.toLowerCase(), nick, a, r, msOf(r[6]) || (a ? msOf(a[4]) : 0));
  });
  auth.forEach((a, id) => { if (!seenId.has(id)) { bump('account without a row in Игроки'); add(id, S(a[1]), a, null, msOf(a[4])); } });
  const created = growing(userList.map(u => u.created), report, 'users: created made strictly growing');
  userList.forEach((u, i) => {
    const p = u.p, a = u.a;
    put('users', u.id, {
      nick: u.nick, salt: a ? S(a[2]) : '', hash: a ? S(a[3]) : '', created: new Date(created[i]).toISOString(),
      fails: a ? num(a[5]) : 0, lockUntil: a ? num(a[6]) : 0,
      xp: p ? num(p[1]) : 0, games: p ? num(p[2]) : 0, acc: p && p[3] !== '' && p[3] != null ? Number(p[3]) : null,
      mastered: p ? num(p[4]) : 0, last: p && p[5] ? isoOf(p[5]) : ''
    });
  });
  const idOfNick = nick => { const u = userList.find(x => x.nick === nick); return u ? u.id : S(nick).toLowerCase(); };

  // ---------- tokens ----------
  rows('_tokens').filter(r => S(r[0])).forEach(r => {
    const at = isoOf(r[3]), d = new Date(at);
    const doc = { id: S(r[1]), nick: S(r[2]), created: at };
    if (at && !isNaN(d)) doc.expires = new Date(d.getTime() + TOKEN_DAYS * 86400000).toISOString();
    put('tokens', S(r[0]), doc);
  });

  // ---------- progress / play / rids ----------
  const play = new Map();
  data.forEach((v, key) => {
    const m = /^([psrl]):(.+)$/.exec(key);
    if (!m) { bump('_data key of an unknown kind'); return; }
    const id = m[2];
    if (v === null || v === undefined) return;
    if (m[1] === 'p') {
      const json = JSON.stringify(v);
      if (Buffer.byteLength(json) > MAX_BLOB) { bump('skipped: progress over 900 KB'); return; }
      put('progress', id, { json });
    } else if (m[1] === 'r') {
      if (Array.isArray(v) && v.length) put('rids', id, { list: v.map(String).slice(-50) });
    } else {
      const d = play.get(id) || { session: null, input: '' };
      if (m[1] === 's') { const j = JSON.stringify(v); if (v && j !== 'null') d.session = j; }
      else d.input = S(v).slice(0, 50000);
      play.set(id, d);
    }
  });
  play.forEach((d, id) => {
    if (!d.session && !d.input) return;
    if (Buffer.byteLength(d.session || '') + Buffer.byteLength(d.input) > MAX_BLOB) { bump('skipped: session over 900 KB'); return; }
    put('play', id, d);
  });

  // ---------- phrases (Прогресс) ----------
  const ph = new Map();
  live('Прогресс').filter(r => S(r[0])).forEach(r => {
    const id = idOfNick(S(r[0]));
    if (!ph.has(id)) ph.set(id, { nick: nickOf.get(id) || S(r[0]), rows: [] });
    ph.get(id).rows.push([ung(r[1]), ung(r[2]), num(r[3]), num(r[4]), num(r[5]), S(r[6]), S(r[7])]);
  });
  ph.forEach((v, id) => {
    const json = JSON.stringify(v.rows);
    if (Buffer.byteLength(json) > MAX_BLOB) { bump('skipped: phrases over 900 KB'); return; }
    put('phrases', id, { nick: v.nick, n: v.rows.length, json });
  });

  // ---------- SRS ----------
  const decks = new Map();
  live('SRS').forEach(r => {   // loadSrs_ of Code.gs: the player by lower case, a card needs lt and a valid next_review
    const day = v => { const s = unq(v); return DAY_RE.test(s) ? s : ''; };
    if (!S(r[1])) { bump('SRS row without a phrase'); return; }
    if (!day(r[3])) { bump('SRS row without a valid next_review'); return; }
    const id = S(r[0]).toLowerCase();
    if (!decks.has(id)) decks.set(id, { nick: nickOf.get(id) || S(r[0]), cards: [] });
    decks.get(id).cards.push({ lt: unq(r[1]), lesson_id: S(r[2]), next_review: day(r[3]), interval: Number(r[4]) || 1, ease: Number(r[5]) || 2.5,
      last_result: S(r[6]), error_count: Number(r[7]) || 0, review_count: Number(r[8]) || 0, added: day(r[9]), last_review: day(r[10]),
      active_ok: Number(r[11]) || 0, hint_count: Number(r[12]) || 0, ru: unq(r[13] || '') });
  });
  decks.forEach((d, id) => {
    const parts = split(d.cards);
    parts.forEach((cards, k) => put('srs', id + ':' + (k + 1), { nick: d.nick, shards: parts.length, json: JSON.stringify(cards) }));
  });

  // ---------- lessons ----------
  const blobs = new Map();   // _lessons: id → lesson
  rows('_lessons').forEach(r => { const id = S(r[0]); if (!id || blobs.has(id)) return; try { const l = blobOf(r); if (l) blobs.set(id, l); } catch (e) { bump('skipped: _lessons blob is not JSON'); } });
  const chunks = [];   // {id, items, bytes}: the chunking of loadIdx / idx.push in routes/lessons.js
  const lessonDocs = [];
  rows('Уроки').filter(r => S(r[0])).forEach(r => {
    const id = S(r[0]);
    // Code.gs makes lesson ids without a collision check (time + 1–2 random characters): two rows with one id are possible. Both stay in
    // the index (`lessons` lists both rows, as Code.gs does); the lesson document is one (the blob is one; access / author of the FIRST row)
    const again = lessonDocs.some(x => x.id === id);
    if (again) bump('duplicate lesson id in Уроки (both index entries kept, one lessons/ document)');
    const author = S(r[5]);
    const e = { id, emoji: cell(unq(r[1])), pack: cell(unq(r[2])), level: S(r[3]), score: Number(r[4]), author, authorId: author.toLowerCase(),
      count: Number(r[6]), created: r[7] ? isoOf(r[7]) : '', plays: Number(r[8]) || 0, story: S(r[11]) === 'история',
      access: unq(r[12]) === 'личный' ? 'private' : 'public', chTitle: cell(unq(r[13])), kn: unq(r[14]), declared: S(r[15]), base: cell(unq(r[16])),
      hash: S(r[10]), course: 'lt', ntLang: 'ru' };
    const b = bytes(e) + 1;
    let c = chunks[chunks.length - 1];
    if (!c || c.bytes + b > MAX_CHUNK) { c = { id: 'c' + String(chunks.length + 1).padStart(4, '0'), items: [], bytes: 2 }; chunks.push(c); }
    c.items.push(e); c.bytes += b;
    if (!again) lessonDocs.push({ id, e, chunk: c.id });
  });
  chunks.forEach(c => put('lessonIdx', c.id, { items: c.items }));
  lessonDocs.forEach(({ id, e, chunk }) => {
    if (!blobs.has(id)) { bump('lesson row without a blob (not in lessons/)'); return; }
    put('lessons', id, { authorId: e.authorId, access: e.access, chunk, course: 'lt', ntLang: 'ru', data: JSON.stringify(blobs.get(id)) });
  });
  blobs.forEach((_, id) => { if (!lessonDocs.some(x => x.id === id)) bump('lesson blob without a row (not imported)'); });

  // ---------- deleted lessons ----------
  const dels = new Map();
  rows('_deleted').filter(r => S(r[0])).forEach(r => dels.set(S(r[0]), { author: cell(unq(r[1])), title: cell(unq(r[2])), when: isoOf(r[3]), by: cell(unq(r[4])) }));
  const dch = [];
  dels.forEach((rec, id) => {
    let c = dch[dch.length - 1];
    if (!c || bytes(c.items) + bytes(rec) + 40 > MAX_CHUNK) { c = { id: 'd' + String(dch.length + 1).padStart(4, '0'), items: {} }; dch.push(c); }
    c.items[id] = rec;
  });
  dch.forEach(c => put('deleted', c.id, { items: c.items }));

  // ---------- _use ----------
  const ids = v => S(v).split(',').filter(Boolean);
  rows('_use').filter(r => S(r[0])).forEach(r => { const attempts = ids(r[1]), done = ids(r[2]); if (attempts.length || done.length) put('use', S(r[0]), { attempts, done }); });

  // ---------- history: games, reports, day reports ----------
  const dated = (name, mk) => { const rs = live(name); const sid = seqIds(rs.map(r => unq(r[0]))); rs.forEach((r, i) => put(name === 'Игры' ? 'games' : name === 'Отчёты' ? 'reports' : name === 'Запросы' ? 'requests' : 'declines', sid[i], mk(r))); };
  dated('Игры', r => ({ at: unq(r[0]), nick: ung(r[1]), userId: ung(r[1]).toLowerCase(), pack: ung(r[2]), level: S(r[3]), acc: num(r[4]), correct: num(r[5]),
    answered: num(r[6]), mins: num(r[7]), weak: ung(r[8]) }));
  dated('Отчёты', r => ({ at: unq(r[0]), nick: ung(r[1]), userId: ung(r[1]).toLowerCase(), pack: ung(r[2]), text: ung(r[3]) }));
  const dr = live('Отчёты за день').filter(r => S(r[0]));
  const dms = growing(dr.map(r => { const t = Date.parse(unq(r[0]) + 'T00:00:00.000Z'); return isNaN(t) ? 0 : t; }), report, 'dayreports: created made strictly growing');
  dr.forEach((r, i) => {
    const day = unq(r[0]), key = S(r[8]), userId = key.includes('|') ? key.split('|')[0] : ung(r[1]).toLowerCase(), at = new Date(dms[i]).toISOString();
    put('dayreports', userId + ':' + day, { key, day, nick: ung(r[1]), userId, lessons: num(r[2]), pct: num(r[3]), mins: num(r[4]), xp: num(r[5]), sent: S(r[6]),
      text: ung(r[7]), created: at, at });
  });

  // ---------- requests, declines, reqmine ----------
  dated('Запросы', r => ({ at: unq(r[0]), nick: ung(r[1]), type: ung(r[2]), volume: ung(r[3]), how: ung(r[4]), payBook: ung(r[5]), payMonth: ung(r[6]),
    perDay: ung(r[7]), comment: ung(r[8]), from: ung(r[9]), kind: S(r[10]) }));
  dated('Отказы', r => ({ at: unq(r[0]), nick: ung(r[1]), why: S(r[2]), better: ung(r[3]), from: S(r[4]), device: S(r[5]), kind: S(r[6]) }));
  const mine = new Map();
  live('Запросы').forEach(r => {   // myRequests_ of Code.gs, row by row (no stripping of «'» but the date and the comment, as there)
    const nick = unq(r[1]);
    if (!nick) return;
    if (!mine.has(nick)) mine.set(nick, []);
    mine.get(nick).push({ date: unq(r[0]), type: S(r[2]), volume: S(r[3]), how: S(r[4]), payBook: S(r[5]), payMonth: S(r[6]), perDay: S(r[7]),
      comment: unq(r[8]), from: S(r[9]) });
  });
  mine.forEach((items, nick) => put('reqmine', nick, { items: items.reverse().slice(0, 50) }));

  // ---------- push ----------
  const pr = live('Пуши').filter(r => plain(r[0]));
  const rowAt = growing(pr.map(r => msOf(r[6])), report, 'push: rowAt made strictly growing');
  pr.forEach((r, i) => {
    let snap = {};
    try { snap = JSON.parse(plain(r[5]) || '{}') || {}; } catch (e) { bump('push: snapshot is not JSON'); }
    put('push', plain(r[0]), { nick: plain(r[1]), freq: P.pushFreq(S(r[2])), hour: P.pushHour(r[3]), tz: P.pushTz(S(r[4])), snap,
      created: msOf(r[6]), updated: msOf(r[7]), sent: msOf(r[8]), next: msOf(r[9]), anchor: msOf(r[10]) || msOf(r[6]), rowAt: rowAt[i] });
  });

  // numeric nicks: an all-digit nick cell that Sheets typed as a number (the leading zeros of «0123» are lost there) — count only
  const numericNick = [['_auth', 0], ['_auth', 1], ['_tokens', 1], ['_tokens', 2], ['Игроки', 0], ['SRS', 0], ['Игры', 1], ['Отчёты', 1], ['Прогресс', 0], ['Отчёты за день', 1], ['Запросы', 1], ['Отказы', 1], ['Пуши', 1]]
    .reduce((n, [sh, c]) => n + rows(sh).filter(r => typeof r[c] === 'number').length, 0);
  if (numericNick) bump('nick cells stored as a NUMBER (leading zeros may be lost)', numericNick);
  return { docs: out, report };
}
const convert = json => convertWithReport(json).docs;
module.exports = { convert, convertWithReport, seqIds };
