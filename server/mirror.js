// The mirror: a daily COPY of the data into the old Google Sheet, so the owner can still look at it (Ф4). ONE WAY: the sheets are
// written by this function only; nothing is ever read back; edits in the sheet change nothing (the first row of every sheet says so).
//   buildSheets(store) → {sheet name: rows[][]}   a pure read of the collections, no writes
//   writeSheets(api, spreadsheetId, sheets)       clear + write every sheet through an injected Sheets API (tests: a fake)
//   sheetsRest(getToken)                          the real API over fetch (index.js gives it the token of the function's service account)
// Sheets: the human-facing ones of gas/Code.gs HEAD (the same columns, the same order and format of the cells as Code.gs wrote):
//   Игроки, Уроки, Запросы (+ «Запросы — итоги»), Отказы (+ «Отказы — итоги»), Игры, Прогресс, Отчёты, Отчёты за день, SRS, Пуши.
// NEVER mirrored: salt / hash / failure counters of users, login tokens, the `_*` service sheets (_auth, _tokens, _data, _lessons,
// _use, _deleted), and the FCM tokens (the sheet «Пуши» shows a short hash instead — a token is a secret of the device).
// Text cells starting with = + - @ get the cell_ guard (a leading «'») — a sheet never evaluates a formula from player's text.
// Reads per run (one pass, no query): users + lessonIdx chunks + lessons (a doc each: the preview column) + requests + declines + games +
// reports + dayreports + phrases (a doc per player) + srs (a shard per player) + push (a doc per device). Today's size (7 players,
// 46 lessons, ~300 cards, ~50 games/reports, ~60 day reports, ~20 requests/declines, ~10 devices) ≈ 7 + 2 + 46 + 20 + 50 + 50 + 60 + 7 + 7 + 10
// ≈ 260 reads a day (≈ 8 000 a month; the free quota is 50 000 a DAY), 1 run a night.
const { sha } = require('./util');
const N = require('./norm');
const NOTE = d => 'Только копия. Данные — в Firebase; правки здесь ни на что не влияют. Обновлено ' + d;
// gas/Code.gs HEAD, the human-facing sheets (keep in step with it)
const HEAD = {
  'Игроки': ['Ник', 'XP', 'Игр', 'Средняя точность', 'Освоено фраз', 'Последняя игра', 'Зарегистрирован'],
  'Уроки': ['ID', 'Иконка', 'Название', 'Уровень', 'Сложность', 'Автор', 'Предложений', 'Добавлен', 'Сыграно', 'Предложения', 'Хеш', 'Тип', 'Доступ', 'Глава', 'Урок k/n', 'Заявлен', 'Продолжение'],
  'Запросы': ['Дата', 'Ник', 'Тип', 'Объём', 'Как обработать', 'Оплата за книгу', 'Оплата в месяц', 'Уроков в день', 'Комментарий', 'Откуда', 'Аккаунт'],
  'Отказы': ['Дата', 'Ник', 'Почему не сохранил', 'Что сделать лучше', 'Когда спросили', 'Устройство', 'Аккаунт'],
  'Игры': ['Дата', 'Ник', 'Урок', 'Уровень', 'Точность', 'Правильно', 'Всего', 'Минут', 'Ошибки'],
  'Прогресс': ['Ник', 'Литовский', 'Русский', 'Правильно', 'Ошибок', 'Игр', 'Последний раз', 'Результат'],
  'Отчёты': ['Дата', 'Ник', 'Урок', 'Отчёт'],
  'Отчёты за день': ['День', 'Ник', 'Уроков', 'Точность', 'Минут', 'XP', 'Отправлено в ChatGPT', 'Отчёт', 'key'],
  'SRS': ['ник', 'предложение', 'lesson_id', 'next_review', 'interval', 'ease', 'last_result', 'error_count', 'review_count', 'added', 'last_review', 'active_ok', 'hint_count', 'ru'],
  'Пуши': ['Токен', 'Ник', 'Частота', 'Час', 'Часовой пояс', 'Снимок', 'Создан', 'Обновлён', 'Когда слали', 'Следующее', 'Отсчёт с']
};
// summary sheets: the options of the questions (js/asks.js, savesite.js; = REQ_OPTIONS / DECLINE_OPTIONS of Code.gs)
const REQ_FIELDS = ['type', 'volume', 'how', 'payBook', 'payMonth', 'perDay'];
const REQ_TITLE = { type: 'Тип', volume: 'Объём', how: 'Как обработать', payBook: 'Оплата за книгу', payMonth: 'Оплата в месяц', perDay: 'Уроков в день' };
const REQ_OPTIONS = {
  type: ['книга', 'статьи / новости', 'учебник', 'субтитры / песни', 'другое'],
  volume: ['до 10 страниц', '10–100 страниц', '100–300 страниц', 'больше 300 страниц'],
  how: ['главами с упражнениями', 'только чтение с переводом', 'самые нужные фразы', 'не знаю'],
  payBook: ['0 — только бесплатно', 'до 2 €', '2–5 €', '5–10 €', 'больше 10 €'],
  payMonth: ['только бесплатно', 'до 3 € в месяц', '3–10 € в месяц', 'больше 10 € в месяц'],
  perDay: ['до 5', '5–20', '20–50', 'больше 50']
};
const DECLINE_OPTIONS = ['Не понял, как это сделать', 'Сохраню потом сам', 'Уже есть закладка', 'Не буду сюда возвращаться', 'Игра не понравилась', 'Другое'];

