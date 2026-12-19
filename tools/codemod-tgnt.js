// Я2 codemod: phrase fields lt → tg, ru → nt in the JS of the site (AST, acorn — not a blind regex).
// usage: node tools/codemod-tgnt.js [--write] file.js…     (without --write: only the list of replacements)
// What is replaced (everything else, e.g. the language codes "lt" / "ru" / "ru-RU" as STRINGS, is left alone):
//   1. every Identifier `lt` / `ru` (property .lt, key lt:, shorthand {lt}, variables) → tg / nt  (consistently, so shorthand stays valid);
//   2. quoted keys {"lt": …} / {"ru": …} of object literals (the data of js/builtin.js) → "tg" / "nt";
//   3. the whitelisted camel names (ltWords, markedLt, fillRu, actRu, ruOf, ruLow);
//   4. inside strings / templates: the CSS class `lt` / `ru` (class="lt slt", ".lt .w") — NOT dw-lt, tr-ru, lt-t, tz-ru…;
//   5. the string "lt" / "ru" inside an array that also holds "lesson_id" (the SRS field list of js/srs.js).
// EXCLUDED places (the prompt for ChatGPT keeps asking for lt / ru until Я5; norm.js accepts them): see EXCLUDE.
// Comments are left as they are. Prints «file:line kind old → new» for the operator to read.
const fs = require('fs'), acorn = require('/usr/share/nodejs/acorn');
const MAP = Object.assign(Object.create(null), { lt: 'tg', ru: 'nt' });
const CAMEL = Object.assign(Object.create(null), { ltWords: 'tgWords', markedLt: 'markedTg', fillRu: 'fillNt', actRu: 'actNt', ruOf: 'ntOf', ruLow: 'ntLow' });
const EXCLUDE = { 'js/prompt.js': [[68, 79]], 'js/owntext.js': [[51, 52]], 'js/norm.js': [[1, 1e9]], 'js/merge.js': [[1, 1e9]] };
const args = process.argv.slice(2), write = args.includes('--write'), files = args.filter(a => !a.startsWith('--'));
let total = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8'), edits = new Map();
  const ex = EXCLUDE[f.replace(/^.*\/(js\/[^/]+)$/, '$1')] || [];
  const lineOf = p => src.slice(0, p).split('\n').length;
  const ok = p => !ex.some(([a, b]) => lineOf(p) >= a && lineOf(p) <= b);
  const put = (start, end, to, kind) => { if (ok(start) && !edits.has(start)) edits.set(start, { start, end, to, kind }); };
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: false });
  const classRe = /(?<=class="(?:[\w-]+ )*)(lt|ru)(?![\w-])/g, selRe = /(?<=[\s"'(,>~+]|^)\.(lt|ru)(?![\w-])/g;
  (function walk(n, parent) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Identifier') {
      if (MAP[n.name]) put(n.start, n.end, MAP[n.name], 'ident');
      else if (CAMEL[n.name]) put(n.start, n.end, CAMEL[n.name], 'camel');
    } else if (n.type === 'Property' && !n.computed && n.key.type === 'Literal' && MAP[n.key.value]) {
      put(n.key.start, n.key.end, JSON.stringify(MAP[n.key.value]), 'quoted-key');
    } else if (n.type === 'Literal' && typeof n.value === 'string') {
      if (parent && parent.type === 'ArrayExpression' && MAP[n.value] && parent.elements.some(e => e && e.value === 'lesson_id'))
        put(n.start, n.end, JSON.stringify(MAP[n.value]), 'field-list');
      else if (!(parent && parent.type === 'Property' && parent.key === n)) strRepl(n.start, n.raw);
    } else if (n.type === 'TemplateElement') strRepl(n.start, src.slice(n.start, n.end));
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, n)); else if (v && typeof v.type === 'string') walk(v, n); }
  })(ast, null);
  function strRepl(base, text) {
    let m;
    classRe.lastIndex = 0; while ((m = classRe.exec(text))) put(base + m.index, base + m.index + m[0].length, MAP[m[0]], 'class');
    selRe.lastIndex = 0; while ((m = selRe.exec(text))) put(base + m.index + 1, base + m.index + 1 + m[1].length, MAP[m[1]], 'selector');
  }
  const list = [...edits.values()].sort((a, b) => a.start - b.start);
  const by = {};
  list.forEach(e => { by[e.kind] = (by[e.kind] || 0) + 1; if (!args.includes('--quiet')) console.log(`${f}:${lineOf(e.start)} ${e.kind} ${src.slice(e.start, e.end)} → ${e.to.replace(/"/g, '')}`); });
  console.log(`# ${f}: ${list.length} ` + JSON.stringify(by)); total += list.length;
  if (write && list.length) {
    let out = '', at = 0;
    for (const e of list) { out += src.slice(at, e.start) + e.to; at = e.end; }
    fs.writeFileSync(f, out + src.slice(at));
  }
}
console.log('# total ' + total);
