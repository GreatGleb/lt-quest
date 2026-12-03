/**
 * LT Quest — общий бэкенд в Google-таблице (Apps Script).
 * Сайт игры (GitHub Pages) шлёт сюда POST-запросы: {path, token, body}.
 *
 * Листы, которые удобно смотреть:
 *   Игроки   — рейтинг: ник, XP, игры, точность, освоено фраз
 *   Уроки    — общая база уроков: уровень (определяется автоматически), автор, сколько раз сыграно
 *   Игры     — история всех игр всех игроков
 *   Прогресс — по каждому игроку и предложению: правильно/ошибок
 *   Отчёты   — отчёты для ChatGPT (по уроку)
 *   Отчёты за день — один отчёт на игрока за день, обновляется после каждого урока
 *   SRS      — интервальное повторение: строка на игрока × фразу, когда её показать снова
 * Служебные (скрыты, руками не трогать): _auth, _tokens, _data, _lessons
 */

const SCENES = ['cafe', 'forest', 'home', 'city', 'lake', 'shop', 'street', 'school', 'night', 'beach', 'work'];
const NICK_RE = /^[\p{L}\p{N}_\-]{3,20}$/u;
const TOKEN_DAYS = 90;
const MAX_FAILS = 8, LOCK_MIN = 15;
const LESSONS_PER_DAY = 20;
// личные лимиты уроков в день (ник маленькими буквами → лимит)
const LESSONS_PER_DAY_FOR = { 'greatgleb': 100 };
// админы (ник маленькими буквами): массовый импорт и обновление уроков
const ADMINS = ['greatgleb'];
function isAdmin_(me) { return ADMINS.indexOf(me.id) >= 0; }
const MAX_REQUEST = 400000;

const HEAD = {
  'Игроки':   ['Ник', 'XP', 'Игр', 'Средняя точность', 'Освоено фраз', 'Последняя игра', 'Зарегистрирован'],
  'Уроки':    ['ID', 'Иконка', 'Название', 'Уровень', 'Сложность', 'Автор', 'Предложений', 'Добавлен', 'Сыграно', 'Предложения', 'Хеш', 'Тип'],
  'Игры':     ['Дата', 'Ник', 'Урок', 'Уровень', 'Точность', 'Правильно', 'Всего', 'Минут', 'Ошибки'],
  'Прогресс': ['Ник', 'Литовский', 'Русский', 'Правильно', 'Ошибок', 'Игр', 'Последний раз', 'Результат'],
  'Отчёты':   ['Дата', 'Ник', 'Урок', 'Отчёт'],
  'Отчёты за день': ['День', 'Ник', 'Уроков', 'Точность', 'Минут', 'XP', 'Отправлено в ChatGPT', 'Отчёт', 'key'],
  'SRS':      ['ник', 'предложение', 'lesson_id', 'next_review', 'interval', 'ease', 'last_result', 'error_count', 'review_count', 'added', 'last_review', 'active_ok', 'hint_count', 'ru'],
  '_auth':    ['id', 'Ник', 'salt', 'hash', 'Создан', 'fails', 'lockUntil'],
  '_tokens':  ['token', 'id', 'Ник', 'Создан'],
  '_data':    ['key', 'data…'],
  '_lessons': ['id', 'data…']
};

/** Запусти один раз в редакторе (▶ Выполнить → setup): создаст все листы. */
function setup() {
  Object.keys(HEAD).forEach(n => sheet_(n));
  Logger.log('✅ Готово. Теперь: Начать развертывание → Веб-приложение, доступ «Все».');
}

