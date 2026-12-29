/**
 * LT Quest — общий бэкенд в Google-таблице (Apps Script).
 * Сайт игры (GitHub Pages) шлёт сюда POST-запросы: {path, token, body}.
 *
 * Листы, которые удобно смотреть:
 *   Игроки   — рейтинг: ник, XP, игры, точность, освоено фраз
 *   Уроки    — база уроков: уровень (заявленный A1–C2, иначе автоматический), автор, сколько раз сыграно,
 *              Доступ (личный — видит только автор и админ; общий или пусто — все, и гости), глава «Урок k/n»,
 *              Продолжение — урок игрока в конце ЧУЖОЙ главы: ключ той главы «c|автор|название|n»
 *   Запросы  — ответы игроков на опрос «загрузить книгу / больше уроков»; Запросы — итоги — подсчёт ответов
 *   Отказы   — «почему не хочешь сохранить сайт» (после «Нет» на «📲 Сохрани сайт»); Отказы — итоги — подсчёт ответов
 *   Игры     — история всех игр всех игроков
 *   Прогресс — по каждому игроку и предложению: правильно/ошибок
 *   Отчёты   — отчёты для ChatGPT (по уроку)
 *   Отчёты за день — один отчёт на игрока за день, обновляется после каждого урока
 *   SRS      — интервальное повторение: строка на игрока × фразу, когда её показать снова
 *   Пуши     — подписки на напоминания (js/push.js): строка = одно устройство, ключ — FCM-токен (знает только это
 *              устройство); ник — только через вход (гость — пусто), частота, час, часовой пояс, снимок (JSON без ника
 *              и текстов уроков: слова к повторению по дням, следующий урок, серия), когда слали, следующее,
 *              «Отсчёт с» — от него считаются редкие частоты (подписка / смена частоты или часа).
 *              Отправка: триггер раз в час pushTick (ставит ▶ setup) → Firebase Cloud Messaging HTTP v1; ключ
 *              сервисного аккаунта — Script Properties «FCM_SA» (весь JSON; нет → не шлёт). Мёртвый токен → строка
 *              удаляется. Настройка Firebase — gas/FIREBASE.md
 * Служебные (скрыты, руками не трогать): _auth, _tokens, _data, _lessons,
 *   _use — индекс: у кого какие уроки в незаконченных попытках и пройдены (для предупреждения автору при скрытии/удалении)
 *   _deleted — удалённые уроки: id, автор, название, когда (игрокам, у которых урок был, видно, кто и что удалил)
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
  'Уроки':    ['ID', 'Иконка', 'Название', 'Уровень', 'Сложность', 'Автор', 'Предложений', 'Добавлен', 'Сыграно', 'Предложения', 'Хеш', 'Тип', 'Доступ', 'Глава', 'Урок k/n', 'Заявлен', 'Продолжение'],
  'Запросы':  ['Дата', 'Ник', 'Тип', 'Объём', 'Как обработать', 'Оплата за книгу', 'Оплата в месяц', 'Уроков в день', 'Комментарий', 'Откуда', 'Аккаунт'],
  'Отказы':   ['Дата', 'Ник', 'Почему не сохранил', 'Что сделать лучше', 'Когда спросили', 'Устройство', 'Аккаунт'],
  'Игры':     ['Дата', 'Ник', 'Урок', 'Уровень', 'Точность', 'Правильно', 'Всего', 'Минут', 'Ошибки'],
  'Прогресс': ['Ник', 'Литовский', 'Русский', 'Правильно', 'Ошибок', 'Игр', 'Последний раз', 'Результат'],
  'Отчёты':   ['Дата', 'Ник', 'Урок', 'Отчёт'],
  'Отчёты за день': ['День', 'Ник', 'Уроков', 'Точность', 'Минут', 'XP', 'Отправлено в ChatGPT', 'Отчёт', 'key'],
  'SRS':      ['ник', 'предложение', 'lesson_id', 'next_review', 'interval', 'ease', 'last_result', 'error_count', 'review_count', 'added', 'last_review', 'active_ok', 'hint_count', 'ru'],
  'Пуши':     ['Токен', 'Ник', 'Частота', 'Час', 'Часовой пояс', 'Снимок', 'Создан', 'Обновлён', 'Когда слали', 'Следующее', 'Отсчёт с'],
  '_auth':    ['id', 'Ник', 'salt', 'hash', 'Создан', 'fails', 'lockUntil'],
  '_tokens':  ['token', 'id', 'Ник', 'Создан'],
  '_data':    ['key', 'data…'],
  '_lessons': ['id', 'data…'],
  '_use':     ['id', 'попытки', 'пройдены'],
  '_deleted': ['id', 'Автор', 'Название', 'Удалён', 'Кто удалил']
};

/** Запусти один раз в редакторе (▶ Выполнить → setup): создаст все листы. */
function setup() {
  const fresh = !ss_().getSheetByName('_use');
  Object.keys(HEAD).forEach(n => sheet_(n));
  // после обновления: индекс _use новый или пустой → заполняем по сохранениям всех игроков (один раз)
  if (fresh || sheet_('_use').getLastRow() < 2) Logger.log('_use: ' + rebuildUse() + ' игроков');
  ensureRequestSummary_();
  ensureDeclineSummary_();
  // 🔔 триггер раз в час → pushTick (старые того же имени — долой, без дублей). Первый запуск попросит права:
  // внешние запросы (Firebase) и триггеры — разреши ДО новой версии развёртывания
  if (typeof ScriptApp !== 'undefined') {
    ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'pushTick') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('pushTick').timeBased().everyHours(1).create();
  }
  Logger.log('✅ Готово. Теперь: Начать развертывание → Веб-приложение, доступ «Все».');
}

// ---------- Переезд (Ф6): режим сервера ----------
// Script Properties (⚙ Project settings → Script properties; читаются при КАЖДОМ запросе, нового развёртывания не нужно):
//   LTQ_MODE    — пусто = обычная работа | FROZEN | MOVED
//   LTQ_NEW_URL — адрес новой функции (https://europe-central2-lt-quest-9489c.cloudfunctions.net/api), нужен для MOVED
// Шаги переезда: 1) LTQ_MODE=FROZEN — пишущие запросы отвечают не-JSON текстом (клиент считает это сетевой ошибкой и
// сохранит позже), чтение работает; 2) выгрузка + импорт --diff + verify; 3) LTQ_NEW_URL=…, LTQ_MODE=MOVED — весь запрос
// пересылается в Firebase, ответ возвращается как есть; 4) триггер pushTick удалить (в FROZEN/MOVED он и так ничего не шлёт).
// Откат: стереть LTQ_MODE (значение) — снова работает таблица. FROZEN → обычный режим данных не теряет.
const FROZEN_TEXT = 'Обновляем сервер, 2–5 минут — прогресс на устройстве сохранён, он отправится сам';
// всё, что что-то пишет в таблицу (в том числе вход/регистрация: токен, счётчик неудач — иначе выдали бы токен, которого не будет в Firebase)
const WRITE_PATHS = ['request', 'decline', 'push-subscribe', 'push-state', 'push-off', 'register', 'login', 'logout', 'add-lesson',
  'append-lessons', 'delete-lesson', 'lessons-access', 'progress', 'session', 'last-input', 'report', 'day-report', 'admin-import'];
function mode_() {
  const m = String(PropertiesService.getScriptProperties().getProperty('LTQ_MODE') || '').trim().toUpperCase();
  return m === 'FROZEN' || m === 'MOVED' ? m : '';
}
function text_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT); }

// ---------- HTTP ----------
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return mode_() === 'MOVED' ? json_({ ok: true, app: 'lt-quest', moved: true }) : json_({ ok: true, app: 'lt-quest' }); }
// MOVED: тело запроса уходит в новый сервер как есть; не 200 / нет связи → тот же текст, что и в FROZEN (клиент повторит)
function forward_(raw) {
  try {
    const url = PropertiesService.getScriptProperties().getProperty('LTQ_NEW_URL');
    if (!url) return text_(FROZEN_TEXT);
    const r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'text/plain', payload: raw, muteHttpExceptions: true, followRedirects: true });
    return r.getResponseCode() === 200 ? ContentService.createTextOutput(r.getContentText()).setMimeType(ContentService.MimeType.JSON) : text_(FROZEN_TEXT);
  } catch (err) { return text_(FROZEN_TEXT); }
}
function doPost(e) {
  try {
    const raw = e.postData.contents;
    const mode = mode_();
    if (mode === 'MOVED') return forward_(raw);
    if (raw.length > MAX_REQUEST) return json_({ error: 'слишком большой запрос' });
    const req = JSON.parse(raw);
    const path = String(req.path || '');
    if (mode === 'FROZEN' && WRITE_PATHS.indexOf(path) >= 0) return text_(FROZEN_TEXT);
    return json_(route_(path, req.body || {}, req.token));
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  }
}

