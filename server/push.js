// Reminders (push) — the pure part: time math, texts, decisions, results. 1:1 with gas/Code.gs (pushNext_, pushSnap_, pushText_,
// pushFreqNow_, pushDecide_, pushResult_): the functions below are COPIED, only «_» of the names is dropped. No store here.
const { str, fail } = require('./util');
const { pt, uiOf } = require('./i18n');
const { langVars } = require('./langs');
// Я9: the course of a subscription (the one that was current when the device last sent its state; old docs: none = lt)
const courseOfDoc = c => /^[a-z]{2,3}$/.test(String(c || '')) ? String(c) : 'lt';
const PUSH_FREQ = ['3d', '1d', '2d', '2w', '1w', '2m', '1m'];
const PUSH_HOURS_3D = [9, 14, 19];      // 3 раза в день: утро / день / вечер (местное время)
const PUSH_DAYS = { '1d': 1, '2d': 2, '1w': 7, '2m': 15, '1m': 30 };
const PUSH_QUIET_FROM = 22, PUSH_QUIET_TO = 8;   // тихие часы 22–8: свой час — только 8…21
const PUSH_RE = /^[\w:\-]{20,400}$/;
function pushToken(t) {
  const s = String(t || '');
  if (!PUSH_RE.test(s)) fail('push: плохой токен', 'push_bad_token');
  return s;
}
function pushFreq(f) { return PUSH_FREQ.indexOf(f) >= 0 ? f : '1d'; }
function pushHour(h) { h = Math.round(Number(h)); return h >= PUSH_QUIET_TO && h < PUSH_QUIET_FROM ? h : 19; }
function pushTz(tz) {
  tz = String(tz || '').slice(0, 60);
  try { if (tz) { tzParts(Date.now(), tz); return tz; } } catch (e) { }
  return 'UTC';
}
// местные дата и время в поясе tz
function tzParts(ms, tz) {
  const o = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })
    .formatToParts(new Date(ms)).forEach(p => { o[p.type] = p.value; });
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) };
}
// местное время «день + час» в поясе tz → мс (UTC); переход на летнее время учтён (две поправки)
function tzMs(y, m, d, h, tz) {
  const want = Date.UTC(y, m - 1, d, h);
  let t = want;
  for (let i = 0; i < 3; i++) { const p = tzParts(t, tz); t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi); }
  return t;
}
function dayStr(y, m, d) { const x = new Date(Date.UTC(y, m - 1, d)); return x.toISOString().slice(0, 10); }
/**
 * Когда следующее напоминание (мс, UTC). Её же берёт отправка (pushTickAt_).
 *   freq: 3d (9, 14, 19) | 1d | 2d (через день) | 2w (пн и чт — каждые 3–4 дня) | 1w | 2m (15 дней) | 1m (30 дней)
 *   hour: местный час для ≤ 1/день (8…21); tz: часовой пояс игрока (Intl); from: «сейчас», мс
 *   lastSent: когда слали в последний раз (мс); anchor: с какого момента считать (подписка / смена частоты или часа).
 *   Отсчёт — от более позднего из них, НИКОГДА от «сейчас»: иначе заход в игру чаще интервала отодвигал бы напоминание
 *   навсегда. Редкие (2d / 1w / 2m / 1m) — только дни «отсчёт + k × интервал»; пропущенный день → следующий из них.
 *   skipDay: местный день «YYYY-MM-DD», когда не слать (сейчас не используется: шлём и тем, кто сегодня занимался)
 */