// ---------- HTTP ----------
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return json_({ ok: true, app: 'lt-quest' }); }
function doPost(e) {
  try {
    const raw = e.postData.contents;
    if (raw.length > MAX_REQUEST) return json_({ error: 'слишком большой запрос' });
    const req = JSON.parse(raw);
    return json_(route_(String(req.path || ''), req.body || {}, req.token));
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

function route_(path, b, token) {
  // без входа
  if (path === 'lessons') return { lessons: lessonIndex_() };
  if (path === 'lesson') return { lesson: getLesson_(b.id) };
  if (path === 'leaderboard') return { players: leaderboard_() };
  if (path === 'register') return locked_(() => register_(b.nick, b.password));
  if (path === 'login') return locked_(() => login_(b.nick, b.password));
  // только для вошедших
  const me = auth_(token);
  switch (path) {
    case 'state': return state_(me);
    case 'logout': return locked_(() => { deleteRowByKey_(sheet_('_tokens'), token); return { ok: true }; });
    case 'add-lesson': return locked_(() => addLesson_(me, b.pack));
    case 'delete-lesson': return locked_(() => deleteLesson_(me, b.id));
    case 'progress': return locked_(() => {
      const out = saveProgress_(me, b.progress);
      if (Array.isArray(b.srs)) out.srs = saveSrs_(me, b.srs);
      return out;
    });
    case 'session': return locked_(() => saveSession_(me, b.session, b.xp));
    case 'last-input': return locked_(() => { setData_('l:' + me.id, String(b.text || '').slice(0, 50000)); return { ok: true }; });
    case 'report': return locked_(() => saveReport_(me, b));
    case 'day-report': return locked_(() => saveDayReport_(me, b));
    case 'admin-import': return locked_(() => adminImport_(me, b.lessons));
  }
  throw new Error('unknown path ' + path);
}

function locked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// ---------- sheets helpers ----------
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(name) {
  let sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    const h = HEAD[name];
    if (h) {
      sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    if (name.startsWith('_')) sh.hideSheet();
  }
  return sh;
}
function findRow_(sh, key, col) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const cell = sh.getRange(2, col || 1, last - 1, 1).createTextFinder(String(key))
    .matchEntireCell(true).matchCase(true).findNext();
  return cell ? cell.getRow() : 0;
}
function deleteRowByKey_(sh, key) {
  const r = findRow_(sh, key);
  if (r) sh.deleteRow(r);
  return r;
}
// Защита от формул: строку, начинающуюся с = + - @, Sheets выполнил бы как формулу.
function cell_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}
function str_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }
function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

// ---------- JSON blobs in hidden sheets (base64, split into cells) ----------
const CHUNK = 45000;
function encode_(val) {
  if (val === null || val === undefined) return [];
  const b = Utilities.base64Encode(JSON.stringify(val), Utilities.Charset.UTF_8);
  const parts = [];
  for (let i = 0; i < b.length; i += CHUNK) parts.push('~' + b.slice(i, i + CHUNK));
  return parts;
}
function decode_(row) {
  const b = row.slice(1).map(String).filter(s => s.startsWith('~')).map(s => s.slice(1)).join('');
  if (!b) return null;
  return JSON.parse(Utilities.newBlob(Utilities.base64Decode(b)).getDataAsString('UTF-8'));
}
function putBlob_(sheetName, key, val) {
  const sh = sheet_(sheetName);
  let row = findRow_(sh, key);
  const parts = encode_(val);
  if (!parts.length) { if (row) sh.deleteRow(row); return; }
  if (!row) row = sh.getLastRow() + 1;
  if (row <= sh.getLastRow()) sh.getRange(row, 1, 1, sh.getMaxColumns()).clearContent();
  const vals = [key].concat(parts);
  if (vals.length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), vals.length - sh.getMaxColumns());
  sh.getRange(row, 1, 1, vals.length).setValues([vals]);
}
function getBlob_(sheetName, key) {
  const sh = sheet_(sheetName);
  const row = findRow_(sh, key);
  if (!row) return null;
  return decode_(sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0]);
}
function setData_(key, val) { putBlob_('_data', key, val); }
function getData_(key) { return getBlob_('_data', key); }