function route_(path, b, token) {
  // без входа (гость видит только общие уроки; с токеном — ещё и свои личные)
  if (path === 'lessons') return { lessons: lessonIndex_(optAuth_(token)) };
  if (path === 'lesson') return { lesson: getLesson_(b.id, optAuth_(token)) };
  if (path === 'request') return locked_(() => saveRequest_(optAuth_(token), b));
  if (path === 'decline') return locked_(() => saveDecline_(optAuth_(token), b));
  if (path === 'my-requests') return { requests: myRequests_(optAuth_(token), b.guest) };
  if (path === 'lessons-status') return { archived: archivedOf_(b.ids, optAuth_(token)) };
  // 🔔 напоминания (js/push.js): строка = FCM-токен; ник — только через вход
  if (path === 'push-info') return pushInfo_(optAuth_(token), b);
  if (path === 'push-subscribe') return locked_(() => pushSubscribe_(optAuth_(token), b));
  if (path === 'push-state') return locked_(() => pushState_(optAuth_(token), b));
  if (path === 'push-off') return locked_(() => pushOff_(b));
  if (path === 'leaderboard') return { players: leaderboard_() };
  if (path === 'register') return locked_(() => register_(b.nick, b.password));
  if (path === 'login') return locked_(() => login_(b.nick, b.password));
  // только для вошедших
  const me = auth_(token);
  switch (path) {
    case 'state': return state_(me);
    case 'srs': return { srs: loadSrs_(me) };          // 🔁 колода заново при возврате во вкладку (js/auth.js srsRefresh)
    case 'logout': return locked_(() => { deleteRowByKey_(sheet_('_tokens'), token); return { ok: true }; });
    case 'add-lesson': return locked_(() => addLesson_(me, b.pack));
    case 'append-lessons': return locked_(() => appendLessons_(me, b.ids, b.packs));
    case 'delete-lesson': return locked_(() => deleteLesson_(me, b.id));
    case 'lessons-access': return locked_(() => lessonsAccess_(me, b.ids, b.action));
    case 'lessons-usage': return lessonsUsage_(me, b.ids);
    case 'progress': return locked_(() => {
      const out = saveProgress_(me, b.progress, b.replace === true);
      if (Array.isArray(b.srs)) out.srs = saveSrs_(me, b.srs);
      return out;
    });
    case 'session': return locked_(() => saveSession_(me, b.session, b.xp));
    case 'last-input': return locked_(() => { setData_('l:' + me.id, String(b.text || '').slice(0, 50000)); return { ok: true }; });
    case 'report': return locked_(() => saveReport_(me, b));
    case 'day-report': return locked_(() => saveDayReport_(me, b));
    case 'admin-import': return locked_(() => adminImport_(me, b.lessons, b.publishNew === true));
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
// вход не обязателен: нет токена или он устарел → null (гость)
function optAuth_(token) {
  if (!token) return null;
  try { return auth_(token); } catch (e) { return null; }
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
    if (x.practice === false) s.practice = false;   // фраза только для чтения (упражнений по ней не будет)
    if (x.drill === false) s.drill = false;
    return s;
  });
  if (!sentences.length) throw new Error('в уроке нет предложений с lt и ru');
  const out = { pack: str_(p.pack || 'Урок', 80), declaredLevel: str_(p.level, 10), sentences: sentences };
  if (p.story === true) out.story = true;          // урок-история: сначала читаем целиком, потом упражнения
  if (p.source === 'text') out.source = 'text';    // вставлен простым текстом, перевод машинный
  if (CEFR_.indexOf(p.chLevel) >= 0) out.chLevel = p.chLevel;   // уровень всей главы (заявленный или по всем её фразам)
  const c = p.chapter;
  if (c && typeof c === 'object' && str_(c.title, 80) && Number(c.n) > 1 && Number(c.k) >= 1 && Number(c.k) <= Number(c.n)) {
    out.chapter = { title: str_(c.title, 80), k: Math.floor(Number(c.k)), n: Math.floor(Number(c.n)) };
    // продолжение чужой главы: ключ той главы (её уроки не трогаем — урок пристраивается в конец у тех, кто его видит)
    if (typeof c.base === 'string' && /^c\|[^|]{1,60}\|[^|]{1,80}\|\d{1,3}$/.test(c.base)) out.chapter.base = str_(c.base, 160);
  }
  return out;
}