function pushNext(freq, hour, tz, from, lastSent, skipDay, anchor) {
  freq = pushFreq(freq); hour = pushHour(hour); tz = pushTz(tz);
  const useSent = !!lastSent && lastSent >= (anchor || 0);
  const s = tzParts(useSent ? lastSent : (anchor || from), tz);
  const lastDay = lastSent ? (p => dayStr(p.y, p.m, p.d))(tzParts(lastSent, tz)) : '';
  const n = PUSH_DAYS[freq] || 1, daily = freq === '3d' || freq === '1d' || freq === '2w';
  const step = daily ? 1 : n;
  const first = freq === '3d' ? 0 : daily ? (useSent ? 1 : 0) : n;
  const hours = freq === '3d' ? PUSH_HOURS_3D : [hour];
  // старый отсчёт: сразу к сегодняшнему дню (тот же шаг «отсчёт + k × интервал»), а не по дню от него
  const nw = tzParts(from, tz), diff = Math.round((Date.UTC(nw.y, nw.m - 1, nw.d) - Date.UTC(s.y, s.m - 1, s.d)) / 86400000);
  for (let k = Math.max(0, Math.floor((diff - first) / step) - 1), end = k + 400; k < end; k++) {
    const dt = new Date(Date.UTC(s.y, s.m - 1, s.d + first + k * step));
    const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), day = dayStr(y, m, d);
    if (day === skipDay || (lastDay && day < lastDay)) continue;
    if (freq === '2w' && [1, 4].indexOf(dt.getUTCDay()) < 0) continue;
    for (let i = 0; i < hours.length; i++) {
      const t = tzMs(y, m, d, hours[i], tz);
      if (t > from && (!lastSent || t > lastSent)) return t;
    }
  }
  return from + 86400000;
}
// снимок от клиента: только известные поля, без ника и текстов уроков
function pushSnap(s) {
  s = s && typeof s === 'object' ? s : {};
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const out = {
    tz: pushTz(s.tz),
    last: DAY.test(String(s.last || '')) ? String(s.last) : '',
    due: (Array.isArray(s.due) ? s.due : []).slice(0, 31).map(x => Math.max(0, Math.min(99999, Math.round(Number(x)) || 0))),
    allDone: s.allDone === true
  };
  if (s.next && s.next.title) out.next = { title: str(s.next.title, 120) };
  if (s.streak) out.streak = { count: Math.max(0, Math.round(Number(s.streak.count)) || 0), last: DAY.test(String(s.streak.last || '')) ? String(s.streak.last) : '' };
  return out;
}
// склонение: 1 слово / 2 слова / 5 слов
function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}
const dayAdd = (day, k) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
const tzDay = (ms, tz) => { const p = tzParts(ms, tz); return dayStr(p.y, p.m, p.d); };
/**
 * Текст напоминания {title, body, link}. today — местный сегодня, snapDay — местный день снимка («Обновлён»).
 * Снимок мог устареть: due[0] = к повторению на день снимка (с долгами), due[i] — через i дней → на сегодня всё ≤ today суммой.
 * Порядок: слова к повторению → следующий урок главы → серия под угрозой → всё пройдено («✨ Создай новый урок») → общий.
 */