// ---------- accounts ----------
function hashPass_(salt, pass) {
  let h = salt + ':' + pass;
  for (let i = 0; i < 100; i++) h = sha_(salt + h);
  return h;
}
function newToken_(id, nick) {
  const t = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  sheet_('_tokens').appendRow([t, id, nick, new Date()]);
  return t;
}
function register_(nick, pass) {
  nick = str_(nick, 40);
  pass = String(pass || '');
  if (!NICK_RE.test(nick)) throw new Error('ник: 3–20 символов, буквы, цифры, _ или -');
  if (pass.length < 4 || pass.length > 100) throw new Error('пароль: минимум 4 символа');
  const id = nick.toLowerCase();
  if (findRow_(sheet_('_auth'), id)) throw new Error('этот ник уже занят');
  const salt = Utilities.getUuid();
  sheet_('_auth').appendRow([id, nick, salt, hashPass_(salt, pass), new Date(), 0, 0]);
  sheet_('Игроки').appendRow([nick, 0, 0, '', 0, '', new Date()]);
  return { token: newToken_(id, nick), nick: nick };
}
function login_(nick, pass) {
  const id = str_(nick, 40).toLowerCase();
  const sh = sheet_('_auth');
  const row = findRow_(sh, id);
  const fail = new Error('неверный ник или пароль');
  if (!row) throw fail;
  const r = sh.getRange(row, 1, 1, 7).getValues()[0];
  const now = Date.now();
  if (Number(r[6]) > now) throw new Error('слишком много попыток — подожди ' + LOCK_MIN + ' минут');
  if (hashPass_(r[2], String(pass || '')) !== r[3]) {
    const fails = Number(r[5]) + 1;
    sh.getRange(row, 6, 1, 2).setValues([fails >= MAX_FAILS ? [0, now + LOCK_MIN * 60000] : [fails, 0]]);
    throw fail;
  }
  sh.getRange(row, 6, 1, 2).setValues([[0, 0]]);
  return { token: newToken_(id, r[1]), nick: r[1] };
}
function auth_(token) {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) throw new Error('auth');
  const sh = sheet_('_tokens');
  const row = findRow_(sh, token);
  if (!row) throw new Error('auth');
  const r = sh.getRange(row, 1, 1, 4).getValues()[0];
  if (Date.now() - new Date(r[3]).getTime() > TOKEN_DAYS * 86400000) { sh.deleteRow(row); throw new Error('auth'); }
  return { id: r[1], nick: r[2] };
}

// ---------- lessons ----------
function cleanPack_(p) {
  if (!p || !Array.isArray(p.sentences)) throw new Error('в уроке нет sentences');
  const sentences = p.sentences.filter(x => x && x.lt && x.ru).slice(0, 30).map(x => {
    const words = {};
    if (x.words && typeof x.words === 'object') Object.keys(x.words).slice(0, 25).forEach(k => { words[str_(k, 60)] = str_(x.words[k], 150); });
    const s = {
      lt: str_(x.lt, 200), ru: str_(x.ru, 200),
      scene: SCENES.indexOf(x.scene) >= 0 ? x.scene : '',
      emoji: (Array.isArray(x.emoji) ? x.emoji : []).slice(0, 5).map(e => str_(e, 16)),
      words: words
    };
    if (x.note) s.note = str_(x.note, 300);
    return s;
  });
  if (!sentences.length) throw new Error('в уроке нет предложений с lt и ru');
  const out = { pack: str_(p.pack || 'Урок', 80), declaredLevel: str_(p.level, 10), sentences: sentences };
  if (p.story === true) out.story = true;          // урок-история: сначала читаем целиком, потом упражнения
  if (p.source === 'text') out.source = 'text';    // вставлен простым текстом, перевод машинный
  return out;
}

