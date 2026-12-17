// Server-side texts by interface language: pt(ui, key, n, vars). A language file i18n/<ui>.js is optional; a missing file / key → ru.
const fs = require('fs'), path = require('path');
const cache = { ru: require('./ru') };
function dict(ui) {
  if (!/^[a-z]{2,3}$/.test(ui)) return cache.ru;
  if (!(ui in cache)) { try { cache[ui] = fs.existsSync(path.join(__dirname, ui + '.js')) ? require('./' + ui) : null; } catch (e) { cache[ui] = null; } }
  return cache[ui] || cache.ru;
}
// the interface language of a subscription: «ru», «en»… (the client sends UI_LANG; anything else = ru)
const uiOf = v => /^[a-z]{2,3}$/.test(String(v || '')) ? String(v) : 'ru';
function pt(ui, key, n, vars) {
  const d = dict(ui), lang = d === cache.ru ? 'ru' : ui;   // the plural rules of the language whose file is used (no file → ru)
  let v = d[key]; if (v === undefined) v = cache.ru[key];
  if (v && typeof v === 'object') {
    let form = 'other'; try { form = new Intl.PluralRules(d[key] === undefined ? 'ru' : lang).select(n); } catch (e) { form = new Intl.PluralRules('ru').select(n); }
    v = v[form] !== undefined ? v[form] : v.other;
  }
  return String(v).replace(/\{(\w+)\}/g, (m, k) => k === 'n' && n !== undefined && !(vars && k in vars) ? n : vars && k in vars ? vars[k] : m);
}
module.exports = { pt, uiOf };
