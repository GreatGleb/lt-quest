// Reminders: push-info / push-subscribe / push-state / push-off and the hourly send (pushTickAt) — 1:1 with gas/Code.gs
// (pushInfo_, pushSubscribe_, pushState_, pushOff_, pushTickAt_); the time math is in ../push.js.
//   push/<fcm token>  {nick, freq, hour, tz, snap{}, created, updated, sent, next, anchor, rowAt}  ONE device = one doc; the token
//        is the doc id (through the store: escaped) and is a secret — only the device knows it. All times are ms (0 = none):
//        = the columns of the sheet «Пуши» (the mirror shows the time as ISO). `next` is always > 0 → the hourly tick asks
//        `next <= now` (a single-field query, no index to create). nick = the login's nick (guest ''); rowAt = when the doc was
//        appended (= the row order of the sheet: push-info answers `acct` from the LAST row with my nick).
//   quota/pushnew:m:<minute>, quota/pushnew:h:<6 h window> {n}  the new-subscription limits (20 a minute, 300 per 6 hours for
//        all) — tiny global counters, written only when a NEW device subscribes (rare); Ф3 quota docs work the same.
// Every update of a subscription is one transaction; nothing is sent inside one (the tick sends outside, then records the result).
const { fail } = require('../util');
const P = require('../push');

const hasUi = b => typeof b.ui === 'string' && b.ui !== '';
// Я9: the course the device is in (call() sends it with every request) — the push text names its language
const courseOf = b => typeof b.course === 'string' && /^[a-z]{2,3}$/.test(b.course) ? { course: b.course } : {};
async function pushInfo(s, me, b) {
  const out = { ok: true, freqs: P.PUSH_FREQ, mine: null, acct: null };
  if (b && P.PUSH_RE.test(String(b.fcm || ''))) {
    const d = await s.get('push', String(b.fcm));
    if (d) { const p = P.pushParse(String(b.fcm), d); out.mine = { freq: p.freq, hour: p.hour, next: p.next }; }
  }
  if (me) {
    const rows = (await s.query('push', 'nick', '==', me.nick, 500)).map(([, d]) => d);
    let last = null;
    rows.forEach(d => { if (!last || (Number(d.rowAt) || 0) >= (Number(last.rowAt) || 0)) last = d; });
    if (last) out.acct = { freq: P.pushFreq(String(last.freq)), hour: P.pushHour(last.hour) };
  }
  return out;
}
// the limits of NEW subscriptions: fixed windows (minute / 6 h by the server's clock); call inside the transaction
async function newLimit(t, now) {
  const km = 'pushnew:m:' + Math.floor(now / 60000), kh = 'pushnew:h:' + Math.floor(now / 21600000);
  const [dm, dh] = [await t.get('quota', km), await t.get('quota', kh)];
  const m = dm ? Number(dm.n) || 0 : 0, h = dh ? Number(dh.n) || 0 : 0;
  if (m >= P.PUSH_NEW_PER_MIN || h >= P.PUSH_NEW_PER_6H) fail('Сейчас слишком много новых подписок — попробуй ' + (m >= P.PUSH_NEW_PER_MIN ? 'через минуту' : 'позже'), m >= P.PUSH_NEW_PER_MIN ? 'push_busy_min' : 'push_busy_later');
  await t.set('quota', km, { n: m + 1 }); await t.set('quota', kh, { n: h + 1 });
}
// push-subscribe {fcm, freq, hour, tz, snap, old}: on / change; old = the previous token of this device (it changed)
async function pushSubscribe(t, me, b, limit) {
  const fcm = P.pushToken(b.fcm), freq = P.pushFreq(b.freq), hour = P.pushHour(b.hour), snap = P.pushSnap(b.snap);
  const tz = P.pushTz(b.tz || snap.tz), now = Date.now();
  // the previous token of this device: its doc goes away, the count and «sent» move to the new one
  let prev = null;
  if (b.old && b.old !== fcm && P.PUSH_RE.test(String(b.old))) {
    const od = await t.get('push', String(b.old));
    if (od) { prev = P.pushParse(String(b.old), od); await t.del('push', String(b.old)); }
  }
  const cur = await t.get('push', fcm);
  if (cur) prev = P.pushParse(fcm, cur);
  if (!prev && limit !== false) await newLimit(t, now);
  // the count: the old one when freq and hour are the same; a new freq / hour (or a new subscription) → from now
  const same = prev && prev.freq === freq && prev.hour === hour;
  const anchor = same ? (prev.anchor || now) : now, sent = prev ? prev.sent : 0;
  const next = P.pushNext(freq, hour, tz, now, sent, '', anchor);
  const created = prev && prev.created ? prev.created : now;
  // Я4d: `ui` = the interface language of the device (the push text is made in it); not sent = what it was (new: none = ru)
  const ui = hasUi(b) ? P.uiOf(b.ui) : (prev && prev.ui !== 'ru' ? prev.ui : undefined);
  await t.set('push', fcm, Object.assign({ nick: me ? me.nick : '', freq, hour, tz, snap, created, updated: now, sent, next, anchor,
    rowAt: cur ? Number(cur.rowAt) || created : now }, ui ? { ui } : {}, courseOf(b)));
  return { ok: true, next, freq, hour };
}
// push-state {fcm, snap}: a fresh snapshot (at login / after a lesson); nick = by login (logged out → erased)
async function pushState(t, me, b) {
  const fcm = P.pushToken(b.fcm), d = await t.get('push', fcm);
  if (!d) return { ok: false, missing: true };
  const p = P.pushParse(fcm, d), snap = P.pushSnap(b.snap), tz = P.pushTz(b.snap && b.snap.tz || p.tz), now = Date.now();
  const next = P.pushNext(p.freq, p.hour, tz, now, p.sent, '', p.anchor);
  await t.set('push', fcm, Object.assign({}, d, { nick: me ? me.nick : '', tz, snap, updated: now, next }, hasUi(b) ? { ui: P.uiOf(b.ui) } : {}, courseOf(b)));
  return { ok: true, next, freq: p.freq, hour: p.hour };
}
async function pushOff(t, b) { await t.del('push', P.pushToken(b.fcm)); return { ok: true }; }