/** Оценка уровня по самим предложениям. Возвращает {level, score}. */
function assessLevel_(sentences) {
  // союзы и слова, с которых начинаются придаточные
  const SUB = 'kad kuris kuri kurie kurios kurį kurią kurio kuriame nes jeigu jei kai nors todėl kadangi tačiau lyg kol'.split(' ');
  let words = 0, letters = 0, long = 0, sub = 0, commas = 0;
  sentences.forEach(s => {
    const w = s.lt.split(/\s+/).map(x => x.replace(/[^\p{L}]/gu, '')).filter(Boolean);
    words += w.length;
    letters += w.reduce((a, x) => a + x.length, 0);
    if (w.length > 7) long++;
    if (w.some(x => SUB.indexOf(x.toLowerCase()) >= 0)) sub++;
    commas += (s.lt.match(/,/g) || []).length;
  });
  const n = sentences.length || 1;
  const W = words / n, L = letters / Math.max(words, 1);
  const score = 0.45 * (W - 3) + 0.5 * (L - 5.5) + 2 * (long / n) + 2 * (sub / n) + 0.6 * (commas / n);
  const level = score < 1 ? 'A1' : score < 2.5 ? 'A2' : score < 6.5 ? 'B1' : 'B2';
  return { level: level, score: Math.round(score * 100) / 100 };
}

function lessonIndex_() {
  const sh = sheet_('Уроки');
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 12).getValues().filter(r => r[0]).map(r => ({
    id: String(r[0]), emoji: String(r[1]), pack: String(r[2]), level: String(r[3]), score: Number(r[4]),
    author: String(r[5]), count: Number(r[6]), created: r[7] ? new Date(r[7]).toISOString() : '', plays: Number(r[8]) || 0,
    story: String(r[11]) === 'история'
  })).reverse();
}
function getLesson_(id) {
  const l = getBlob_('_lessons', str_(id, 40));
  if (!l) throw new Error('урок не найден');
  return l;
}
// В таблицах, созданных до уроков-историй, у листа «Уроки» нет колонки «Тип» — добавляем заголовок.
function ensureTypeHeader_(sh) {
  if (sh.getRange(1, 12).getValue() !== 'Тип') sh.getRange(1, 12).setValue('Тип').setFontWeight('bold');
}
function lessonHash_(p) { return sha_(p.sentences.map(s => s.lt.toLowerCase()).sort().join('|')).slice(0, 20); }
function lessonRowVals_(p) {
  return { emoji: cell_((p.sentences[0].emoji || [])[0] || '📘'), name: cell_(p.pack),
    preview: cell_(p.sentences.map(s => s.lt + ' — ' + s.ru).join('\n')) };
}
function addLesson_(me, raw) {
  const p = cleanPack_(raw);
  const hash = lessonHash_(p);
  const sh = sheet_('Уроки');
  const dup = findRow_(sh, hash, 11);
  if (dup) {
    const id = String(sh.getRange(dup, 1).getValue());
    return { duplicate: true, lesson: getLesson_(id) };
  }
  const cache = CacheService.getScriptCache();
  const ck = 'lc:' + me.id + ':' + new Date().toISOString().slice(0, 10);
  const cnt = Number(cache.get(ck) || 0);
  const limit = LESSONS_PER_DAY_FOR[me.id] || LESSONS_PER_DAY;
  if (cnt >= limit) throw new Error('лимит: не больше ' + limit + ' уроков в день');
  cache.put(ck, String(cnt + 1), 21600);

  return { duplicate: false, lesson: insertLesson_(me, p, hash) };
}
function insertLesson_(me, p, hash) {
  const lv = assessLevel_(p.sentences);
  const id = 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const lesson = Object.assign(p, { id: id, level: lv.level, score: lv.score, author: me.nick, created: new Date().toISOString() });
  putBlob_('_lessons', id, lesson);
  const v = lessonRowVals_(p);
  const sh = sheet_('Уроки');
  ensureTypeHeader_(sh);
  sh.appendRow([id, v.emoji, v.name, lv.level, lv.score, me.nick, p.sentences.length, new Date(), 0, v.preview, hash, p.story ? 'история' : '']);
  return lesson;
}

/**
 * Админ: загрузить много уроков разом. Урок из списка ищется в базе по id → по названию → по набору фраз.
 * Нашёлся — обновляется (id, автор, «сыграно» и прогресс игроков сохраняются); не нашёлся — добавляется.
 */
