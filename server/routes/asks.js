// request / decline / my-requests — 1:1 with saveRequest_ / saveDecline_ / myRequests_ of gas/Code.gs (sheets «Запросы», «Отказы»).
// Without login too: a guest writes as «гость·<code>». The day's limits (Code.gs: script-cache counters) are per UTC day:
//   quota/<kind>:<nick lower case>:<UTC day>  {n}   kind rq (10 requests a day) | dc (5 declines a day). Like in Code.gs the
//        counter is taken BEFORE the «empty» check (an empty answer still counts) → that error is RETURNED, not thrown.
//   requests/<seq>   the sheet «Запросы»  {at ISO, nick, type, volume, how, payBook, payMonth, perDay, comment, from,
//        kind 'аккаунт'|'гость'} RAW (the sheet writer adds the cell_ guard «'» and the one in front of the date)
//   declines/<seq>   the sheet «Отказы»   {at ISO, nick, why («; »-joined), better, from (text), device, kind}
//   reqmine/<nick>   {items: [last 50 answers of my-requests, newest first]} — exactly what my-requests returns (cell_ quirks
//        of Code.gs included), so it costs 1 read instead of a scan of all requests
// The summary sheets («Запросы — итоги», «Отказы — итоги») are counted by the mirror (Ф4) from requests / declines.
const { str, fail, failAns, seqId } = require('../util');
const REQ_FIELDS = ['type', 'volume', 'how', 'payBook', 'payMonth', 'perDay'], REQ_PER_DAY = 10;
const DECLINE_OPTIONS = ['Не понял, как это сделать', 'Сохраню потом сам', 'Уже есть закладка', 'Не буду сюда возвращаться', 'Игра не понравилась', 'Другое'];
const DECLINE_PER_DAY = 5;
const cell = v => typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
const FROM = { first: 'после первого урока', left: 'вернулся посреди урока', profile: 'из профиля', again: 'повторный вопрос' };

function requestNick(me, guest) {
  if (me) return me.nick;
  const g = String(guest || '').toLowerCase().replace(/[^0-9a-z]/g, '').slice(0, 8);
  if (g.length < 4) fail('нет кода гостя', 'guest_code');
  return 'гость·' + g;
}
// takes one from the day's limit; → null, or the error to return (nothing is written then)
async function take(t, kind, nick, max, text, code) {
  const key = kind + ':' + nick.toLowerCase() + ':' + new Date().toISOString().slice(0, 10), d = await t.get('quota', key), n = d ? Number(d.n) || 0 : 0;
  if (n >= max) return failAns(text, code, { n: max });
  await t.set('quota', key, { n: n + 1 });
  return null;
}
async function saveRequest(t, me, b) {
  const nick = requestNick(me, b.guest);
  const over = await take(t, 'rq', nick, REQ_PER_DAY, 'лимит: не больше ' + REQ_PER_DAY + ' запросов в день', 'limit_requests');
  if (over) return over;
  const vals = REQ_FIELDS.map(f => str(b[f], 60));
  if (!vals.some(Boolean) && !str(b.comment, 1)) return failAns('пустой запрос', 'empty_request');   // the counter stays taken
  const at = new Date().toISOString(), comment = str(b.comment, 1000), from = str(b.from, 40);
  const row = { at, nick }; REQ_FIELDS.forEach((f, i) => { row[f] = vals[i]; });
  await t.set('requests', seqId(), Object.assign(row, { comment, from, kind: me ? 'аккаунт' : 'гость' }));
  const mine = await t.get('reqmine', nick), items = mine && Array.isArray(mine.items) ? mine.items : [];
  const out = { date: at }; REQ_FIELDS.forEach((f, i) => { out[f] = String(cell(vals[i])); });
  out.comment = String(cell(comment)).replace(/^'/, ''); out.from = String(cell(from));
  items.unshift(out);
  await t.set('reqmine', nick, { items: items.slice(0, 50) });
  return { ok: true, nick };
}
async function myRequests(s, me, guest) {
  const d = await s.get('reqmine', requestNick(me, guest));
  return d && Array.isArray(d.items) ? d.items : [];
}
async function saveDecline(t, me, b) {
  const nick = requestNick(me, b.guest);
  const over = await take(t, 'dc', nick, DECLINE_PER_DAY, 'лимит: не больше ' + DECLINE_PER_DAY + ' ответов в день', 'limit_declines');
  if (over) return over;
  const why = (Array.isArray(b.why) ? b.why : []).map(x => String(x)).filter(x => DECLINE_OPTIONS.indexOf(x) >= 0);
  const better = str(b.better, 1000);
  if (!why.length && !better) return failAns('пустой ответ', 'empty_answer');   // the counter stays taken
  const from = Object.hasOwn(FROM, b.from) ? FROM[b.from] : '';
  const device = ['android', 'ios', 'pc', 'inapp', 'firefox', 'macsafari'].indexOf(b.device) >= 0 ? b.device : '';
  await t.set('declines', seqId(), { at: new Date().toISOString(), nick, why: why.join('; '), better, from, device, kind: me ? 'аккаунт' : 'гость' });
  return { ok: true };
}
module.exports = { saveRequest, myRequests, saveDecline };