const CEFR_ = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
/** Уровень урока: уровень главы → заявленный A1–C2 → автоматический. Сложность (score) всегда автоматическая. */
function lessonLevel_(p) {
  const lv = assessLevel_(p.sentences);
  const decl = String(p.declaredLevel || '').toUpperCase();
  return { level: p.chLevel || (CEFR_.indexOf(decl) >= 0 ? decl : lv.level), score: lv.score };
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

const L_COLS = 17;
const PRIVATE = 'личный', PUBLIC = 'общий';
// строки листа «Уроки» (с колонками доступа и главы; старые таблицы получают заголовки)
function lessonRows_() {
  const sh = sheet_('Уроки');
  ensureLessonHeaders_(sh);
  const last = sh.getLastRow();
  return { sh: sh, rows: last > 1 ? sh.getRange(2, 1, last - 1, L_COLS).getValues() : [] };
}
const isPrivateRow_ = r => String(r[12]).replace(/^'/, '') === PRIVATE;
const rowAuthor_ = r => String(r[5]).toLowerCase();
// кто видит урок: общий — все; личный — автор и админ
function canSee_(r, me) { return !isPrivateRow_(r) || (me && (rowAuthor_(r) === me.id || isAdmin_(me))); }
function lessonIndex_(me) {
  return lessonRows_().rows.filter(r => r[0] && canSee_(r, me)).map(r => {
    const o = {
      id: String(r[0]), emoji: String(r[1]), pack: String(r[2]).replace(/^'/, ''), level: String(r[3]), score: Number(r[4]),
      author: String(r[5]), count: Number(r[6]), created: r[7] ? new Date(r[7]).toISOString() : '', plays: Number(r[8]) || 0,
      story: String(r[11]) === 'история', access: isPrivateRow_(r) ? 'private' : 'public'
    };
    if (ADMINS.indexOf(rowAuthor_(r)) >= 0) o.byAdmin = true;   // автор — админ: в списке у ника значок 🛡
    const kn = /^(\d+)\/(\d+)$/.exec(String(r[14]).replace(/^'/, ''));
    if (r[13] && kn) { o.chapter = { title: String(r[13]).replace(/^'/, ''), k: +kn[1], n: +kn[2] }; o.chLevel = o.level; }
    if (o.chapter && r[16]) o.chapter.base = String(r[16]).replace(/^'/, '');
    if (r[15]) o.declaredLevel = String(r[15]);
    return o;
  }).reverse();
}
// строго: личный урок чужому игроку (и гостю) не отдаём — «урок не найден», как удалённый.
// Решает ячейка «Доступ» в листе «Уроки» (её можно поменять и руками).
function getLesson_(id, me) {
  id = str_(id, 40);
  const sh = sheet_('Уроки'), row = findRow_(sh, id);
  if (row && !canSee_(sh.getRange(row, 1, 1, L_COLS).getValues()[0], me)) throw new Error('урок не найден');
  const l = getBlob_('_lessons', id);
  if (!l) throw new Error('урок не найден');
  return l;
}
// В старых таблицах у листа «Уроки» нет колонок «Тип», «Доступ», «Глава», «Урок k/n», «Заявлен», «Продолжение» — дописываем заголовки.
function ensureLessonHeaders_(sh) {
  const h = HEAD['Уроки'], cur = sh.getRange(1, 1, 1, L_COLS).getValues()[0];
  for (let c = 12; c <= L_COLS; c++) if (cur[c - 1] !== h[c - 1]) sh.getRange(1, c).setValue(h[c - 1]).setFontWeight('bold');
}
function lessonHash_(p) { return sha_(p.sentences.map(s => s.lt.toLowerCase()).sort().join('|')).slice(0, 20); }
function lessonRowVals_(p) {
  return { emoji: cell_((p.sentences[0].emoji || [])[0] || '📘'), name: cell_(p.pack),
    preview: cell_(p.sentences.map(s => s.lt + ' — ' + s.ru).join('\n')) };
}
// колонки 13–17: Доступ, Глава, Урок k/n (текстом, иначе таблица сделает из 1/3 дату), Заявлен, Продолжение (ключ чужой главы)
function lessonExtraVals_(p) {
  const c = p.chapter;
  return [p.private ? PRIVATE : PUBLIC, c ? cell_(c.title) : '', c ? "'" + c.k + '/' + c.n : '', str_(p.declaredLevel, 10), c && c.base ? cell_(c.base) : ''];
}
// private: true — урок личный (новый клиент шлёт так по умолчанию); нет поля — общий, как раньше
function addLesson_(me, raw) {
  const p = cleanPack_(raw);
  p.private = !!(raw && raw.private === true);
  const hash = lessonHash_(p);
  // такой же урок ищем только среди общих и своих: чужой личный не должен «просвечивать»
  const dup = lessonRows_().rows.find(r => r[0] && r[10] === hash && (!isPrivateRow_(r) || rowAuthor_(r) === me.id));
  if (dup) return { duplicate: true, lesson: getLesson_(String(dup[0]), me) };
  const cache = CacheService.getScriptCache();
  const ck = 'lc:' + me.id + ':' + new Date().toISOString().slice(0, 10);
  const cnt = Number(cache.get(ck) || 0);
  const limit = LESSONS_PER_DAY_FOR[me.id] || LESSONS_PER_DAY;
  if (cnt >= limit) throw new Error('лимит: не больше ' + limit + ' уроков в день');
  cache.put(ck, String(cnt + 1), 21600);

  return { duplicate: false, lesson: insertLesson_(me, p, hash) };
}
function insertLesson_(me, p, hash) {
  const lv = lessonLevel_(p);
  const id = 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const lesson = Object.assign(p, { id: id, level: lv.level, score: lv.score, author: me.nick, created: new Date().toISOString() });
  if (!lesson.private) delete lesson.private;
  putBlob_('_lessons', id, lesson);
  const v = lessonRowVals_(p);
  const sh = lessonRows_().sh;
  sh.appendRow([id, v.emoji, v.name, lv.level, lv.score, me.nick, p.sentences.length, new Date(), 0, v.preview, hash, p.story ? 'история' : '']
    .concat(lessonExtraVals_(p)));
  return lesson;
}

/**
 * Админ: загрузить много уроков разом. Урок из списка ищется в базе по id → по названию → по набору фраз.
 * Нашёлся — обновляется (id, автор, «сыграно», доступ и прогресс игроков сохраняются); не нашёлся — добавляется
 * 🔒 личным (publishNew — 🌐 общим).
 */
function adminImport_(me, list, publishNew) {
  if (!isAdmin_(me)) throw new Error('только для админа');
  if (!Array.isArray(list) || !list.length) throw new Error('нужен список уроков');
  const res = { added: [], updated: [], unchanged: [], errors: [] };
  const sh = lessonRows_().sh;
  const plainName = s => String(s).replace(/^'/, '');
  list.slice(0, 100).forEach(raw => {
    const name = str_(raw && raw.pack || '?', 80);
    try {
      const p = cleanPack_(raw);
      const hash = lessonHash_(p);
      const last = sh.getLastRow();
      const rows = last > 1 ? sh.getRange(2, 1, last - 1, L_COLS).getValues() : [];
      let idx = raw.id ? rows.findIndex(r => String(r[0]) === String(raw.id)) : -1;
      if (idx < 0) idx = rows.findIndex(r => plainName(r[2]) === p.pack);
      if (idx < 0) idx = rows.findIndex(r => r[10] === hash);
      // новый урок из админского импорта — личный (как у всех), пока админ не отметил «сразу опубликовать»
      // (publishNew) или в самом уроке не сказано private: false
      if (idx < 0) { p.private = raw.private === true || (raw.private !== false && !publishNew); insertLesson_(me, p, hash); res.added.push(p.pack); return; }
      const r = rows[idx], row = idx + 2, id = String(r[0]);
      const old = getBlob_('_lessons', id) || {};
      p.private = typeof raw.private === 'boolean' ? raw.private : isPrivateRow_(r);   // доступ сохраняется
      if (old.pack === p.pack && JSON.stringify(old.sentences) === JSON.stringify(p.sentences) && !!old.private === p.private) { res.unchanged.push(p.pack); return; }
      const lv = lessonLevel_(p);
      const lesson = Object.assign(p, { id: id, level: lv.level, score: lv.score, author: old.author || String(r[5]),
        created: old.created || '', updated: new Date().toISOString() });
      if (!lesson.private) delete lesson.private;
      putBlob_('_lessons', id, lesson);
      const v = lessonRowVals_(p);
      sh.getRange(row, 2, 1, 6).setValues([[v.emoji, v.name, lv.level, lv.score, lesson.author, p.sentences.length]]);
      sh.getRange(row, 10, 1, 8).setValues([[v.preview, hash, p.story ? 'история' : ''].concat(lessonExtraVals_(p))]);
      res.updated.push(p.pack);
    } catch (e) {
      res.errors.push({ pack: name, error: String(e && e.message || e) });
    }
  });
  return res;
}
/**
 * Дописать уроки в конец СВОЕЙ главы (ответ 8а): ids — все уроки главы (k = 1…n), packs — новые уроки по порядку.
 * Новые получают k = n+1…n+m, у старых n меняется на n+m: название «… · Урок k/N», колонка «Урок k/n», блоб урока.
 * Ключ главы (автор + название) тот же; если с новым хвостом название не влезает в 80 знаков — оно укорачивается у всех.
 * Один id урока БЕЗ главы = продолжить отдельный урок: он становится «Урок 1/N», его название — название главы.
 */
function appendLessons_(me, ids, packs) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 200) throw new Error('нужны уроки главы');
  if (!Array.isArray(packs) || !packs.length || packs.length > 30) throw new Error('нужны новые уроки');
  const t = lessonRows_(), rows = ids.map(id => t.rows.findIndex(r => String(r[0]) === String(id)));
  if (rows.some(i => i < 0)) throw new Error('урок главы не найден');
  if (rows.some(i => rowAuthor_(t.rows[i]) !== me.id)) throw new Error('дописать можно только в свою главу');
  let chs = rows.map(i => { const kn = /^(\d+)\/(\d+)$/.exec(String(t.rows[i][14]).replace(/^'/, '')); return { title: String(t.rows[i][13]).replace(/^'/, ''), k: kn ? +kn[1] : 0, n: kn ? +kn[2] : 0 }; });
  if (ids.length === 1) {   // отдельный урок (не глава и не продолжение чужой главы)
    const r = t.rows[rows[0]];
    if (chs[0].title || String(r[16] || '').replace(/^'/, '')) throw new Error('это не отдельный урок');
    chs = [{ title: String(r[2]).replace(/^'/, '').trim() || 'Глава', k: 1, n: 1 }];
  }
  const n = chs[0].n, ks = chs.map(c => c.k).sort((a, b) => a - b);
  if (!chs[0].title || chs.some(c => c.title !== chs[0].title || c.n !== n) || ks.join() !== Array.from({ length: n }, (_, i) => i + 1).join())
    throw new Error('это не целая глава');
  const clean = packs.map(cleanPack_), N = n + clean.length;
  const cache = CacheService.getScriptCache(), ck = 'lc:' + me.id + ':' + new Date().toISOString().slice(0, 10);
  const cnt = Number(cache.get(ck) || 0), limit = LESSONS_PER_DAY_FOR[me.id] || LESSONS_PER_DAY;
  if (cnt + clean.length > limit) throw new Error('лимит: не больше ' + limit + ' уроков в день');
  cache.put(ck, String(cnt + clean.length), 21600);
  // the chapter's title (column «Глава», the key of the chapter) never changes; only the full lesson NAME is cut to 80
  const title = chs[0].title, tail = ' · Урок ' + N + '/' + N;
  const nameTitle = title.length + tail.length <= 80 ? title : title.slice(0, 80 - tail.length - 1).trim() + '…';
  const renamed = [];
  rows.forEach((i, j) => {
    const id = String(t.rows[i][0]), k = chs[j].k, name = nameTitle + ' · Урок ' + k + '/' + N;
    t.sh.getRange(i + 2, 3).setValue(cell_(name));
    t.sh.getRange(i + 2, 14, 1, 2).setValues([[cell_(title), "'" + k + '/' + N]]);
    const l = getBlob_('_lessons', id);
    if (l) { l.pack = name; l.chapter = { title: title, k: k, n: N }; putBlob_('_lessons', id, l); }
    renamed.push({ id: id, pack: name, chapter: { title: title, k: k, n: N } });
  });
  const priv = isPrivateRow_(t.rows[rows[0]]);
  const added = clean.map((p, j) => {
    p.pack = nameTitle + ' · Урок ' + (n + j + 1) + '/' + N;
    p.chapter = { title: title, k: n + j + 1, n: N };
    p.private = packs[j] && packs[j].private === false ? false : priv;
    return insertLesson_(me, p, lessonHash_(p));
  });
  return { lessons: added, renamed: renamed };
}
function deleteLesson_(me, id) {
  const r = lessonsAccess_(me, [id], 'delete');
  if (r.errors.length) throw new Error(r.errors[0].error);
  return { ok: true };
}
/**
 * Доступ к урокам: action = publish (общий: видят все, и гости) | hide (личный: видит только автор; у других игроков
 * урок пропадает из списка и не открывается, их карточки в SRS остаются) | delete. Может автор урока или админ.
 */
function lessonsAccess_(me, ids, action) {
  if (['publish', 'hide', 'delete'].indexOf(action) < 0) throw new Error('неизвестное действие');
  if (!Array.isArray(ids) || !ids.length) throw new Error('нужен список уроков');
  const res = { done: [], errors: [] };
  ids.slice(0, 200).forEach(raw => {
    const id = str_(raw, 40);
    const t = lessonRows_(), i = t.rows.findIndex(r => String(r[0]) === id);
    if (i < 0 || !canSee_(t.rows[i], me)) { res.errors.push({ id: id, error: 'урок не найден' }); return; }
    // владелец главы может убрать из неё чужой урок-продолжение (ключ «c|автор|…» в колонке «Продолжение»)
    const baseOwner = String(t.rows[i][16] || '').replace(/^'/, '').split('|')[1] || '';
    if (action === 'delete' && baseOwner && baseOwner === me.id) { /* можно */ }
    else if (rowAuthor_(t.rows[i]) !== me.id && !isAdmin_(me)) {
      res.errors.push({ id: id, error: action === 'delete' ? 'удалить урок может только его автор' : 'менять доступ может только автор' }); return;
    }
    if (action === 'delete') {
      const r = t.rows[i];
      sheet_('_deleted').appendRow([id, cell_(String(r[5])), cell_(String(r[2]).replace(/^'/, '')), new Date(), cell_(me.nick)]);
      t.sh.deleteRow(i + 2);
      deleteRowByKey_(sheet_('_lessons'), id);
    } else {
      const priv = action === 'hide';
      const l = getBlob_('_lessons', id);
      if (l) { if (priv) l.private = true; else delete l.private; putBlob_('_lessons', id, l); }
      t.sh.getRange(i + 2, 13).setValue(priv ? PRIVATE : PUBLIC);
    }
    res.done.push(id);
  });
  return res;
}

// ---------- _use: у кого урок в попытках / пройден ----------
// Строка на игрока: id | ,L1,L2, (незаконченные попытки) | ,L3, (пройдены — из progress.sessions).
// Пишется при каждом сохранении попытки / прогресса (одна строка), читается одним диапазоном — быстро при любом числе игроков.
const LESSON_ID_RE = /^L[0-9a-z]{4,30}$/;
// id серверных уроков: из пройденных (progress) и/или из начатых попыток (session)
function useIds_(progress, session) {
  const out = {};
  if (progress && Array.isArray(progress.sessions)) progress.sessions.forEach(x => { const id = String(x && x.lessonId || ''); if (LESSON_ID_RE.test(id)) out[id] = 1; });
  if (session && Array.isArray(session.attempts)) session.attempts.forEach(a => { const id = String(a && a.key || ''); if (LESSON_ID_RE.test(id)) out[id] = 1; });
  return Object.keys(out);
}
const useCell_ = ids => ids.length ? (',' + ids.join(',') + ',').slice(0, 45000) : '';
function setUse_(pid, col, ids) {
  const sh = sheet_('_use');
  const row = findRow_(sh, pid);
  if (row) sh.getRange(row, col).setValue(useCell_(ids));
  else if (ids.length) { const r = [pid, '', '']; r[col - 1] = useCell_(ids); sh.appendRow(r); }
}
/** Заново собрать _use по всем сохранениям (_data: p:<id> — прогресс, s:<id> — попытки). setup() зовёт сама, если _use пуст. */
function rebuildUse() {
  const data = sheet_('_data'), last = data.getLastRow();
  const per = {};
  if (last > 1) data.getRange(2, 1, last - 1, 1).getValues().forEach((k, i) => {
    const m = /^([ps]):(.+)$/.exec(String(k[0]));
    if (!m) return;
    let v = null;
    try { v = decode_(data.getRange(i + 2, 1, 1, data.getLastColumn()).getValues()[0]); } catch (e) { return; }
    const u = per[m[2]] = per[m[2]] || ['', ''];
    if (m[1] === 'p') u[1] = useCell_(useIds_(v, null)); else u[0] = useCell_(useIds_(null, v));
  });
  const sh = sheet_('_use');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).clearContent();
  const rows = Object.keys(per).filter(id => per[id][0] || per[id][1]).map(id => [id, per[id][0], per[id][1]]);
  if (rows.length) sh.getRange(2, 1, rows.length, 3).setValues(rows);
  return rows.length;
}
/**
 * Перед 🔒 скрыть / 🗑 удалить: у скольких ДРУГИХ игроков (не автор урока и не тот, кто спрашивает) эти уроки
 * в незаконченных попытках и у скольких пройдены. Каждый игрок считается один раз на всю главу.
 */
function lessonsUsage_(me, ids) {
  if (!Array.isArray(ids) || !ids.length) throw new Error('нужен список уроков');
  const t = lessonRows_(), skip = {};
  skip[me.id] = 1;
  const want = ids.slice(0, 200).map(x => str_(x, 40)).filter(id => {
    const r = t.rows.find(x => String(x[0]) === id);
    if (!r || !canSee_(r, me)) return false;
    if (rowAuthor_(r) !== me.id && !isAdmin_(me)) throw new Error('это может только автор урока');
    skip[rowAuthor_(r)] = 1;
    return true;
  });
  const sh = sheet_('_use'), last = sh.getLastRow();
  let attempts = 0, done = 0;
  if (last > 1 && want.length) sh.getRange(2, 1, last - 1, 3).getValues().forEach(r => {
    if (!r[0] || skip[String(r[0])]) return;
    const has = cell => want.some(id => String(cell).indexOf(',' + id + ',') >= 0);
    if (has(r[1])) attempts++;
    if (has(r[2])) done++;
  });
  return { attempts: attempts, done: done };
}
// уроки, которые игрок уже начинал / проходил, а теперь не видит: hidden — строка есть, но личная; deleted — строки нет
function archivedOf_(ids, me) {
  ids = (Array.isArray(ids) ? ids : []).slice(0, 2000).map(x => String(x)).filter(id => LESSON_ID_RE.test(id));
  if (!ids.length) return [];
  const rows = {};
  lessonRows_().rows.forEach(r => { if (r[0]) rows[String(r[0])] = r; });
  // автор и название: у скрытого — из его строки, у удалённого — из _deleted (уроки, удалённые до этого, — без автора).
  // Только вошедшему игроку, у которого этот урок был (_use: начат или пройден) или который сам его автор: по одному
  // id личного урока посторонний не узнает ни названия, ни автора.
  let mine = '';
  if (me) { const sh = sheet_('_use'), row = findRow_(sh, me.id); if (row) mine = sh.getRange(row, 2, 1, 2).getValues()[0].join(''); }
  const mayKnow = (id, author) => !!me && (mine.indexOf(',' + id + ',') >= 0 || String(author || '').toLowerCase() === me.id);
  const gone = {}, need = ids.filter(id => !rows[id]);
  if (need.length) {
    const sh = sheet_('_deleted'), last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, 5).getValues().forEach(r => { gone[String(r[0])] = { author: String(r[1]).replace(/^'/, ''), title: String(r[2]).replace(/^'/, ''), by: String(r[4] || '').replace(/^'/, '') }; });
  }
  return ids.filter(id => !rows[id] || !canSee_(rows[id], me)).map(id => {
    const o = { id: id, why: rows[id] ? 'hidden' : 'deleted' };
    const info = rows[id] ? { author: String(rows[id][5]), title: String(rows[id][2]).replace(/^'/, '') } : gone[id];
    if (info && info.author && mayKnow(id, info.author)) {
      o.author = info.author; o.title = info.title;
      if (info.by && info.by.toLowerCase() !== info.author.toLowerCase()) o.by = ADMINS.indexOf(info.by.toLowerCase()) >= 0 ? 'admin' : 'owner';   // не сам автор
    }
    return o;
  });
}

// ---------- запросы: опрос «загрузить книгу / больше уроков» ----------
const REQ_FIELDS = ['type', 'volume', 'how', 'payBook', 'payMonth', 'perDay'];   // колонки 3–8 листа «Запросы»
const REQ_PER_DAY = 10;
// варианты ответов — для листа «Запросы — итоги» (клиент шлёт те же тексты, js/asks.js)
const REQ_OPTIONS = {
  type: ['книга', 'статьи / новости', 'учебник', 'субтитры / песни', 'другое'],
  volume: ['до 10 страниц', '10–100 страниц', '100–300 страниц', 'больше 300 страниц'],
  how: ['главами с упражнениями', 'только чтение с переводом', 'самые нужные фразы', 'не знаю'],
  payBook: ['0 — только бесплатно', 'до 2 €', '2–5 €', '5–10 €', 'больше 10 €'],
  payMonth: ['только бесплатно', 'до 3 € в месяц', '3–10 € в месяц', 'больше 10 € в месяц'],
  perDay: ['до 5', '5–20', '20–50', 'больше 50']
};
// гость пишет под ником «гость·xxxx» (xxxx — случайный код этого браузера)
function requestNick_(me, guest) {
  if (me) return me.nick;
  const g = String(guest || '').toLowerCase().replace(/[^0-9a-z]/g, '').slice(0, 8);
  if (g.length < 4) throw new Error('нет кода гостя');
  return 'гость·' + g;
}
function saveRequest_(me, b) {
  const nick = requestNick_(me, b.guest);
  const cache = CacheService.getScriptCache();
  const ck = 'rq:' + nick.toLowerCase() + ':' + new Date().toISOString().slice(0, 10);
  const cnt = Number(cache.get(ck) || 0);
  if (cnt >= REQ_PER_DAY) throw new Error('лимит: не больше ' + REQ_PER_DAY + ' запросов в день');
  cache.put(ck, String(cnt + 1), 21600);
  const vals = REQ_FIELDS.map(f => cell_(str_(b[f], 60)));
  if (!vals.some(Boolean) && !str_(b.comment, 1)) throw new Error('пустой запрос');
  sheet_('Запросы').appendRow(["'" + new Date().toISOString(), cell_(nick)].concat(vals,
    [cell_(str_(b.comment, 1000)), cell_(str_(b.from, 40)), me ? 'аккаунт' : 'гость']));
  ensureRequestSummary_();
  return { ok: true, nick: nick };
}
function myRequests_(me, guest) {
  const nick = requestNick_(me, guest);
  const sh = sheet_('Запросы'), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 11).getValues().filter(r => String(r[1]).replace(/^'/, '') === nick).map(r => ({
    date: String(r[0]).replace(/^'/, ''), type: String(r[2]), volume: String(r[3]), how: String(r[4]), payBook: String(r[5]),
    payMonth: String(r[6]), perDay: String(r[7]), comment: String(r[8]).replace(/^'/, ''), from: String(r[9])
  })).reverse().slice(0, 50);
}
// лист «Запросы — итоги»: сколько раз выбран каждый ответ. Готовые числа, без формул (формулы ломались
// от локали таблицы: ru/lt ждут «;» между аргументами) — пересчёт при каждом новом ответе и в setup()
function ensureRequestSummary_() {
  const title = { type: 'Тип', volume: 'Объём', how: 'Как обработать', payBook: 'Оплата за книгу', payMonth: 'Оплата в месяц', perDay: 'Уроков в день' };
  const data = summaryData_('Запросы', 8), n = {};
  data.forEach(r => REQ_FIELDS.forEach((f, i) => { const k = f + '\u0000' + plain_(r[2 + i]); n[k] = (n[k] || 0) + 1; }));
  const rows = [['Вопрос', 'Ответ', 'Сколько раз']];
  REQ_FIELDS.forEach(f => REQ_OPTIONS[f].forEach(o => rows.push([title[f], o, n[f + '\u0000' + o] || 0])));
  rows.push(['Всего запросов', '', data.length]);
  writeSummary_('Запросы — итоги', rows);
}
// строки данных листа (без заголовка и пустых — по колонке «Ник»)
function summaryData_(name, cols) {
  const sh = ss_().getSheetByName(name), last = sh ? sh.getLastRow() : 0;
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, cols).getValues().filter(r => plain_(r[1]));
}
function plain_(v) { return String(v == null ? '' : v).replace(/^'/, '').trim(); }
// переписать лист итогов целиком (старые формулы и лишние строки — стираются)
function writeSummary_(name, rows) {
  const sh = ss_().getSheetByName(name) || ss_().insertSheet(name), w = rows[0].length;
  const old = sh.getLastRow();
  if (old) sh.getRange(1, 1, old, Math.max(w, 3)).clearContent();
  sh.getRange(1, 1, rows.length, w).setValues(rows);
  sh.getRange(1, 1, 1, w).setFontWeight('bold');
  sh.setFrozenRows(1);
}

// ---------- «Отказы»: почему игрок не стал сохранять сайт (js/savesite.js) ----------
// варианты — те же тексты, что у клиента (DECLINE_OPTIONS); несколько ответов в одной ячейке через «; »
const DECLINE_OPTIONS = ['Не понял, как это сделать', 'Сохраню потом сам', 'Уже есть закладка', 'Не буду сюда возвращаться', 'Игра не понравилась', 'Другое'];
const DECLINE_PER_DAY = 5;
function saveDecline_(me, b) {
  const nick = requestNick_(me, b.guest);
  const cache = CacheService.getScriptCache();
  const ck = 'dc:' + nick.toLowerCase() + ':' + new Date().toISOString().slice(0, 10);
  const cnt = Number(cache.get(ck) || 0);
  if (cnt >= DECLINE_PER_DAY) throw new Error('лимит: не больше ' + DECLINE_PER_DAY + ' ответов в день');
  cache.put(ck, String(cnt + 1), 21600);
  const why = (Array.isArray(b.why) ? b.why : []).map(x => String(x)).filter(x => DECLINE_OPTIONS.indexOf(x) >= 0);
  const better = str_(b.better, 1000);
  if (!why.length && !better) throw new Error('пустой ответ');
  const from = ['first', 'left', 'profile', 'again'].indexOf(b.from) >= 0 ? { first: 'после первого урока', left: 'вернулся посреди урока', profile: 'из профиля', again: 'повторный вопрос' }[b.from] : '';
  const dev = ['android', 'ios', 'pc', 'inapp', 'firefox', 'macsafari'].indexOf(b.device) >= 0 ? b.device : '';
  sheet_('Отказы').appendRow(["'" + new Date().toISOString(), cell_(nick), why.join('; '), cell_(better), from, dev, me ? 'аккаунт' : 'гость']);
  ensureDeclineSummary_();
  return { ok: true };
}
// лист «Отказы — итоги»: сколько раз выбран каждый ответ (в ячейке их может быть несколько, через «; »). Готовые числа
function ensureDeclineSummary_() {
  const data = summaryData_('Отказы', 3), n = {};
  data.forEach(r => plain_(r[2]).split(/;\s*/).forEach(o => { if (o) n[o] = (n[o] || 0) + 1; }));
  const rows = [['Почему не сохранил', 'Сколько раз']];
  DECLINE_OPTIONS.forEach(o => rows.push([o, n[o] || 0]));
  rows.push(['Всего ответов', data.length]);
  writeSummary_('Отказы — итоги', rows);
}

// ---------- 🔔 напоминания (js/push.js) ----------
// Строка листа «Пуши» = одно устройство, ключ — FCM-токен: только это устройство его знает → никто не отпишет и не
// перепишет чужого. Ник берётся только из токена входа (body.nick не читается); гость — без ника; «Выйти» → следующий
// push-state придёт без входа → ник стирается, подписка остаётся гостевой. Отправка — ниже (pushTick, задача 11в).
const PUSH_FREQ = ['3d', '1d', '2d', '2w', '1w', '2m', '1m'];
const PUSH_HOURS_3D = [9, 14, 19];      // 3 раза в день: утро / день / вечер (местное время)
const PUSH_DAYS = { '1d': 1, '2d': 2, '1w': 7, '2m': 15, '1m': 30 };
const PUSH_QUIET_FROM = 22, PUSH_QUIET_TO = 8;   // тихие часы 22–8: свой час — только 8…21
const PUSH_COL = { nick: 2, freq: 3, hour: 4, tz: 5, snap: 6, created: 7, updated: 8, sent: 9, next: 10, anchor: 11 };
const PUSH_RE = /^[\w:\-]{20,400}$/;
function pushToken_(t) {
  const s = String(t || '');
  if (!PUSH_RE.test(s)) throw new Error('push: плохой токен');
  return s;
}
function pushFreq_(f) { return PUSH_FREQ.indexOf(f) >= 0 ? f : '1d'; }
function pushHour_(h) { h = Math.round(Number(h)); return h >= PUSH_QUIET_TO && h < PUSH_QUIET_FROM ? h : 19; }
function pushTz_(tz) {
  tz = String(tz || '').slice(0, 60);
  try { if (tz) { tzParts_(Date.now(), tz); return tz; } } catch (e) { }
  return 'UTC';
}
// местные дата и время в поясе tz
function tzParts_(ms, tz) {
  const o = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })
    .formatToParts(new Date(ms)).forEach(p => { o[p.type] = p.value; });
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) };
}
// местное время «день + час» в поясе tz → мс (UTC); переход на летнее время учтён (две поправки)
function tzMs_(y, m, d, h, tz) {
  const want = Date.UTC(y, m - 1, d, h);
  let t = want;
  for (let i = 0; i < 3; i++) { const p = tzParts_(t, tz); t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi); }
  return t;
}
function dayStr_(y, m, d) { const x = new Date(Date.UTC(y, m - 1, d)); return x.toISOString().slice(0, 10); }
/**
 * Когда следующее напоминание (мс, UTC). Её же берёт отправка (pushTickAt_).
 *   freq: 3d (9, 14, 19) | 1d | 2d (через день) | 2w (пн и чт — каждые 3–4 дня) | 1w | 2m (15 дней) | 1m (30 дней)
 *   hour: местный час для ≤ 1/день (8…21); tz: часовой пояс игрока (Intl); from: «сейчас», мс
 *   lastSent: когда слали в последний раз (мс); anchor: с какого момента считать (подписка / смена частоты или часа).
 *   Отсчёт — от более позднего из них, НИКОГДА от «сейчас»: иначе заход в игру чаще интервала отодвигал бы напоминание
 *   навсегда. Редкие (2d / 1w / 2m / 1m) — только дни «отсчёт + k × интервал»; пропущенный день → следующий из них.
 *   skipDay: местный день «YYYY-MM-DD», когда не слать (сейчас не используется: шлём и тем, кто сегодня занимался)
 */
function pushNext_(freq, hour, tz, from, lastSent, skipDay, anchor) {
  freq = pushFreq_(freq); hour = pushHour_(hour); tz = pushTz_(tz);
  const useSent = !!lastSent && lastSent >= (anchor || 0);
  const s = tzParts_(useSent ? lastSent : (anchor || from), tz);
  const lastDay = lastSent ? (p => dayStr_(p.y, p.m, p.d))(tzParts_(lastSent, tz)) : '';
  const n = PUSH_DAYS[freq] || 1, daily = freq === '3d' || freq === '1d' || freq === '2w';
  const step = daily ? 1 : n;
  const first = freq === '3d' ? 0 : daily ? (useSent ? 1 : 0) : n;
  const hours = freq === '3d' ? PUSH_HOURS_3D : [hour];
  // старый отсчёт: сразу к сегодняшнему дню (тот же шаг «отсчёт + k × интервал»), а не по дню от него
  const nw = tzParts_(from, tz), diff = Math.round((Date.UTC(nw.y, nw.m - 1, nw.d) - Date.UTC(s.y, s.m - 1, s.d)) / 86400000);
  for (let k = Math.max(0, Math.floor((diff - first) / step) - 1), end = k + 400; k < end; k++) {
    const dt = new Date(Date.UTC(s.y, s.m - 1, s.d + first + k * step));
    const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), day = dayStr_(y, m, d);
    if (day === skipDay || (lastDay && day < lastDay)) continue;
    if (freq === '2w' && [1, 4].indexOf(dt.getUTCDay()) < 0) continue;
    for (let i = 0; i < hours.length; i++) {
      const t = tzMs_(y, m, d, hours[i], tz);
      if (t > from && (!lastSent || t > lastSent)) return t;
    }
  }
  return from + 86400000;
}
// снимок от клиента: только известные поля, без ника и текстов уроков
function pushSnap_(s) {
  s = s && typeof s === 'object' ? s : {};
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const out = {
    tz: pushTz_(s.tz),
    last: DAY.test(String(s.last || '')) ? String(s.last) : '',
    due: (Array.isArray(s.due) ? s.due : []).slice(0, 31).map(x => Math.max(0, Math.min(99999, Math.round(Number(x)) || 0))),
    allDone: s.allDone === true
  };
  if (s.next && s.next.title) out.next = { title: str_(s.next.title, 120) };
  if (s.streak) out.streak = { count: Math.max(0, Math.round(Number(s.streak.count)) || 0), last: DAY.test(String(s.streak.last || '')) ? String(s.streak.last) : '' };
  return out;
}
// строка по токену: сравнение без защитного апострофа (токен может начинаться с «-» → пишется через cell_)
function pushRow_(fcm) {
  const sh = sheet_('Пуши'), last = sh.getLastRow();
  if (last < 2) return 0;
  const col = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < col.length; i++) if (plain_(col[i][0]) === fcm) return i + 2;
  return 0;
}
function pushRead_(row) { return pushParse_(sheet_('Пуши').getRange(row, 1, 1, 11).getValues()[0]); }
// строка листа (массив из 11 ячеек) → подписка; created — как в ячейке (пишется обратно), createdMs / updated — мс
function pushParse_(r) {
  const t = v => { const x = new Date(plain_(v)).getTime(); return isNaN(x) ? 0 : x; };
  let snap = {}; try { snap = JSON.parse(plain_(r[5]) || '{}') || {}; } catch (e) { }
  return { fcm: plain_(r[0]), freq: pushFreq_(String(r[2])), hour: pushHour_(r[3]), tz: pushTz_(r[4]), nick: plain_(r[1]), sent: t(r[8]), next: t(r[9]),
    created: r[6], createdMs: t(r[6]), updated: t(r[7]), anchor: t(r[10]) || t(r[6]), snap: snap };
}
const iso_ = ms => "'" + new Date(ms).toISOString();
// путь push-info: сервер это умеет (старый ответит «unknown path» → клиент 🔔 не предлагает);
// mine — подписка этого устройства (по токену), acct — настройки аккаунта с другого устройства (значок iPhone)
function pushInfo_(me, b) {
  const out = { ok: true, freqs: PUSH_FREQ, mine: null, acct: null };
  if (b && PUSH_RE.test(String(b.fcm || ''))) {
    const row = pushRow_(String(b.fcm));
    if (row) { const p = pushRead_(row); out.mine = { freq: p.freq, hour: p.hour, next: p.next }; }
  }
  if (me) {
    const sh = sheet_('Пуши'), last = sh.getLastRow();
    if (last >= 2) {
      const rows = sh.getRange(2, 1, last - 1, 4).getValues();
      for (let i = rows.length - 1; i >= 0; i--) if (plain_(rows[i][1]) === me.nick) { out.acct = { freq: pushFreq_(String(rows[i][2])), hour: pushHour_(rows[i][3]) }; break; }
    }
  }
  return out;
}
// новых подписок (новых строк): не больше PUSH_NEW_PER_MIN в минуту и PUSH_NEW_PER_6H за 6 часов на всех — против заливки
// листа мусором. Счётчики в кэше, без запросов наружу → подписка не медленнее; смена частоты / часа и обновление токена
// не считаются. Окна фиксированные (минута / 6 ч по часам сервера)
const PUSH_NEW_PER_MIN = 20, PUSH_NEW_PER_6H = 300;
function pushNewLimit_(now) {
  const c = CacheService.getScriptCache(), km = 'push:new:' + Math.floor(now / 60000), kh = 'push:new:6h:' + Math.floor(now / 21600000);
  const m = Number(c.get(km)) || 0, h = Number(c.get(kh)) || 0;
  if (m >= PUSH_NEW_PER_MIN || h >= PUSH_NEW_PER_6H) throw new Error('Сейчас слишком много новых подписок — попробуй ' + (m >= PUSH_NEW_PER_MIN ? 'через минуту' : 'позже'));
  c.put(km, String(m + 1), 120); c.put(kh, String(h + 1), 21600);
}
// путь push-subscribe {fcm, freq, hour, tz, snap, old}: включить / изменить; old — прежний токен этого устройства (сменился)
function pushSubscribe_(me, b) {
  const fcm = pushToken_(b.fcm), freq = pushFreq_(b.freq), hour = pushHour_(b.hour), snap = pushSnap_(b.snap);
  const tz = pushTz_(b.tz || snap.tz), now = Date.now(), sh = sheet_('Пуши');
  // прежний токен этого устройства: его строка уходит, отсчёт и «когда слали» переходят в новую
  let prev = null;
  if (b.old && b.old !== fcm && PUSH_RE.test(String(b.old))) {
    const orow = pushRow_(String(b.old));
    if (orow) { prev = pushRead_(orow); sh.deleteRow(orow); }
  }
  const row = pushRow_(fcm);
  if (row) prev = pushRead_(row);
  if (!prev) pushNewLimit_(now);
  // отсчёт: прежний, если частота и час те же; новая частота / час (или новая подписка) → с этого момента
  const same = prev && prev.freq === freq && prev.hour === hour;
  const anchor = same ? (prev.anchor || now) : now, sent = prev ? prev.sent : 0;
  const next = pushNext_(freq, hour, tz, now, sent, '', anchor);
  const created = prev && prev.created ? prev.created : iso_(now);
  const vals = [me ? cell_(me.nick) : '', freq, hour, tz, JSON.stringify(snap), created, iso_(now), sent ? iso_(sent) : '', iso_(next), iso_(anchor)];
  if (row) sh.getRange(row, 2, 1, 10).setValues([vals]); else sh.appendRow([cell_(fcm)].concat(vals));
  return { ok: true, next: next, freq: freq, hour: hour };
}
// путь push-state {fcm, snap}: свежий снимок (при входе / после урока); ник — по входу (вышел → стирается)
function pushState_(me, b) {
  const fcm = pushToken_(b.fcm), row = pushRow_(fcm);
  if (!row) return { ok: false, missing: true };
  const sh = sheet_('Пуши'), p = pushRead_(row), snap = pushSnap_(b.snap), tz = pushTz_(b.snap && b.snap.tz || p.tz), now = Date.now();
  const next = pushNext_(p.freq, p.hour, tz, now, p.sent, '', p.anchor);
  sh.getRange(row, PUSH_COL.nick).setValue(me ? cell_(me.nick) : '');
  sh.getRange(row, PUSH_COL.tz, 1, 2).setValues([[tz, JSON.stringify(snap)]]);
  sh.getRange(row, PUSH_COL.updated).setValue(iso_(now));
  sh.getRange(row, PUSH_COL.next).setValue(iso_(next));
  return { ok: true, next: next, freq: p.freq, hour: p.hour };
}
// путь push-off {fcm}: выключить на этом устройстве
function pushOff_(b) {
  const row = pushRow_(pushToken_(b.fcm));
  if (row) sheet_('Пуши').deleteRow(row);
  return { ok: true };
}

// ---------- 🔔 отправка (задача 11в): триггер раз в час → Firebase Cloud Messaging HTTP v1 ----------
// Ключ — Script Properties «FCM_SA» = весь JSON ключа сервисного аккаунта (gas/FIREBASE.md). Нет ключа → молчим (Logger).
// Ключ нигде не логируется и клиенту не отдаётся. Сообщение — только data (sw.js сам показывает уведомление).
const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging', FCM_OAUTH = 'https://oauth2.googleapis.com/token';
// повтор — через 50 мин (триггер раз в час «гуляет» по минутам: с 60 мин вышло бы 2 ч); тихие часы: слот, пропущенный
// опоздавшим триггером меньше чем на 70 мин (21:00 → тик в 22:05), ещё шлём
const PUSH_TICK_MAX = 500, PUSH_BATCH = 50, PUSH_RETRY = 50 * 60000, PUSH_LATE = 70 * 60000, PUSH_IDLE_DAYS = 14;
function fcmKey_() {
  const raw = PropertiesService.getScriptProperties().getProperty('FCM_SA');
  if (!raw) return null;
  try { const k = JSON.parse(raw); if (k && k.project_id && k.client_email && k.private_key) return k; } catch (e) { }
  Logger.log('🔔 FCM_SA: не тот JSON (нужны project_id, client_email, private_key)');
  return null;
}
const b64url_ = x => Utilities.base64EncodeWebSafe(x).replace(/=+$/, '');
// OAuth-токен для FCM: JWT (RS256) сервисного аккаунта → oauth2.googleapis.com/token; в кэше 50 мин
function fcmAccess_(key) {
  const cache = CacheService.getScriptCache(), hit = cache.get('fcm:at');
  if (hit) return hit;
  const iat = Math.floor(Date.now() / 1000);
  const head = b64url_(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url_(JSON.stringify({ iss: key.client_email, scope: FCM_SCOPE, aud: FCM_OAUTH, iat: iat, exp: iat + 3600 }));
  const jwt = head + '.' + claim + '.' + b64url_(Utilities.computeRsaSha256Signature(head + '.' + claim, key.private_key));
  let r = null, at = '';
  try {
    r = UrlFetchApp.fetch(FCM_OAUTH, { method: 'post', payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }, muteHttpExceptions: true });
    at = r.getResponseCode() === 200 && JSON.parse(r.getContentText()).access_token || '';
  } catch (e) { }
  if (!at) { Logger.log('🔔 OAuth FCM: не дали токен (ответ ' + (r ? r.getResponseCode() : 'нет сети') + ')'); return ''; }
  cache.put('fcm:at', at, 3000);
  return at;
}
// склонение: 1 слово / 2 слова / 5 слов
function plural_(n, one, few, many) {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}
const dayAdd_ = (day, k) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
const dayDiff_ = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
const tzDay_ = (ms, tz) => { const p = tzParts_(ms, tz); return dayStr_(p.y, p.m, p.d); };
/**
 * Текст напоминания {title, body, link}. today — местный сегодня, snapDay — местный день снимка («Обновлён»).
 * Снимок мог устареть: due[0] = к повторению на день снимка (с долгами), due[i] — через i дней → на сегодня всё ≤ today суммой.
 * Порядок: слова к повторению → следующий урок главы → серия под угрозой → всё пройдено («✨ Создай новый урок») → общий.
 */
function pushText_(snap, today, snapDay) {
  snap = snap || {};
  const k = snapDay && snapDay < today ? dayDiff_(snapDay, today) : 0, due = Array.isArray(snap.due) ? snap.due : [];
  let n = 0;
  for (let i = 0; i <= k && i < due.length; i++) n += Number(due[i]) || 0;
  const st = snap.streak || {}, sc = Number(st.count) || 0;
  const streak = sc > 0 && st.last === dayAdd_(today, -1) ? '🔥 Серия ' + sc + ' ' + plural_(sc, 'день', 'дня', 'дней') + ' — не прерви' : '';
  let m;
  if (n > 0) m = { title: '🔁 ' + n + ' ' + plural_(n, 'слово ждёт', 'слова ждут', 'слов ждут') + ' повторения', body: 'Повтори сейчас — это пара минут.' };
  else if (snap.next && snap.next.title) m = { title: '▶ Дальше: ' + snap.next.title, body: 'Следующий урок главы ждёт.' };
  else if (streak) return { title: streak, body: 'Один урок сегодня — и серия продолжится.', link: 'lessons' };
  else if (snap.allDone) return { title: '✨ Создай новый урок', body: 'Всё пройдено и повторено — добавь новый текст.', link: 'add' };
  else m = { title: 'Пора позаниматься литовским 🇱🇹', body: 'Пять минут сегодня — и слова не забудутся.' };
  if (streak) m.body += '\n' + streak;
  m.link = 'lessons';
  return m;
}
function pushMsg_(fcm, t) {
  return { message: { token: fcm, data: { title: String(t.title), body: String(t.body), link: String(t.link), tag: 'ltq-remind' },
    webpush: { headers: { TTL: '86400', Urgency: 'normal' } } } };
}
// не занимается ≥ 14 дней → частота на шаг реже за каждые 14 дней (3d→1d→2d→2w→1w→2m→1m, дальше 1m — НИКОГДА не стоп).
// «Частота» в листе (выбор игрока) не меняется: эффективная — только для расчёта; вернулся → обычная
function pushFreqNow_(p, today) {
  const last = p.snap.last || (p.createdMs ? tzDay_(p.createdMs, p.tz) : today);
  const i = PUSH_FREQ.indexOf(p.freq) + Math.floor(Math.max(0, dayDiff_(last, today)) / PUSH_IDLE_DAYS);
  return PUSH_FREQ[Math.min(i, PUSH_FREQ.length - 1)];
}
// что делать со строкой, которой пора: {act: quiet | send, freq, next | msg}
function pushDecide_(p, now) {
  const n = tzParts_(now, p.tz), today = dayStr_(n.y, n.m, n.d), freq = pushFreqNow_(p, today);
  const d = { fcm: p.fcm, freq: freq, sent: p.sent };
  // занимался сегодня или нет — шлём по расписанию игрока (Глеб 2026-12-07: «он же сам настраивает»)
  // тихие часы (22–8 местного) → не слать, только пересчитать; кроме слота, пропущенного опоздавшим триггером < 70 мин
  const quiet = h => h < PUSH_QUIET_TO || h >= PUSH_QUIET_FROM;
  if (quiet(n.h) && !(p.next && now - p.next < PUSH_LATE && !quiet(tzParts_(p.next, p.tz).h))) return Object.assign(d, { act: 'quiet', next: pushNext_(freq, p.hour, p.tz, now, p.sent, '', p.anchor) });
  return Object.assign(d, { act: 'send', msg: pushMsg_(p.fcm, pushText_(p.snap, today, p.updated ? tzDay_(p.updated, p.tz) : today)) });
}
// ответ FCM → [итог, почему]: sent | gone (токен мёртв → строку удалить) | bad (не токен → удалить) | retry (через 50 мин) | auth (401: OAuth заново)
function pushResult_(r) {
  if (!r) return ['retry', 'сеть'];
  const code = r.getResponseCode();
  if (code === 200) return ['sent', '200'];
  let e = {};
  try { e = JSON.parse(r.getContentText()).error || {}; } catch (x) { }
  const fe = (Array.isArray(e.details) ? e.details : []).map(d => d && d.errorCode), has = c => fe.indexOf(c) >= 0;
  const why = (code + ' ' + (fe.filter(Boolean)[0] || e.status || '')).trim();
  if (has('UNREGISTERED') || has('SENDER_ID_MISMATCH') || (code === 404 && e.status === 'NOT_FOUND')) return ['gone', why];
  // «это не токен» (выдуманный / мусорный): так не отвечают при ошибке настройки → удалять всегда, без защиты ниже
  if (code === 400 && (e.status === 'INVALID_ARGUMENT' || has('INVALID_ARGUMENT')) && /token/i.test(String(e.message || ''))) return ['bad', why];
  if (code === 401 && !has('THIRD_PARTY_AUTH_ERROR')) return ['auth', why];   // THIRD_PARTY_AUTH_ERROR — беда одного токена → повтор
  return [code === 400 ? 'skip' : 'retry', why];                               // 400 не про токен — наша ошибка: не долбить
}
/** Триггер раз в час (ставит ▶ setup): разослать напоминания, которым пора. */
function pushTick() {
  if (mode_()) { Logger.log('🔔 режим переезда (' + mode_() + ') — не шлём'); return; }   // Ф6: двойных пушей быть не должно
  const r = pushTickAt_(Date.now());
  Logger.log('🔔 ' + JSON.stringify({ sent: r.sent, waited: r.waited, deleted: r.deleted, retry: r.retry, nokey: r.nokey }));
}
// now — «сейчас» (мс; тесты подставляют своё). Решение и запись — под блокировкой, отправка — вне её
function pushTickAt_(now) {
  const out = { ok: true, sent: 0, waited: 0, deleted: 0, retry: 0, rows: [] };
  const key = fcmKey_();
  if (!key) { Logger.log('🔔 нет ключа FCM_SA в Script Properties — напоминания не шлются'); out.ok = false; out.nokey = true; return out; }
  // 1) кому пора: «не слать» (тихие часы) — сразу новое «Следующее»; остальные — в отправку
  const todo = locked_(() => {
    const sh = sheet_('Пуши'), last = sh.getLastRow(), list = [];
    if (last < 2) return list;
    sh.getRange(2, 1, last - 1, 11).getValues().forEach((r, i) => {
      const p = pushParse_(r);
      if (!p.fcm || p.next > now || list.length >= PUSH_TICK_MAX) return;
      const d = pushDecide_(p, now);
      if (d.msg) { list.push(d); return; }
      sh.getRange(i + 2, PUSH_COL.next).setValue(iso_(d.next));
      out.waited++; out.rows.push({ fcm: d.fcm, act: d.act, freq: d.freq });
    });
    return list;
  });
  if (!todo.length) return out;
  // 2) отправка пачками по 50, без блокировки. 401 от OAuth → один раз за тик новый токен и та же пачка ещё раз
  let at = fcmAccess_(key), renewed = false, gone = 0;
  const url = 'https://fcm.googleapis.com/v1/projects/' + encodeURIComponent(key.project_id) + '/messages:send';
  const send = list => {
    let rs = null;
    if (at) {
      try {
        rs = UrlFetchApp.fetchAll(list.map(d => ({ url: url, method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + at },
          payload: JSON.stringify(d.msg), muteHttpExceptions: true })));
      } catch (e) { Logger.log('🔔 FCM: нет сети — повтор через 50 мин'); }
    }
    list.forEach((d, j) => { const x = pushResult_(rs && rs[j]); d.res = x[0]; d.why = x[1]; });
  };
  for (let i = 0; i < todo.length; i += PUSH_BATCH) {
    const part = todo.slice(i, i + PUSH_BATCH);
    send(part);
    let bad = part.filter(d => d.res === 'auth');
    if (bad.length && !renewed) {
      renewed = true; CacheService.getScriptCache().remove('fcm:at'); at = fcmAccess_(key);
      send(bad); bad = bad.filter(d => d.res === 'auth');
    }
    if (bad.length) CacheService.getScriptCache().remove('fcm:at');
    bad.forEach(d => { d.res = 'retry'; });
    // вся пачка (≥ 3) — «токен мёртв»: скорее не тот ключ / проект, чем все разом отписались → не удалять. Защищаем только
    // проверенные строки (уже было успешное «Когда слали»): мусор, которому ни разу не дошло, удаляется, а не копится
    // навсегда; настоящая подписка, удалённая зря, вернётся сама при следующем заходе игрока (push-state → missing)
    const dead = d => d.res === 'gone' || d.res === 'bad', keep = d => d.res === 'gone' && d.sent > 0;
    if (part.length >= 3 && part.every(dead)) part.filter(keep).forEach(d => { d.res = 'retry'; d.why += ' (пачка)'; });
    gone += part.filter(dead).length;
  }
  if (todo.length >= 3 && gone === todo.length) todo.filter(d => d.res === 'gone' && d.sent > 0).forEach(d => { d.res = 'retry'; d.why += ' (весь тик)'; });
  if (todo.length >= 3 && gone === todo.length && !todo.some(d => / \((пачка|весь тик)\)$/.test(d.why))) Logger.log('🔔 FCM: все ответы «токен мёртв». Если это все игроки — проверь FCM_SA / проект (SENDER_ID_MISMATCH?)');
  if (todo.some(d => / \((пачка|весь тик)\)$/.test(d.why))) Logger.log('🔔 FCM: все ответы «токен мёртв» — строки не удалены. Проверь FCM_SA / проект (SENDER_ID_MISMATCH?)');
  // в лог — итог по строке: конец токена (6 знаков), не токен и не ключ
  todo.forEach(d => Logger.log('🔔 …' + d.fcm.slice(-6) + ' ' + d.res + ' ' + d.why));
  // 3) итоги — под блокировкой; строки ищем заново по токену (пока слали, их могли удалить или сдвинуть)
  locked_(() => {
    const sh = sheet_('Пуши'), last = sh.getLastRow();
    if (last < 2) return;
    const vals = sh.getRange(2, 1, last - 1, 11).getValues(), idx = {}, del = [];
    vals.forEach((r, i) => { idx[plain_(r[0])] = i; });
    todo.forEach(d => {
      const i = idx[d.fcm];
      if (i == null) return;                                   // отписался, пока слали
      const p = pushParse_(vals[i]), row = i + 2, today = tzDay_(now, p.tz), f = pushFreqNow_(p, today);
      out.rows.push({ fcm: d.fcm, act: d.res, freq: f });
      if (d.res === 'gone' || d.res === 'bad') { del.push(row); out.deleted++; return; }
      let sent = p.sent, next;
      const skip = '';
      if (d.res === 'sent') { sent = now; next = pushNext_(f, p.hour, p.tz, now, now, skip, p.anchor); out.sent++; }
      else if (d.res === 'skip') next = pushNext_(f, p.hour, p.tz, now, p.sent, skip, p.anchor);
      else { next = now + PUSH_RETRY; out.retry++; }
      sh.getRange(row, PUSH_COL.sent, 1, 2).setValues([[sent ? iso_(sent) : '', iso_(next)]]);
    });
    del.sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
  });
  return out;
}

// ---------- progress ----------
function playerRow_(nick) { return findRow_(sheet_('Игроки'), nick); }
function state_(me) {
  const progress = getData_('p:' + me.id);
  const row = playerRow_(me.nick);
  const xp = row ? Number(sheet_('Игроки').getRange(row, 2).getValue()) || 0 : 0;
  if (progress && xp > (progress.xp || 0)) progress.xp = xp;
  const session = getData_('s:' + me.id);
  return {
    me: { nick: me.nick, admin: isAdmin_(me) },
    progress: progress || (xp ? { xp: xp } : null),
    session: session,
    lastInput: getData_('l:' + me.id) || '',
    srs: loadSrs_(me),
    lessons: lessonIndex_(me),
    archived: archivedOf_(useIds_(progress, session), me)
  };
}
function saveSession_(me, session, xp) {
  setData_('s:' + me.id, session || null);
  setUse_(me.id, 2, useIds_(null, session));
  if (typeof xp === 'number' && xp >= 0) {
    const row = playerRow_(me.nick);
    if (row) sheet_('Игроки').getRange(row, 2).setValue(Math.floor(xp));
  }
  return { ok: true };
}
// Прогресс хранится целиком; телефон + компьютер (или старая вкладка) раньше затирали друг друга — теперь храним
// объединение того, что есть, и того, что пришло (mergeProgress_ = js/merge.js). Если в пришедшем чего-то не было —
// отвечаем объединением, клиент его принимает. replace = перенос из файла (admin.js importData): как есть.
function saveProgress_(me, p, replace) {
  if (!p || typeof p !== 'object') throw new Error('нет прогресса');
  const gotJson = JSON.stringify(mergeProgress_({}, p));
  if (!replace) p = mergeProgress_(getData_('p:' + me.id), p);
  const gained = !replace && JSON.stringify(p) !== gotJson;
  setData_('p:' + me.id, p);
  setUse_(me.id, 3, useIds_(p, null));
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
  return gained ? { ok: true, progress: p } : { ok: true };
}
// ---------- объединение двух копий прогресса: КОПИЯ js/merge.js (менять обе вместе) ----------
function mergeProgress_(a, b){
  const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  const arr = x => Array.isArray(x) ? x : [];
  const num = x => Number(x) || 0;
  const str = x => x == null ? "" : String(x);
  if (!a || typeof a !== "object") a = {};
  if (!b || typeof b !== "object") b = {};
  // a map key by key: b's keys first; f(x of a, y of b) for keys both have
  const map = (A, B, f) => {
    A = obj(A); B = obj(B);
    const o = {};
    Object.keys(B).forEach(k => { o[k] = k in A ? f(A[k], B[k], k) : B[k]; });
    Object.keys(A).forEach(k => { if (!(k in o)) o[k] = A[k]; });
    return o;
  };
  const o = {};
  Object.keys(b).forEach(k => { o[k] = b[k]; });
  Object.keys(a).forEach(k => { if (!(k in o)) o[k] = a[k]; });
  o.xp = Math.max(num(a.xp), num(b.xp));

  // finished lessons: one entry per finish (date + name); the later «отправлено» / «не отправлено» mark wins
  const sMark = s => str(s.sent) > str(s.unsent) ? str(s.sent) : str(s.unsent);
  const S = new Map(), sKey = s => str(s.date) + "|" + str(s.pack);
  arr(b.sessions).forEach(s => { if (s) S.set(sKey(s), s); });
  arr(a.sessions).forEach(s => { if (!s) return; const k = sKey(s), y = S.get(k); if (!y || sMark(s) > sMark(y)) S.set(k, s); });
  if (a.sessions || b.sessions) o.sessions = [...S.values()].sort((x, y) => str(x.date).localeCompare(str(y.date)));

  // the day log (js/report.js logAct): one entry per answer (time + kind + phrase); s / u = time of «sent» / «unsent»
  const aMark = e => Math.max(num(e.s), num(e.u));
  const E = new Map(), eKey = e => str(e.t) + "|" + str(e.k) + "|" + str(e.lt);
  arr(b.acts).forEach(e => { if (e) E.set(eKey(e), e); });
  arr(a.acts).forEach(e => { if (!e) return; const k = eKey(e), y = E.get(k); if (!y || aMark(e) > aMark(y)) E.set(k, e); });
  if (a.acts || b.acts) o.acts = [...E.values()].sort((x, y) => str(x.t).localeCompare(str(y.t))).slice(-600);

  // «повторено сегодня»: the bigger count, and never less than the log has for that day / kind
  const perDay = {}, perKind = {};
  arr(o.acts).forEach(e => { perDay[e.d] = (perDay[e.d] || 0) + 1; const K = perKind[e.d] = perKind[e.d] || {}; K[e.k] = (K[e.k] || 0) + 1; });
  if (a.reviews || b.reviews){
    o.reviews = map(a.reviews, b.reviews, (x, y) => Math.max(num(x), num(y)));
    Object.keys(o.reviews).forEach(d => { o.reviews[d] = Math.max(num(o.reviews[d]), perDay[d] || 0); });
  }
  if (a.reviewKinds || b.reviewKinds){
    o.reviewKinds = map(a.reviewKinds, b.reviewKinds, (x, y) => map(x, y, (p, q) => Math.max(num(p), num(q))));
    Object.keys(o.reviewKinds).forEach(d => { const K = o.reviewKinds[d], L = perKind[d] || {};
      if (K && typeof K === "object") Object.keys(K).forEach(k => { K[k] = Math.max(num(K[k]), L[k] || 0); }); });
  }
  // ⏱ active time (js/activetime.js): per tab → per day → per kind; a tab only grows its own numbers → the bigger one
  if (a.timeDev || b.timeDev)
    o.timeDev = map(a.timeDev, b.timeDev, (x, y) => map(x, y, (p, q) => map(p, q, (s, t) => Math.max(num(s), num(t)))));
  if (a.timeArch || b.timeArch)            // days older than 30, all tabs together: day → kind → the bigger number
    o.timeArch = map(a.timeArch, b.timeArch, (x, y) => map(x, y, (s, t) => Math.max(num(s), num(t))));

  // phrases: the copy with more answers
  if (a.sentences || b.sentences)
    o.sentences = map(a.sentences, b.sentences, (x, y) => num(obj(x).ok) + num(obj(x).bad) + num(obj(x).seen) >
                                                          num(obj(y).ok) + num(obj(y).bad) + num(obj(y).seen) ? x : y);
  if (a.packs || b.packs)
    o.packs = map(a.packs, b.packs, (x, y) => { x = obj(x); y = obj(y);
      return Object.assign({}, x, y, {plays: Math.max(num(x.plays), num(y.plays)), best: Math.max(num(x.best), num(y.best)),
                                      last: str(x.last) > str(y.last) ? x.last : y.last}); });
  // words (js/vocab.js): meetings n or [n, e, l] — the copy with more meetings
  const wn = v => typeof v === "number" ? v : num(arr(v)[0]);
  if (a.wstat || b.wstat) o.wstat = map(a.wstat, b.wstat, (x, y) => wn(x) > wn(y) ? x : y);
  // ✍️ words written from memory (js/vocab.js): [time of the last counted answer or mistake, days…] — the later one wins
  if (a.recall || b.recall) o.recall = map(a.recall, b.recall, (x, y) => num(arr(x)[0]) > num(arr(y)[0]) ? x : y);
  // 📌 words for stories (js/pins.js): the later mark / unmark wins, the stories of both copies are kept
  if (a.pins || b.pins) o.pins = map(a.pins, b.pins, (x, y) => { x = obj(x); y = obj(y);
    return Object.assign({}, y, num(x.t) > num(y.t) ? {on: x.on, t: x.t, g: x.g} : {}, {s: map(x.s, y.s, (p, q) => q)}); });
  if (a.words || b.words) o.words = Object.assign({}, obj(a.words), obj(b.words), {read: Math.max(num(obj(a.words).read), num(obj(b.words).read))});
  if (a.attSent || b.attSent) o.attSent = map(a.attSent, b.attSent, (x, y) => y);
  // 🔥 streak / 🎯 goal of the day (as goalMergeLocal, js/streak.js)
  const sa = obj(a.streak), sb = obj(b.streak);
  if (a.streak || b.streak) o.streak = str(sa.last) > str(sb.last) || (str(sa.last) === str(sb.last) && num(sa.count) > num(sb.count)) ? a.streak : b.streak;
  const ga = obj(a.dayGoal), gb = obj(b.dayGoal);
  if (a.dayGoal || b.dayGoal) o.dayGoal = str(ga.day) > str(gb.day) || (str(ga.day) === str(gb.day) && num(ga.done) > num(gb.done)) ? a.dayGoal : b.dayGoal;
  if (a.warmDay || b.warmDay) o.warmDay = str(a.warmDay) > str(b.warmDay) ? a.warmDay : b.warmDay;
  if (a.asks || b.asks) o.asks = Object.assign({}, obj(a.asks), obj(b.asks),
    {imports: Math.max(num(obj(a.asks).imports), num(obj(b.asks).imports)), sent: Math.max(num(obj(a.asks).sent), num(obj(b.asks).sent))});
  return o;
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

// ---------- Ф0: выгрузка всего для переезда на Firebase (ПЛАН-РЕФАКТОР.md) ----------
/**
 * Запусти в редакторе (▶ Выполнить → exportAll). ТОЛЬКО ЧИТАЕТ таблицу: все листы как есть → один JSON-файл
 * «lt-quest-export-<время>.json» в корне Google Диска. Первый запуск попросит доступ к Диску — разреши.
 * В журнал выполнения пишет сводку: сколько строк в каждом листе и самые большие блобы (КБ).
 * Файл содержит хеши паролей и токены входа — никому не пересылай, только скачать к себе.
 */
function exportAll() {
  const t0 = Date.now(), out = { exportedAt: new Date().toISOString(), sheets: {} };
  ss_().getSheets().forEach(sh => {
    const last = sh.getLastRow(), cols = sh.getLastColumn();
    out.sheets[sh.getName()] = last && cols ? sh.getRange(1, 1, last, cols).getValues() : [];
  });
  const big = [];
  ['_data', '_lessons'].forEach(n => (out.sheets[n] || []).slice(1).forEach(r => {
    const len = r.slice(1).reduce((a, x) => a + String(x).length, 0);
    big.push([n + ' ' + r[0], Math.round(len * 3 / 4 / 1024)]);   // base64 → байты JSON, КБ
  }));
  big.sort((a, b) => b[1] - a[1]);
  const json = JSON.stringify(out);
  const name = 'lt-quest-export-' + out.exportedAt.replace(/[:.]/g, '-') + '.json';
  DriveApp.createFile(name, json, 'application/json');
  Logger.log('✅ ' + name + ' — ' + Math.round(json.length / 1024) + ' КБ, ' + (Date.now() - t0) + ' мс');
  Object.keys(out.sheets).forEach(n => Logger.log(n + ': ' + Math.max(0, out.sheets[n].length - 1) + ' строк'));
  Logger.log('Самые большие блобы (КБ): ' + big.slice(0, 10).map(x => x.join(' = ')).join('; '));
}