function adminImport_(me, list) {
  if (!isAdmin_(me)) throw new Error('только для админа');
  if (!Array.isArray(list) || !list.length) throw new Error('нужен список уроков');
  const res = { added: [], updated: [], unchanged: [], errors: [] };
  const sh = sheet_('Уроки');
  const plainName = s => String(s).replace(/^'/, '');
  list.slice(0, 100).forEach(raw => {
    const name = str_(raw && raw.pack || '?', 80);
    try {
      const p = cleanPack_(raw);
      const hash = lessonHash_(p);
      const last = sh.getLastRow();
      const rows = last > 1 ? sh.getRange(2, 1, last - 1, 11).getValues() : [];
      let idx = raw.id ? rows.findIndex(r => String(r[0]) === String(raw.id)) : -1;
      if (idx < 0) idx = rows.findIndex(r => plainName(r[2]) === p.pack);
      if (idx < 0) idx = rows.findIndex(r => r[10] === hash);
      if (idx < 0) { insertLesson_(me, p, hash); res.added.push(p.pack); return; }
      const r = rows[idx], row = idx + 2, id = String(r[0]);
      const old = getBlob_('_lessons', id) || {};
      if (old.pack === p.pack && JSON.stringify(old.sentences) === JSON.stringify(p.sentences)) { res.unchanged.push(p.pack); return; }
      const lv = assessLevel_(p.sentences);
      const lesson = Object.assign(p, { id: id, level: lv.level, score: lv.score, author: old.author || String(r[5]),
        created: old.created || '', updated: new Date().toISOString() });
      putBlob_('_lessons', id, lesson);
      const v = lessonRowVals_(p);
      sh.getRange(row, 2, 1, 6).setValues([[v.emoji, v.name, lv.level, lv.score, lesson.author, p.sentences.length]]);
      ensureTypeHeader_(sh);
      sh.getRange(row, 10, 1, 3).setValues([[v.preview, hash, p.story ? 'история' : '']]);
      res.updated.push(p.pack);
    } catch (e) {
      res.errors.push({ pack: name, error: String(e && e.message || e) });
    }
  });
  return res;
}
function deleteLesson_(me, id) {
  const sh = sheet_('Уроки');
  const row = findRow_(sh, str_(id, 40));
  if (!row) throw new Error('урок не найден');
  if (String(sh.getRange(row, 6).getValue()).toLowerCase() !== me.id) throw new Error('удалить урок может только его автор');
  sh.deleteRow(row);
  deleteRowByKey_(sheet_('_lessons'), id);
  return { ok: true };
}

// ---------- progress ----------
function playerRow_(nick) { return findRow_(sheet_('Игроки'), nick); }
function state_(me) {
  const progress = getData_('p:' + me.id);
  const row = playerRow_(me.nick);
  const xp = row ? Number(sheet_('Игроки').getRange(row, 2).getValue()) || 0 : 0;
  if (progress && xp > (progress.xp || 0)) progress.xp = xp;
  return {
    me: { nick: me.nick, admin: isAdmin_(me) },
    progress: progress || (xp ? { xp: xp } : null),
    session: getData_('s:' + me.id),
    lastInput: getData_('l:' + me.id) || '',
    srs: loadSrs_(me),
    lessons: lessonIndex_()
  };
}
function saveSession_(me, session, xp) {
  setData_('s:' + me.id, session || null);
  if (typeof xp === 'number' && xp >= 0) {
    const row = playerRow_(me.nick);
    if (row) sheet_('Игроки').getRange(row, 2).setValue(Math.floor(xp));
  }
  return { ok: true };
}
function saveProgress_(me, p) {
  if (!p || typeof p !== 'object') throw new Error('нет прогресса');
  setData_('p:' + me.id, p);
  const sessions = Array.isArray(p.sessions) ? p.sessions : [];
  const sents = p.sentences || {};
  const mastered = Object.keys(sents).filter(k => sents[k] && sents[k].lastResult === 'ок').length;
  const acc = sessions.length ? sessions.reduce((a, s) => a + (Number(s.pct) || 0), 0) / sessions.length / 100 : '';
  const last = sessions.length ? new Date(sessions[sessions.length - 1].date) : '';
  const sh = sheet_('Игроки');
  let row = playerRow_(me.nick);
  if (!row) { sh.appendRow([me.nick]); row = sh.getLastRow(); }
  const prevGames = Number(sh.getRange(row, 3).getValue()) || 0;
  sh.getRange(row, 2, 1, 5).setValues([[Math.floor(Number(p.xp) || 0), sessions.length, acc, mastered, last]]);
  sh.getRange(row, 4).setNumberFormat('0%');
  if (sessions.length !== prevGames) rebuildPlayerProgress_(me.nick, sents);
  return { ok: true };
}
function rebuildPlayerProgress_(nick, sents) {
  const sh = sheet_('Прогресс');
  const last = sh.getLastRow();
  const others = last > 1 ? sh.getRange(2, 1, last - 1, 8).getValues().filter(r => r[0] !== nick) : [];
  const mine = Object.keys(sents).map(lt => {
    const s = sents[lt] || {};
    return [nick, cell_(lt), cell_(String(s.ru || '')), s.ok || 0, s.bad || 0, s.seen || 0, s.last || '', s.lastResult || ''];
  }).sort((a, b) => b[4] - a[4]);
  const all = others.concat(mine);
  if (last > 1) sh.getRange(2, 1, last - 1, 8).clearContent();
  if (all.length) sh.getRange(2, 1, all.length, 8).setValues(all);
}
// ---------- SRS: лист «SRS», одна строка = игрок × фраза ----------
const SRS_COLS = 14, SRS_MAX = 500;
const SRS_RESULTS = ['ok', 'meh', 'hint', 'bad'];
const DAY_RE_ = /^\d{4}-\d{2}-\d{2}$/;
// Даты храним текстом "2026-12-04" (с ' впереди), чтобы таблица не превращала их в дату со сдвигом часового пояса.
function srsDay_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const s = String(v || '').replace(/^'/, '');
  return DAY_RE_.test(s) ? s : '';
}
function srsRows_() {
  const sh = sheet_('SRS'), last = sh.getLastRow();
  // лист создан до колонки hint_count — дописываем заголовок
  if (sh.getRange(1, 13).getValue() !== 'hint_count') sh.getRange(1, 13).setValue('hint_count').setFontWeight('bold');
  // лист создан до колонки ru — дописываем заголовок
  if (sh.getRange(1, 14).getValue() !== 'ru') sh.getRange(1, 14).setValue('ru').setFontWeight('bold');
  return { sh: sh, rows: last > 1 ? sh.getRange(2, 1, last - 1, SRS_COLS).getValues() : [] };
}
function loadSrs_(me) {
  return srsRows_().rows.filter(r => String(r[0]).toLowerCase() === me.id && r[1]).map(r => ({
    lt: String(r[1]).replace(/^'/, ''), lesson_id: String(r[2]), next_review: srsDay_(r[3]),
    interval: Number(r[4]) || 1, ease: Number(r[5]) || 2.5, last_result: String(r[6]),
    error_count: Number(r[7]) || 0, review_count: Number(r[8]) || 0,
    added: srsDay_(r[9]), last_review: srsDay_(r[10]), active_ok: Number(r[11]) || 0, hint_count: Number(r[12]) || 0,
    ru: String(r[13] || '').replace(/^'/, '')
  })).filter(c => c.next_review);
}
/** Записывает присланные карточки: есть строка (ник + фраза) — обновляем её, нет — добавляем в конец. */
function saveSrs_(me, cards) {
  const t = srsRows_(), sh = t.sh;
  const rowOf = {}, ruOf = {};   // ruOf: перевод, который уже лежит в строке
  t.rows.forEach((r, i) => { if (String(r[0]).toLowerCase() === me.id) { const k = String(r[1]).replace(/^'/, ''); rowOf[k] = i + 2; ruOf[k] = r[13]; } });
  const add = [];
  let n = 0;
  cards.slice(0, SRS_MAX).forEach(c => {
    const lt = str_(c && c.lt, 200), next = srsDay_(c && c.next_review);
    if (!lt || !next) return;
    const d = s => { const x = srsDay_(s); return x ? "'" + x : ''; };
    const vals = [me.nick, cell_(lt), str_(c.lesson_id, 40), "'" + next,
      Math.max(1, Math.min(3650, Math.round(Number(c.interval) || 1))),
      Math.max(1.3, Math.min(3, Number(c.ease) || 2.5)),
      SRS_RESULTS.indexOf(c.last_result) >= 0 ? c.last_result : '',
      Math.max(0, Math.floor(Number(c.error_count) || 0)), Math.max(0, Math.floor(Number(c.review_count) || 0)),
      d(c.added), d(c.last_review), Math.max(0, Math.floor(Number(c.active_ok) || 0)),
      Math.max(0, Math.floor(Number(c.hint_count) || 0)),
      cell_(str_(c.ru, 300)) || ruOf[lt] || ''];   // пустое ru не затирает уже записанное
    if (rowOf[lt] > 0) sh.getRange(rowOf[lt], 1, 1, SRS_COLS).setValues([vals]);
    else if (rowOf[lt] < 0) add[-rowOf[lt] - 1] = vals;          // та же фраза дважды в одном запросе
    else { add.push(vals); rowOf[lt] = -add.length; }
    n++;
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, SRS_COLS).setValues(add);
  return n;
}

function saveReport_(me, b) {
  const g = b.game || {};
  // Защита от дублей: игра присылает id результата (rid). Если запрос повторили (например, после таймаута,
  // а первый раз всё-таки записался) — второй раз не пишем. Последние 50 id игрока лежат в скрытом листе _data.
  const rid = str_(b.rid, 60);
  const ridKey = 'r:' + me.id;
  const seen = rid ? (getData_(ridKey) || []) : [];
  if (rid && seen.indexOf(rid) >= 0) return { ok: true, duplicate: true };
  sheet_('Отчёты').appendRow([new Date(), me.nick, cell_(str_(b.pack, 80)), cell_(str_(b.text, 20000))]);
  sheet_('Игры').appendRow([new Date(), me.nick, cell_(str_(b.pack, 80)), str_(b.level, 5), (Number(g.pct) || 0) / 100,
    Number(g.correct) || 0, Number(g.answered) || 0, Number(g.mins) || 0, cell_(str_((g.weak || []).join(' | '), 2000))]);
  sheet_('Игры').getRange(sheet_('Игры').getLastRow(), 5).setNumberFormat('0%');
  if (b.lessonId) {
    const sh = sheet_('Уроки');
    const row = findRow_(sh, str_(b.lessonId, 40));
    if (row) sh.getRange(row, 9).setValue((Number(sh.getRange(row, 9).getValue()) || 0) + 1);
  }
  if (rid) { seen.push(rid); setData_(ridKey, seen.slice(-50)); }
  return { ok: true };
}
// Один отчёт на игрока за день: строка обновляется (а не добавляется) после каждого урока
function saveDayReport_(me, b) {
  const day = str_(b.day, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('bad day');
  const sh = sheet_('Отчёты за день');
  const key = me.id + '|' + day;
  let row = findRow_(sh, key, 9);
  if (!row) row = sh.getLastRow() + 1;
  sh.getRange(row, 1, 1, 9).setValues([["'" + day, me.nick, Number(b.lessons) || 0, (Number(b.pct) || 0) / 100,
    Number(b.mins) || 0, Number(b.xp) || 0, b.sent ? 'да' : 'нет', cell_(str_(b.text, 45000)), key]]);
  sh.getRange(row, 4).setNumberFormat('0%');
  return { ok: true };
}

function leaderboard_() {
  const sh = sheet_('Игроки');
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 6).getValues().filter(r => r[0]).map(r => ({
    nick: String(r[0]), xp: Number(r[1]) || 0, games: Number(r[2]) || 0,
    acc: r[3] === '' ? null : Math.round(Number(r[3]) * 100), mastered: Number(r[4]) || 0,
    last: r[5] ? new Date(r[5]).toISOString().slice(0, 10) : ''
  })).sort((a, b) => b.xp - a.xp).slice(0, 100);
}
