/**
 * LT Quest — облачный бэкенд в Google Sheets (Apps Script).
 * Сайт игры живёт на GitHub Pages и шлёт сюда запросы (POST с секретным ключом).
 * Всё хранится в этой таблице:
 *   _state   — служебный лист (JSON в base64): паки, прогресс, незаконченная игра. НЕ редактируй руками.
 *   Прогресс — по каждому предложению: сколько раз правильно/ошибок, когда последний раз
 *   Игры     — история всех сыгранных игр
 *   Паки     — список паков с предложениями
 *   Отчёты   — все отчёты в конце игры
 */

/** Запусти ОДИН раз в редакторе (▶ Выполнить → setup): создаст секретный ключ и покажет его в журнале. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('API_KEY');
  if (!key) {
    key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('API_KEY', key);
  }
  ['_state', 'Прогресс', 'Игры', 'Паки'].forEach(n => sheet_(n));
  sheet_('Отчёты', ['Дата', 'Пак', 'Отчёт']);
  Logger.log('🔑 Ключ для игры: ' + key);
}

/** Сменить ключ (если он куда-то утёк): после этого подключи устройства заново. */
function resetKey() {
  PropertiesService.getScriptProperties().deleteProperty('API_KEY');
  setup();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Проверка, что развертывание живо (без ключа ничего не отдаёт)
function doGet() {
  return json_({ ok: true, app: 'lt-quest' });
}

// Игра шлёт: POST text/plain {"key": "...", "path": "state|pack|...", "body": {...}}
function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: 'bad request' }); }
  const key = PropertiesService.getScriptProperties().getProperty('API_KEY');
  if (!key) return json_({ error: 'no key: run setup() in the Apps Script editor' });
  if (!req || req.key !== key) return json_({ error: 'wrong key' });
  return json_(api(req.path, req.body));
}

function api(path, body) {
  try {
    if (path === 'state') return readState_();
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      switch (path) {
        case 'pack':        return savePack_(body);
        case 'delete-pack': return deletePack_(body);
        case 'progress':    return saveProgress_(body);
        case 'session':     setVal_('session', body && body.session ? body.session : null); return { ok: true };
        case 'last-input':  setVal_('last_input', (body && body.text) || ''); return { ok: true };
        case 'report':      return saveReport_(body);
      }
      return { error: 'unknown path ' + path };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    return { error: String(e && e.message || e) };
  }
}

// ---------- storage in _state (chunked base64 so any text is safe) ----------
const CHUNK = 45000;
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(name, headers) {
  let sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    if (headers) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    if (name === '_state') sh.hideSheet();
  }
  return sh;
}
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
function stateRows_() {
  const sh = sheet_('_state');
  const last = sh.getLastRow();
  return last ? sh.getRange(1, 1, last, sh.getLastColumn()).getValues() : [];
}
function setVal_(key, val) {
  const sh = sheet_('_state');
  const rows = stateRows_();
  let row = rows.findIndex(r => r[0] === key) + 1;
  const parts = encode_(val);
  if (!row) {
    if (!parts.length) return;
    row = sh.getLastRow() + 1;
  }
  sh.getRange(row, 1, 1, sh.getMaxColumns()).clearContent();
  const vals = [key].concat(parts);
  if (vals.length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), vals.length - sh.getMaxColumns());
  sh.getRange(row, 1, 1, vals.length).setValues([vals]);
}
function getVal_(key, rows) {
  const r = (rows || stateRows_()).find(r => r[0] === key);
  return r ? decode_(r) : null;
}

// ---------- api handlers ----------
function readState_() {
  const rows = stateRows_();
  const packs = rows.filter(r => String(r[0]).startsWith('pack:'))
    .map(r => { const p = decode_(r); if (p) p._file = String(r[0]).slice(5); return p; })
    .filter(Boolean)
    .sort((a, b) => (b._updated || 0) - (a._updated || 0));
  return {
    packs: packs,
    progress: getVal_('progress', rows),
    session: getVal_('session', rows),
    lastInput: getVal_('last_input', rows) || ''
  };
}

function slug_(name) {
  const s = String(name || 'pack').replace(/[^\p{L}\p{N}\-#. ]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 80);
  return s || 'pack';
}

function savePack_(body) {
  const pack = body.pack;
  delete pack._file;
  pack._updated = Date.now();
  const file = body.file || slug_(pack.pack) + '.json';
  setVal_('pack:' + file, pack);
  rebuildPacksSheet_();
  return { file: file };
}

function deletePack_(body) {
  const key = 'pack:' + body.file;
  const rows = stateRows_();
  const i = rows.findIndex(r => r[0] === key);
  if (i >= 0) {
    const pack = decode_(rows[i]);
    sheet_('_state').deleteRow(i + 1);
    setVal_('trash:' + new Date().toISOString() + ':' + body.file, pack); // восстановимо
  }
  rebuildPacksSheet_();
  return { ok: true };
}

function saveProgress_(progress) {
  const prevCount = Number(PropertiesService.getScriptProperties().getProperty('sessions') || -1);
  setVal_('progress', progress);
  const n = (progress.sessions || []).length;
  if (n !== prevCount) { // таблицы для глаз обновляем только когда закончилась игра
    rebuildProgressSheets_(progress);
    PropertiesService.getScriptProperties().setProperty('sessions', String(n));
  }
  return { ok: true };
}

function saveReport_(body) {
  sheet_('Отчёты', ['Дата', 'Пак', 'Отчёт']).appendRow([new Date(), body.pack || '', body.text || '']);
  return { ok: true };
}

// ---------- human-readable sheets ----------
function writeTable_(name, headers, rows) {
  const sh = sheet_(name, headers);
  sh.clearContents();
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  if (rows.length) sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function rebuildProgressSheets_(p) {
  const sents = Object.keys(p.sentences || {}).map(lt => {
    const s = p.sentences[lt];
    return [lt, s.ru || '', s.ok || 0, s.bad || 0, s.seen || 0, s.last || '', s.lastResult || ''];
  }).sort((a, b) => b[3] - a[3]);
  writeTable_('Прогресс', ['Литовский', 'Русский', 'Правильно', 'Ошибок', 'Игр', 'Последний раз', 'Последний результат'], sents);
  const games = (p.sessions || []).slice().reverse().map(g =>
    [g.date ? new Date(g.date) : '', g.pack || '', (g.pct || 0) / 100, g.correct || 0, g.answered || 0, g.mins || '', (g.weak || []).join(' | ')]);
  writeTable_('Игры', ['Дата', 'Пак', 'Точность', 'Правильно', 'Всего', 'Минут', 'Ошибки'], games);
  if (games.length) sheet_('Игры').getRange(2, 3, games.length, 1).setNumberFormat('0%');
}

function rebuildPacksSheet_() {
  const packs = readState_().packs;
  writeTable_('Паки', ['Пак', 'Уровень', 'Предложений', 'Обновлён', 'Предложения'],
    packs.map(p => [p.pack || '', p.level || '', (p.sentences || []).length,
      p._updated ? new Date(p._updated) : '',
      (p.sentences || []).map(s => s.lt + ' — ' + s.ru).join('\n')]));
}