const cell = v => typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;   // cell_ of Code.gs
const plain = v => String(v == null ? '' : v).replace(/^'/, '').trim();
const iso = ms => ms > 0 ? "'" + new Date(ms).toISOString() : '';             // iso_ of Code.gs (text, not a date)
const day = v => v ? "'" + v : '';
const docs = async (s, coll) => (await s.all(coll)).map(([id, d]) => [id, d || {}]);
const num = v => Number(v) || 0;

// opts.note (default true): the first row of every sheet is the «copy only» note; opts.tokens: show the whole FCM token (tests only)
async function buildSheets(s, opts) {
  opts = Object.assign({ note: true, tokens: false, now: new Date() }, opts);
  const out = {};
  // every text cell passes the cell_ guard here once more (idempotent: a guarded one starts with «'»): the columns Code.gs wrote
  // unguarded (a nick, a level, the key «nick|day») must not become a formula either
  const put = (name, head, rows) => { out[name] = (opts.note ? [[NOTE(opts.now.toISOString())]] : []).concat(head ? [head] : [], rows.map(r => r.map(cell))); };

  const users = (await docs(s, 'users')).filter(([, u]) => u.nick).sort((a, b) => String(a[1].created || '') < String(b[1].created || '') ? -1 : String(a[1].created || '') > String(b[1].created || '') ? 1 : 0);
  put('Игроки', HEAD['Игроки'], users.map(([, u]) => [cell(u.nick), num(u.xp), num(u.games), u.acc == null || u.acc === '' ? '' : Number(u.acc), num(u.mastered), u.last || '', u.created || '']));

  // lessons: the index chunks (in order) + the doc of each lesson for the «Предложения» column
  const idx = (await s.all('lessonIdx')).flatMap(([, d]) => Array.isArray(d && d.items) ? d.items : []);
  const lessonDocs = new Map(await s.all('lessons'));
  put('Уроки', HEAD['Уроки'], idx.map(e => {
    let preview = '';
    try { const l = N.normPack(JSON.parse(lessonDocs.get(e.id).data)); preview = cell(l.sentences.map(x => x.tg + ' — ' + x.nt).join('\n')); } catch (x) { }
    return [e.id, e.emoji, e.pack, e.level, e.score, cell(e.author), e.count, e.created || '', num(e.plays), preview, e.hash || '', e.story ? 'история' : '',
      e.access === 'private' ? 'личный' : 'общий', e.chTitle || '', e.kn ? "'" + e.kn : '', e.declared || '', e.base || ''];
  }));

  const reqs = await docs(s, 'requests');
  put('Запросы', HEAD['Запросы'], reqs.map(([, r]) => ["'" + r.at, cell(r.nick)].concat(REQ_FIELDS.map(f => cell(r[f])), [cell(r.comment), cell(r.from), r.kind])));
  const n = {};
  reqs.filter(([, r]) => plain(r.nick)).forEach(([, r]) => REQ_FIELDS.forEach(f => { const k = f + '\u0000' + plain(r[f]); n[k] = (n[k] || 0) + 1; }));
  const sum = [['Вопрос', 'Ответ', 'Сколько раз']];
  REQ_FIELDS.forEach(f => REQ_OPTIONS[f].forEach(o => sum.push([REQ_TITLE[f], o, n[f + '\u0000' + o] || 0])));
  sum.push(['Всего запросов', '', reqs.filter(([, r]) => plain(r.nick)).length]);
  put('Запросы — итоги', null, sum);

  const decs = await docs(s, 'declines');
  put('Отказы', HEAD['Отказы'], decs.map(([, r]) => ["'" + r.at, cell(r.nick), r.why || '', cell(r.better), r.from || '', r.device || '', r.kind]));
  const dn = {}, dData = decs.filter(([, r]) => plain(r.nick));
  dData.forEach(([, r]) => plain(r.why).split(/;\s*/).forEach(o => { if (o) dn[o] = (dn[o] || 0) + 1; }));
  const dsum = [['Почему не сохранил', 'Сколько раз']];
  DECLINE_OPTIONS.forEach(o => dsum.push([o, dn[o] || 0]));
  dsum.push(['Всего ответов', dData.length]);
  put('Отказы — итоги', null, dsum);

  put('Игры', HEAD['Игры'], (await docs(s, 'games')).map(([, g]) => [g.at, cell(g.nick), cell(g.pack), g.level, g.acc, g.correct, g.answered, g.mins, cell(g.weak)]));
  put('Отчёты', HEAD['Отчёты'], (await docs(s, 'reports')).map(([, r]) => [r.at, cell(r.nick), cell(r.pack), cell(r.text)]));
  // one report per player × day, in the order they were first written
  put('Отчёты за день', HEAD['Отчёты за день'], (await docs(s, 'dayreports')).sort((a, b) => String(a[1].created) < String(b[1].created) ? -1 : String(a[1].created) > String(b[1].created) ? 1 : 0)
    .map(([, r]) => ["'" + r.day, cell(r.nick), r.lessons, r.pct, r.mins, r.xp, r.sent, cell(r.text), r.key]));

  // players in the order of registration (Code.gs kept the block of the player who played last at the end — not reproduced)
  const order = new Map(users.map(([id], i) => [id, i]));
  const byPlayer = (a, b) => (order.has(a[0]) ? order.get(a[0]) : 1e9) - (order.has(b[0]) ? order.get(b[0]) : 1e9) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  put('Прогресс', HEAD['Прогресс'], (await docs(s, 'phrases')).sort(byPlayer).flatMap(([, d]) => (JSON.parse(d.json || '[]')).map(r => [cell(d.nick), cell(r[0]), cell(r[1]), r[2], r[3], r[4], r[5], r[6]])));
  const srs = (await docs(s, 'srs')).map(([id, d]) => { const i = id.lastIndexOf(':'); return [id.slice(0, i), Number(id.slice(i + 1)), d]; })
    .sort((a, b) => byPlayer(a, b) || a[1] - b[1]);
  put('SRS', HEAD['SRS'], srs.flatMap(([, , d]) => JSON.parse(d.json || '[]').map(N.normCard).map(c => [cell(d.nick), cell(c.tg), c.lesson_id, "'" + c.next_review, c.interval, c.ease, c.last_result,
    c.error_count, c.review_count, day(c.added), day(c.last_review), c.active_ok, c.hint_count, cell(c.nt || '')])));
  put('Пуши', HEAD['Пуши'], (await docs(s, 'push')).sort((a, b) => num(a[1].rowAt) - num(b[1].rowAt) || (a[0] < b[0] ? -1 : 1)).map(([fcm, d]) => [
    opts.tokens ? cell(fcm) : 'sha:' + sha(fcm).slice(0, 8), cell(d.nick || ''), d.freq, d.hour, d.tz, JSON.stringify(d.snap || {}), iso(d.created), iso(d.updated), iso(d.sent), iso(d.next), iso(d.anchor)]));
  return out;
}

// columns shown as a percentage (Code.gs setNumberFormat('0%')): sheet → 0-based column
const PERCENT = { 'Игроки': 3, 'Игры': 4, 'Отчёты за день': 3 };
const CHUNK_ROWS = 2000, CHUNK_BYTES = 1500000;   // one values.update ≤ 2000 rows and ≈ 1.5 MB (the API likes requests under 2 MB)
const colName = n => String.fromCharCode(64 + Math.min(n, 26));   // 1 → A (data is never wider than Z)
const q = name => "'" + name.replace(/'/g, "''") + "'";
// api = {sheets(id) → [{title, sheetId}], batchUpdate(id, requests), clear(id, range), update(id, range, values)}; a sheet that is not
// there is created. Per sheet: write (in chunks) → clear the old tail → freeze + bold header (+ percent). A failed sheet does not stop the others;
// the first error is thrown at the end (the logs of the function show it and the next night writes again)
async function writeSheets(api, id, sheets, opts) {
  const names = Object.keys(sheets), withNote = !opts || opts.note !== false;
  let have = new Map((await api.sheets(id)).map(x => [x.title, x.sheetId]));
  const missing = names.filter(x => !have.has(x));
  if (missing.length) {
    await api.batchUpdate(id, missing.map(title => ({ addSheet: { properties: { title } } })));
    have = new Map((await api.sheets(id)).map(x => [x.title, x.sheetId]));
  }
  const fmt = [], errors = [];
  for (const name of names) {
    try {
      const rows = sheets[name];
      for (let i = 0; i < rows.length;) {
        let j = i, bytes = 0;
        while (j < rows.length && j - i < CHUNK_ROWS && (j === i || bytes + JSON.stringify(rows[j]).length <= CHUNK_BYTES)) bytes += JSON.stringify(rows[j++]).length;
        await api.update(id, q(name) + '!A' + (i + 1), rows.slice(i, j));
        i = j;
      }
      // values first, THEN only the leftovers of the previous night are cleared (rows below the new data, columns to its right):
      // a failed write leaves the old values in place instead of an empty sheet. Open-ended ranges: the grid clamps them
      const w = Math.max(1, ...rows.map(r => r.length));
      await api.clear(id, q(name) + '!A' + (rows.length + 1) + ':Z');
      await api.clear(id, q(name) + '!' + colName(w + 1) + '1:Z');
      const sid = have.get(name), head = 1, note = withNote ? 1 : 0;   // the row after the note is the header (of a summary sheet: its own)
      fmt.push({ updateSheetProperties: { properties: { sheetId: sid, gridProperties: { frozenRowCount: head + note } }, fields: 'gridProperties.frozenRowCount' } });
      if (note) fmt.push({ repeatCell: { range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { italic: true } } }, fields: 'userEnteredFormat.textFormat.italic' } });
      fmt.push({ repeatCell: { range: { sheetId: sid, startRowIndex: note, endRowIndex: note + 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } });
      if (Object.hasOwn(PERCENT, name)) fmt.push({ repeatCell: { range: { sheetId: sid, startRowIndex: head + note, startColumnIndex: PERCENT[name], endColumnIndex: PERCENT[name] + 1 },
        cell: { userEnteredFormat: { numberFormat: { type: 'PERCENT', pattern: '0%' } } }, fields: 'userEnteredFormat.numberFormat' } });
    } catch (e) { errors.push(name + ': ' + (e && e.message || e)); }
  }
  if (fmt.length) { try { await api.batchUpdate(id, fmt); } catch (e) { errors.push('format: ' + (e && e.message || e)); } }
  if (errors.length) throw new Error('mirror: ' + errors.join(' | '));
  return { sheets: names.length, rows: names.reduce((a, x) => a + sheets[x].length, 0) };
}

// the real Sheets API (REST over fetch; getToken() → an OAuth access token with the spreadsheets scope)
function sheetsRest(getToken, fetchFn) {
  const f = fetchFn || fetch, base = 'https://sheets.googleapis.com/v4/spreadsheets/';
  async function call(method, path, body) {
    const r = await f(base + path, { method, headers: { Authorization: 'Bearer ' + await getToken(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    if (!r.ok) throw new Error('Sheets API ' + r.status + ' ' + method + ' ' + path.split('?')[0].slice(0, 60) + ': ' + text.slice(0, 300));
    return text ? JSON.parse(text) : {};
  }
  const sid = encodeURIComponent;
  return {
    async sheets(id) { return ((await call('GET', sid(id) + '?fields=sheets.properties(sheetId,title)')).sheets || []).map(x => x.properties); },
    batchUpdate: (id, requests) => call('POST', sid(id) + ':batchUpdate', { requests }),
    clear: (id, range) => call('POST', sid(id) + '/values/' + sid(range) + ':clear', {}),
    update: (id, range, values) => call('PUT', sid(id) + '/values/' + sid(range) + '?valueInputOption=USER_ENTERED', { range, majorDimension: 'ROWS', values })
  };
}
module.exports = { buildSheets, writeSheets, sheetsRest, HEAD, NOTE };