// pushTickAt_: now = «now» (ms; tests put their own). send(fcm, data) → Promise, rejects with an FCM error (err.code, err.message).
// 1) who is due (query next <= now): «don't send» (quiet hours) → a new `next` at once (own tx per doc); the rest → to send
// 2) send in batches of 50, outside any tx   3) record: every doc is read AGAIN in its tx (it may be gone or changed meanwhile).
// Not 1:1: Code.gs took the first 500 ROWS; here the 500 most overdue (query order) — the same in practice, the rest waits an hour.
async function pushTickAt(store, now, send, log) {
  log = log || (() => {});
  const out = { ok: true, sent: 0, waited: 0, deleted: 0, retry: 0, rows: [] };
  const todo = [], seen = new Set();
  for (;;) {
    const lim = seen.size + P.PUSH_TICK_MAX, docs = await store.query('push', 'next', '<=', now, lim);
    const fresh = docs.filter(([id]) => !seen.has(id));
    for (const [id] of fresh) {
      if (todo.length >= P.PUSH_TICK_MAX) break;
      seen.add(id);
      const d = await store.tx(async t => {
        const doc = await t.get('push', id);
        if (!doc) return null;
        const p = P.pushParse(id, doc);
        if (!p.fcm || p.next > now) return null;
        const d = P.pushDecide(p, now);
        // a doc to SEND is CLAIMED at once: next = now + 50 min (= the retry time of a failed send), so a second tick running at the
        // same time (Scheduler delivers at least once, «Run now», two instances) finds next > now and skips it. Phase 3 replaces the
        // claim by the real result; a crash in between → the same as a failed send: tried again after 50 min
        await t.set('push', id, Object.assign({}, doc, { next: d.msg ? now + P.PUSH_RETRY : d.next }));
        return d;
      });
      if (!d) continue;
      if (d.msg) todo.push(d); else { out.waited++; out.rows.push({ fcm: d.fcm, act: d.act, freq: d.freq }); }
    }
    if (!fresh.length || docs.length < lim || todo.length >= P.PUSH_TICK_MAX) break;
  }
  if (!todo.length) return out;
  let gone = 0;
  for (let i = 0; i < todo.length; i += P.PUSH_BATCH) {
    const part = todo.slice(i, i + P.PUSH_BATCH);
    await Promise.all(part.map(async d => {
      let err = null;
      try { await send(d.fcm, d.msg.data); } catch (e) { err = e || new Error('network'); }
      const x = P.pushResult(err); d.res = x[0]; d.why = x[1];
    }));
    // the whole batch (≥ 3) says «token is dead»: more likely a wrong key / project than everybody unsubscribed → do not delete.
    // Only proven rows are kept (there was a successful «sent» before): junk that never got a push is deleted, not piled up
    const dead = d => d.res === 'gone' || d.res === 'bad', keep = d => d.res === 'gone' && d.sent > 0;
    if (part.length >= 3 && part.every(dead)) part.filter(keep).forEach(d => { d.res = 'retry'; d.why += ' (пачка)'; });
    gone += part.filter(dead).length;
  }
  if (todo.length >= 3 && gone === todo.length) todo.filter(d => d.res === 'gone' && d.sent > 0).forEach(d => { d.res = 'retry'; d.why += ' (весь тик)'; });
  if (todo.some(d => / \((пачка|весь тик)\)$/.test(d.why))) log('🔔 FCM: все ответы «токен мёртв» — подписки не удалены. Проверь проект / права сервисного аккаунта (SENDER_ID_MISMATCH?)');
  todo.forEach(d => log('🔔 …' + d.fcm.slice(-6) + ' ' + d.res + ' ' + d.why));   // the end of the token (6 chars), never the whole one
  for (const d of todo) {
    await store.tx(async t => {
      const doc = await t.get('push', d.fcm);
      if (!doc) return { skip: true };               // unsubscribed while we sent
      const p = P.pushParse(d.fcm, doc), f = P.pushFreqNow(p, P.tzDay(now, p.tz));
      if (d.res === 'gone' || d.res === 'bad') { await t.del('push', d.fcm); return { f, del: true }; }
      let sent = p.sent, next;
      if (d.res === 'sent') { sent = now; next = P.pushNext(f, p.hour, p.tz, now, now, '', p.anchor); }
      else if (d.res === 'skip') next = P.pushNext(f, p.hour, p.tz, now, p.sent, '', p.anchor);
      else next = now + P.PUSH_RETRY;
      await t.set('push', d.fcm, Object.assign({}, doc, { sent, next }));
      return { f };
    }).then(r => {
      if (r.skip) return;
      out.rows.push({ fcm: d.fcm, act: d.res, freq: r.f });
      if (r.del) out.deleted++; else if (d.res === 'sent') out.sent++; else if (d.res !== 'skip') out.retry++;
    });
  }
  return out;
}
module.exports = { pushInfo, pushSubscribe, pushState, pushOff, pushTickAt };