function pushText(snap, today, snapDay, ui, course) {
  ui = uiOf(ui);
  snap = snap || {};
  const k = snapDay && snapDay < today ? dayDiff(snapDay, today) : 0, due = Array.isArray(snap.due) ? snap.due : [];
  let n = 0;
  for (let i = 0; i <= k && i < due.length; i++) n += Number(due[i]) || 0;
  const st = snap.streak || {}, sc = Number(st.count) || 0;
  const streak = sc > 0 && st.last === dayAdd(today, -1) ? pt(ui, 'push.streak', sc) : '';
  let m;
  if (n > 0) m = { title: pt(ui, 'push.due', n), body: pt(ui, 'push.dueBody') };
  else if (snap.next && snap.next.title) m = { title: pt(ui, 'push.next', undefined, { title: snap.next.title }), body: pt(ui, 'push.nextBody') };
  else if (streak) return { title: streak, body: pt(ui, 'push.streakBody'), link: 'lessons' };
  else if (snap.allDone) return { title: pt(ui, 'push.allDone'), body: pt(ui, 'push.allDoneBody'), link: 'add' };
  else m = { title: pt(ui, 'push.general', undefined, langVars(courseOfDoc(course), ui)), body: pt(ui, 'push.generalBody') };
  if (streak) m.body += '\n' + streak;
  m.link = 'lessons';
  return m;
}
// не занимается ≥ 14 дней → частота на шаг реже за каждые 14 дней (3d→1d→2d→2w→1w→2m→1m, дальше 1m — НИКОГДА не стоп).
// «Частота» в листе (выбор игрока) не меняется: эффективная — только для расчёта; вернулся → обычная
function pushFreqNow(p, today) {
  const last = p.snap.last || (p.createdMs ? tzDay(p.createdMs, p.tz) : today);
  const i = PUSH_FREQ.indexOf(p.freq) + Math.floor(Math.max(0, dayDiff(last, today)) / PUSH_IDLE_DAYS);
  return PUSH_FREQ[Math.min(i, PUSH_FREQ.length - 1)];
}
// что делать со строкой, которой пора: {act: quiet | send, freq, next | msg}
function pushDecide(p, now) {
  const n = tzParts(now, p.tz), today = dayStr(n.y, n.m, n.d), freq = pushFreqNow(p, today);
  const d = { fcm: p.fcm, freq: freq, sent: p.sent };
  // занимался сегодня или нет — шлём по расписанию игрока (Глеб 2026-12-07: «он же сам настраивает»)
  // тихие часы (22–8 местного) → не слать, только пересчитать; кроме слота, пропущенного опоздавшим триггером < 70 мин
  const quiet = h => h < PUSH_QUIET_TO || h >= PUSH_QUIET_FROM;
  if (quiet(n.h) && !(p.next && now - p.next < PUSH_LATE && !quiet(tzParts(p.next, p.tz).h))) return Object.assign(d, { act: 'quiet', next: pushNext(freq, p.hour, p.tz, now, p.sent, '', p.anchor) });
  return Object.assign(d, { act: 'send', msg: pushMsg(p.fcm, pushText(p.snap, today, p.updated ? tzDay(p.updated, p.tz) : today, p.ui, p.course)) });
}
// the message for FCM (admin.messaging().send takes it as it is); Code.gs pushMsg_ wrapped the same fields in {message}
function pushMsg(fcm, t) {
  return { token: fcm, data: { title: String(t.title), body: String(t.body), link: String(t.link), tag: 'ltq-remind' },
    webpush: { headers: { TTL: '86400', Urgency: 'normal' } } };
}
const PUSH_TICK_MAX = 500, PUSH_BATCH = 50, PUSH_RETRY = 50 * 60000, PUSH_LATE = 70 * 60000, PUSH_IDLE_DAYS = 14;
const PUSH_NEW_PER_MIN = 20, PUSH_NEW_PER_6H = 300;
// a stored subscription (doc push/<fcm>, all times = ms, 0 = none) → what Code.gs pushParse_ made of a sheet row
function pushParse(fcm, d) {
  d = d || {};
  const t = v => { const x = Number(v); return x > 0 ? x : 0; };
  const snap = d.snap && typeof d.snap === 'object' ? d.snap : {};
  return { fcm, freq: pushFreq(String(d.freq)), hour: pushHour(d.hour), tz: pushTz(d.tz), nick: String(d.nick || ''), sent: t(d.sent), next: t(d.next),
    created: t(d.created), createdMs: t(d.created), updated: t(d.updated), anchor: t(d.anchor) || t(d.created), snap, ui: uiOf(d.ui), course: courseOfDoc(d.course) };
}
// an error of admin.messaging().send (err.code, err.message) or nothing (= delivered) → [result, why], as pushResult_ did for
// HTTP answers: sent | gone (the token is dead → delete) | bad (not a token → delete) | skip (our fault: do not hammer) | retry (in 50 min)
// registration-token-not-registered = 404 UNREGISTERED; mismatched-credential = 403 SENDER_ID_MISMATCH (only with that text); invalid-registration-token
// = «not a token»; invalid-argument = 400: a token only when the message says so (else our message is wrong → skip)
function pushResult(err) {
  if (!err) return ['sent', '200'];
  const code = String(err.code || '').replace(/^messaging\//, ''), why = (code || 'error').toUpperCase().replace(/-/g, '_');
  if (code === 'registration-token-not-registered') return ['gone', why];
  // 403: the SDK also names a missing IAM right «mismatched-credential» → only a message that says «SenderId mismatch» is a dead token
  if (code === 'mismatched-credential') return [/sender\s*id/i.test(String(err.message || '')) ? 'gone' : 'retry', why];
  if (code === 'invalid-registration-token') return ['bad', why];
  if (code === 'invalid-argument') return [/token/i.test(String(err.message || '')) ? 'bad' : 'skip', why];
  return ['retry', why || 'сеть'];   // unavailable, internal, quota-exceeded, third-party-auth-error, network…
}
module.exports = { PUSH_FREQ, PUSH_RE, PUSH_TICK_MAX, PUSH_BATCH, PUSH_RETRY, PUSH_NEW_PER_MIN, PUSH_NEW_PER_6H,
  pushToken, pushFreq, pushHour, pushTz, tzParts, tzMs, dayStr, pushNext, pushSnap, plural, pushText, pushMsg, pushFreqNow, pushDecide,
  pushParse, pushResult, tzDay, uiOf };
