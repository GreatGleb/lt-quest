// Я2: the same renames for the e2e tests (tests/*.py: Python with JS inside strings; not parsed — regex, so the operator reads the list):
//   x.lt / x.ru (property of a client object inside evaluate strings) → .tg / .nt;   CSS ".lt .w" ".ru" → ".tg" ".nt";
//   JS object keys inside evaluate strings: {lt: …} given to the client → tg / nt (NOT the shape a test RETURNS to Python: lines with `t:q.type`);
//   the camel names of codemod-tgnt.js. Python subscripts ["lt"] are left alone (the Python data of the tests stays in the old format).
// NOT touched: dict literals {"lt": …} that the tests SEND (lessons in the old format are a feature: the server / client normalise them),
// language codes, dw-lt / tr-ru / lt-t / tz-ru classes, ltq_… keys. usage: node tools/codemod-tgnt-tests.js [--write] tests/*.py
const fs = require('fs');
const CAMEL = { ltWords: 'tgWords', markedLt: 'markedTg', fillRu: 'fillNt', actRu: 'actNt', ruOf: 'ntOf', ruLow: 'ntLow' };
const RULES = [
  ['prop', /(?<=[\w\])\]])\.(lt|ru)(?![\w-])/g, m => ({ lt: 'tg', ru: 'nt' })[m[1]], 1],
  ['css', /(?<![\w\])\]-])\.(lt|ru)(?![\w-])/g, m => ({ lt: 'tg', ru: 'nt' })[m[1]], 1],
  // JS object keys inside evaluate strings: {lt: …, ru: …} / {t:q.type, lt:q.s.tg}; Python lines in SKIP are Python data, left alone
  ['key', /(?<=[{,(]\s*|\s)(lt|ru)(?=\s*:)/g, m => ({ lt: 'tg', ru: 'nt' })[m[1]], 0],
  ['shorthand', /\{(\s*)lt(?=\s*[,}])/g, m => `{${m[1]}tg: lt`, 0],        // {lt, … → {tg: lt, …   (a JS object literal; Python tuples / sets have no «{lt»)
  ['shorthand2', /(\{\s*tg: lt\s*,\s*)ru(?=\s*[,}])/g, m => `${m[1]}nt: ru`, 0],
  ['shorthand3', /\{\s*ru\s*\}/g, () => '{nt: ru}', 0],
  ['camel', new RegExp('\\b(' + Object.keys(CAMEL).join('|') + ')\\b', 'g'), m => CAMEL[m[1]], 0],
];
const args = process.argv.slice(2), write = args.includes('--write'), files = args.filter(a => !a.startsWith('--'));
const counts = {};
const SKIP = { 'tests/e2e17_listen.py': [157, 161], 'tests/e2e11_srs_review.py': [230, 231] };
for (const f of files) {
  let src = fs.readFileSync(f, 'utf8'), n = 0;
  for (const [kind, re, to, skip] of RULES) {
    src = src.replace(re, (...a) => {
      const m = a.slice(0, a.length - 2), at = a[a.length - 2];
      m.index = at;
      const ln = src.slice(0, at).split('\n').length, line = src.split('\n')[ln - 1];
      if ((SKIP[f] || []).includes(ln)) return a[0];
      if ((kind === 'key' || kind.startsWith('shorthand')) && /t:\s*q\.type/.test(line)) return a[0];   // the shape returned to Python
      const r = kind === 'camel' ? to(m) : (skip ? to(m).replace(/^/, '.') : to(m));
      n++; counts[kind] = (counts[kind] || 0) + 1;
      if (args.includes('--list')) console.log(`${f}:${src.slice(0, at).split('\n').length} ${kind} ${a[0]} → ${r}`);
      return r;
    });
  }
  if (write && n) fs.writeFileSync(f, src);
}
console.log('# ' + JSON.stringify(counts));
