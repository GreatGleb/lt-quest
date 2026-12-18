#!/usr/bin/env node
// Я4: finds the player-visible Russian (Cyrillic) strings in js/*.js and index.html, proposes keys, rewrites the code to
// t("key") / tn("key", n) / data-i18n and appends the texts to the group dictionary js/i18n/ru/<group>.js.
// Short how-to: tools/I18N.md.  Needs acorn (/usr/share/nodejs/acorn or `require("acorn")`).
//
// usage: node tools/i18n-extract.js --group <core|play|words|extras> [options] <file.js|file.html>…
//   (no --write)   dry run: prints what would change + the «hard» list; touches nothing
//   --write        rewrite the files and append new keys to js/i18n/ru/<group>.js
//   --check        only list Cyrillic that is still in the code / HTML outside comments (exit 1 if any) — the Я4 «grep» criterion
//   --keys         (also: a t("key") hidden by a local variable t) check that every t("key") / tn() / data-i18n key of js/*.js + index.html exists in the dictionaries (exit 1 if not); lists unused keys
//   --verbose      print every replacement (dry run prints a count per file by default)
//   --plural f,g   names of the old plural helpers (default: plural,dw)
//   --root <dir>   the game folder (default: the folder above tools/)
// A string / line you do NOT want to translate (data, a compared value…): put  // i18n-ignore: reason  on that line or on the
// line above (JS), or  <!-- i18n-ignore: reason -->  right before the element (HTML). It is skipped and not counted by --check.
//
// What is replaced automatically:
//   "Строка" / 'Строка' / `Строка`         → t("g.mod.key")
//   `текст ${a} и ${esc(b.c)}`             → t("g.mod.key", {a, c: esc(b.c)})     (text: "текст {a} и {c}")
//   "текст " + x + "!"                     → t("g.mod.key", {x})                  (only when the chain STARTS with a string)
//   `${n} ${plural(n, "урок","урока","уроков")}` (also fmtNum(n)) → ${tn("g.mod.key", n)}  (forms «{n} урок» …, other = many)
//   index.html: element with text  → data-i18n="key" (textContent); inline markup only → data-i18n-html="key" (innerHTML);
//   markup with ids / handlers inside → every Cyrillic text run wrapped in <span data-i18n>; attributes placeholder / title /
//   aria-label / alt → data-i18n-attr="placeholder:key;title:key2".
// What is NOT replaced but listed as «hard» (to do by hand; see tools/I18N.md):
//   plural helpers in other shapes · strings compared / searched / used as keys · regexes · strings built from pieces
//   (a concatenation that does not start with a string) · constants evaluated at load time (outside any function — they
//   would not follow a language switch: make them lazy) · Cyrillic in HTML that has markup the tool can't split.
// A local variable named `t` hides the global t(): the tool then writes I18N.t(…) there (same function).
"use strict";
const fs = require("fs"), path = require("path");
let acorn;
try { acorn = require("acorn"); } catch (e) { try { acorn = require("/usr/share/nodejs/acorn"); } catch (e2) { console.error("i18n-extract: acorn not found (apt: node-acorn → /usr/share/nodejs/acorn)"); process.exit(2); } }

const CYR = /[А-Яа-яЁё]/;
const args = process.argv.slice(2), opt = {files: [], group: "", write: false, check: false, verbose: false, plural: ["plural", "dw"], root: path.resolve(__dirname, "..")};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--group") opt.group = args[++i]; else if (a === "--write") opt.write = true; else if (a === "--check") opt.check = true;
  else if (a === "--verbose") opt.verbose = true; else if (a === "--keys") opt.keys = true; else if (a === "--plural") opt.plural = args[++i].split(",");
  else if (a === "--root") opt.root = path.resolve(args[++i]); else if (a.startsWith("--")) die("unknown option " + a); else opt.files.push(a);
}
function die(m) { console.error("i18n-extract: " + m); process.exit(2); }
if (!opt.files.length && !opt.keys) die("no files. usage: node tools/i18n-extract.js --group core [--write|--check] js/home.js index.html");
if (!opt.check && !opt.keys && !/^[a-z][a-z0-9]*$/.test(opt.group)) die("--group <name> is needed (core, play, words, extras)");
const NEVER = [/^js\/builtin\.js$/, /^content\//, /^js\/norm\.js$/, /^js\/prompts\.js$/, /^js\/langs\//, /^js\/i18n\//, /^js\/i18n\.js$/];   // data / templates / dictionaries

// ---------------------------------------------------------------- helpers
const TR = {а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya"};
const STOP = new Set(["i", "v", "na", "s", "k", "po", "ne", "ili", "a", "o", "u", "iz", "do", "za"]);
function slug(text) {
  const plain = String(text).replace(/<[^>]*>/g, " ").replace(/\{[^}]*\}/g, " ").toLowerCase();
  const words = plain.split(/[^a-zа-яё0-9]+/).filter(Boolean).map(w => [...w].map(c => TR[c] != null ? TR[c] : c).join("")).filter(Boolean);
  let use = words.filter(w => !STOP.has(w)); if (!use.length) use = words;
  let s = "";
  for (const w of use.slice(0, 4)) { const c = s ? w[0].toUpperCase() + w.slice(1) : w; if ((s + c).length > 30 && s) break; s += c; }
  s = s.replace(/^[0-9]+/, "");
  return s || "text";
}
const KEYWORDS = new Set("break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof new return super switch this throw try typeof var void while with yield let static await async of".split(" "));
function lineCol(src, pos) { let l = 1, last = -1; for (let i = src.indexOf("\n"); i >= 0 && i < pos; i = src.indexOf("\n", i + 1)) { l++; last = i; } return l; }
const snip = s => String(s).replace(/\s+/g, " ").slice(0, 90);

// ---------------------------------------------------------------- dictionary
// the group file js/i18n/ru/<group>.js: read by evaluating it against a stub I18N; new entries are APPENDED as text (hand edits stay)
const dictPath = group => path.join(opt.root, "js/i18n/ru", group + ".js");
function readDict(group) {
  const out = {};
  try { const src = fs.readFileSync(dictPath(group), "utf8"); new Function("I18N", src)({add: (c, o) => Object.assign(out, o)}); } catch (e) { if (e.code !== "ENOENT") die("cannot read " + dictPath(group) + ": " + e.message); }
  return out;
}
const dict = opt.check ? {} : readDict(opt.group), newKeys = {};
const byText = {};   // module prefix + "\0" + JSON(text) → key (reuse the same text inside a module)
for (const k of Object.keys(dict)) byText[k.replace(/\.[^.]+$/, "") + "\0" + JSON.stringify(dict[k])] = k;
function keyFor(mod, value) {
  const pre = opt.group + "." + mod, id = pre + "\0" + JSON.stringify(value);
  if (byText[id]) return byText[id];
  const base = pre + "." + slug(typeof value === "string" ? value : value.other || value.many || "plural");
  let k = base, n = 2;
  while (k in dict || k in newKeys) { k = base + n++; }
  newKeys[k] = value; dict[k] = value; byText[id] = k;
  return k;
}

// ---------------------------------------------------------------- JS
const FN = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);
const SEARCH_METHODS = new Set(["includes", "indexOf", "lastIndexOf", "startsWith", "endsWith", "split", "replace", "replaceAll", "match", "matchAll", "search", "test", "exec", "localeCompare", "has", "get", "set", "delete", "add"]);
function patNames(p, out) {
  if (!p) return out;
  if (p.type === "Identifier") out.push(p.name);
  else if (p.type === "ObjectPattern") p.properties.forEach(q => patNames(q.type === "RestElement" ? q.argument : q.value, out));
  else if (p.type === "ArrayPattern") p.elements.forEach(q => patNames(q, out));
  else if (p.type === "AssignmentPattern") patNames(p.left, out);
  else if (p.type === "RestElement") patNames(p.argument, out);
  return out;
}
// names declared directly in a scope node (var hoisting: for a function, var anywhere inside it)
function declared(scope) {
  const names = [];
  const stmts = n => { (n.body || n.consequent || []).forEach && (n.body || n.consequent || []).forEach(s => decl(s)); };
  function decl(s, hoist) {
    if (!s) return;
    if (s.type === "VariableDeclaration") { if (hoist || s.kind !== "var") s.declarations.forEach(d => patNames(d.id, names)); }
    else if (s.type === "FunctionDeclaration" && s.id) names.push(s.id.name);
    else if (s.type === "ClassDeclaration" && s.id) names.push(s.id.name);
  }
  function hoistVars(n) {   // var inside blocks of a function
    if (!n || typeof n.type !== "string" || FN.has(n.type)) return;
    if (n.type === "VariableDeclaration" && n.kind === "var") n.declarations.forEach(d => patNames(d.id, names));
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(hoistVars); else if (v && typeof v.type === "string") hoistVars(v); }
  }
  if (FN.has(scope.type)) {
    scope.params.forEach(p => patNames(p, names));
    if (scope.type === "FunctionExpression" && scope.id) names.push(scope.id.name);
    if (scope.body.type === "BlockStatement") { hoistVars(scope.body); scope.body.body.forEach(s => decl(s)); }
  } else if (scope.type === "BlockStatement" || scope.type === "Program") scope.body.forEach(s => decl(s));
  else if (scope.type === "SwitchStatement") scope.cases.forEach(c => c.consequent.forEach(s => decl(s)));
  else if (scope.type === "ForStatement" && scope.init) decl(scope.init);
  else if ((scope.type === "ForInStatement" || scope.type === "ForOfStatement")) decl(scope.left);
  else if (scope.type === "CatchClause") patNames(scope.param, names);
  return names;
}
const shadowCache = new WeakMap();
function shadowed(anc, name) {
  for (const a of anc) {
    if (!(FN.has(a.type) || ["BlockStatement", "Program", "SwitchStatement", "ForStatement", "ForInStatement", "ForOfStatement", "CatchClause"].includes(a.type))) continue;
    let d = shadowCache.get(a); if (!d) { d = declared(a); shadowCache.set(a, d); }
    if (d.includes(name)) return true;
  }
  return false;
}

function processJs(file, rel) {
  const src = fs.readFileSync(file, "utf8"), mod = path.basename(file, ".js");
  const comments = [];
  let ast;
  try { ast = acorn.parse(src, {ecmaVersion: "latest", sourceType: "script", locations: false, allowHashBang: true, allowReturnOutsideFunction: true, onComment: comments}); }
  catch (e) { return {error: "parse error: " + e.message}; }
  const ignoreLines = new Set();
  comments.forEach(c => {
    if (!/i18n-ignore/.test(c.value)) return;
    const l = lineCol(src, c.start), lineStart = src.lastIndexOf("\n", c.start - 1) + 1;
    ignoreLines.add(l); if (!src.slice(lineStart, c.start).trim()) ignoreLines.add(lineCol(src, c.end) + 1);   // alone on its line: covers the next line too
  });
  const ignored = n => { for (let l = lineCol(src, n.start); l <= lineCol(src, n.end - 1); l++) if (ignoreLines.has(l)) return true; return false; };
  const edits = [], hard = [], consumed = new Set();
  const addHard = (n, kind, note) => hard.push({line: lineCol(src, n.start), kind, text: snip(src.slice(n.start, n.end)), note});
  const isStr = n => n && n.type === "Literal" && typeof n.value === "string";
  const isPluralCall = n => n && n.type === "CallExpression" && n.callee.type === "Identifier" && opt.plural.includes(n.callee.name);
  const same = (a, b) => src.slice(a.start, a.end) === src.slice(b.start, b.end);

  // text of src[s,e] with the inner edits applied (an inner edit is fully inside an outer one: only outermost are applied)
  const render = (s, e) => {
    const inside = edits.filter(x => x.start >= s && x.end <= e);
    const top = inside.filter(x => !inside.some(y => y !== x && y.start <= x.start && y.end >= x.end && (y.start < x.start || y.end > x.end))).sort((a, b) => a.start - b.start);
    let out = "", at = s;
    top.forEach(x => { out += src.slice(at, x.start) + x.text(); at = x.end; });
    return out + src.slice(at, e);
  };
  const callT = (anc, key, vars) => {
    const fn = shadowed(anc, "t") ? "I18N.t" : "t";
    return vars && vars.length ? `${fn}(${JSON.stringify(key)}, {${vars.map(([n, ex]) => n === ex ? n : n + ": " + ex).join(", ")}})` : `${fn}(${JSON.stringify(key)})`;
  };
  const callTn = (anc, key, countExpr, extra) => `${shadowed(anc, "tn") ? "I18N.tn" : "tn"}(${JSON.stringify(key)}, ${countExpr}${extra ? ", " + extra : ""})`;
  function nameOf(n) {
    if (!n) return "v";
    if (n.type === "Identifier") return n.name;
    if (n.type === "MemberExpression" && !n.computed) return n.property.name;
    if (n.type === "CallExpression") { const c = n.callee; if (c.type === "Identifier" && /^(esc|String|Number|fmtNum|titleHTML|num)$/.test(c.name) && n.arguments[0]) return nameOf(n.arguments[0]); return c.type === "Identifier" ? c.name : c.type === "MemberExpression" && !c.computed ? c.property.name : "v"; }
    if (n.type === "AwaitExpression" || n.type === "UnaryExpression") return nameOf(n.argument);
    if (n.type === "ConditionalExpression") return nameOf(n.test);                  // cond ? "a" : "" → named after the condition
    if (n.type === "LogicalExpression" || n.type === "BinaryExpression") return nameOf(n.left);
    return "v";
  }
  // pieces = [{text} | {expr: node} | {synth: () => code, hint}] → the dictionary text + the var list [name, node|synth]
  function build(pieces) {
    const used = new Set(), vars = [];
    let text = "";
    for (const p of pieces) {
      if (p.text != null) { text += p.text; continue; }
      let nm = (p.hint || (p.expr && nameOf(p.expr)) || "v").replace(/[^A-Za-z0-9_$]/g, ""); if (!/^[A-Za-z_$]/.test(nm) || KEYWORDS.has(nm)) nm = "v";
      const sig = p.expr ? src.slice(p.expr.start, p.expr.end) : null;
      const prev = sig != null ? vars.find(([, q]) => q.expr && src.slice(q.expr.start, q.expr.end) === sig) : null;
      if (prev) { text += "{" + prev[0] + "}"; continue; }                          // the same expression again → the same variable
      let u = nm, i = 2; while (used.has(u)) u = nm + i++;
      used.add(u); vars.push([u, p]); text += "{" + u + "}";
    }
    return {text, vars};
  }
  // «${N} ${plural(N, a, b, c)}» (also fmtNum(N)) → one tn() expression; a lone plural(...) → tn() with the bare noun forms
  function mergePlurals(items, anc) {
    const out = [];
    for (const it of items) {
      const c = it.expr;
      if (c && isPluralCall(c) && c.arguments.length === 4 && c.arguments.slice(1).every(isStr) && !consumed.has(c)) {
        const X = c.arguments[0], v = c.arguments.slice(1).map(f => f.value);
        const prevText = out.length > 0 && out[out.length - 1].text, prevExpr = out.length > 1 && out[out.length - 2].expr;
        const isFmt = prevExpr && prevExpr.type === "CallExpression" && prevExpr.callee.name === "fmtNum" && prevExpr.arguments.length === 1 && same(prevExpr.arguments[0], X);
        const withNum = prevText === " " && prevExpr && (same(prevExpr, X) || isFmt);
        const pre = withNum ? "{n} " : "";
        const key = keyFor(mod, {one: pre + v[0], few: pre + v[1], many: pre + v[2], other: pre + v[2]});
        if (withNum) out.length -= 2;
        const numExpr = withNum && isFmt ? prevExpr : null;
        out.push({synth: () => callTn(anc, key, render(X.start, X.end), numExpr ? "{n: " + render(numExpr.start, numExpr.end) + "}" : ""), hint: "count", call: c, num: withNum ? prevExpr : null, key});
        consumed.add(c); c.arguments.forEach(a => consumed.add(a));
        if (numExpr) consumed.add(numExpr);
        continue;
      }
      out.push(it);
    }
    return out;
  }
  const hasPluralLeft = ex => { let f = false; (function w(x) { if (f || !x || typeof x.type !== "string") return; if (isPluralCall(x) && !consumed.has(x)) f = true; for (const k of Object.keys(x)) { const v = x[k]; if (Array.isArray(v)) v.forEach(w); else if (v && typeof v.type === "string") w(v); } })(ex); return f; };
  // pieces already merged; the nested candidates of the expressions are walked BEFORE this is called
  function convert(n, anc, pieces) {
    const b = build(pieces);
    if (!CYR.test(b.text)) return false;
    if (pieces.some(p => p.expr && hasPluralLeft(p.expr))) return false;
    const key = keyFor(mod, b.text);
    edits.push({start: n.start, end: n.end, text: () => callT(anc, key, b.vars.map(([nm, p]) => [nm, p.synth ? p.synth() : render(p.expr.start, p.expr.end)])), key, from: snip(src.slice(n.start, n.end))});
    return true;
  }
  const tplPieces = n => { const p = []; n.quasis.forEach((q, i) => { p.push({text: q.value.cooked}); if (n.expressions[i]) p.push({expr: n.expressions[i]}); }); return p; };
  const walkExprs = (pieces, here) => pieces.forEach(p => { if (p.expr) walk(p.expr, here); });

  function walk(n, anc) {
    if (!n || typeof n.type !== "string") return;
    if (consumed.has(n)) return;
    const parent = anc[anc.length - 1], inFn = anc.some(a => FN.has(a.type) || a.type === "MethodDefinition");
    const here = anc.concat([n]);
    if (isPluralCall(n)) {
      if (!ignored(n)) addHard(n, "plural", "→ tn(\"" + opt.group + "." + mod + ".key\", n): {one, few, many, other}; forms here: " + n.arguments.slice(1).map(a => isStr(a) ? a.value : "?").join(" / "));
      n.arguments.forEach(a => { if (isStr(a)) consumed.add(a); else walk(a, here); });
      return;
    }
    if (isStr(n) && CYR.test(n.value)) return onString(n, anc, inFn);
    if (n.type === "Literal" && n.regex && CYR.test(n.regex.pattern)) { if (!ignored(n)) addHard(n, "regex", "a regex with Cyrillic: leave (data) or build from a dictionary by hand"); return; }
    if (n.type === "TemplateLiteral" && (n.quasis.some(q => CYR.test(q.value.cooked)) || n.expressions.some(isPluralCall)) && !(parent && parent.type === "TaggedTemplateExpression")) return onTemplate(n, anc, inFn);
    if (n.type === "BinaryExpression" && n.operator === "+" && !(parent && parent.type === "BinaryExpression" && parent.operator === "+" && parent.left === n) && onChain(n, anc, inFn)) return;
    for (const k of Object.keys(n)) { if (k === "type") continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => walk(c, here)); else if (v && typeof v.type === "string") walk(v, here); }
  }
  walk(ast, []);

  function hardContext(n, anc) {
    const parent = anc[anc.length - 1];
    if (parent.type === "BinaryExpression" && ["==", "===", "!=", "!=="].includes(parent.operator)) return "compared with == / ===";
    if (parent.type === "SwitchCase" && parent.test === n) return "switch case";
    if (parent.type === "Property" && parent.key === n && !parent.computed) return "object key";
    if (parent.type === "MemberExpression" && parent.computed && parent.property === n) return "computed property";
    if (parent.type === "CallExpression" && parent.callee.type === "MemberExpression" && SEARCH_METHODS.has(parent.callee.property.name) && parent.arguments.includes(n)) return "argument of ." + parent.callee.property.name + "()";
    if (parent.type === "NewExpression" && parent.callee.name === "RegExp") return "RegExp source";
    if (parent.type === "CallExpression" && parent.callee.type === "MemberExpression" && parent.callee.object.name === "console") return "console";
    if (parent.type === "ExpressionStatement") return "directive";
    return "";
  }
  function onString(n, anc, inFn) {
    if (ignored(n)) return;
    const why = hardContext(n, anc);
    if (why === "console" || why === "directive") return;
    if (why) return addHard(n, "context", why);
    if (!inFn) return addHard(n, "load-time", "evaluated once at load: it will not follow a language switch — make it lazy (a function / getter) and use t() there");
    const key = keyFor(mod, n.value);
    edits.push({start: n.start, end: n.end, text: () => callT(anc, key), key, from: snip(src.slice(n.start, n.end))});
  }
  function onTemplate(n, anc, inFn) {
    if (ignored(n)) return;
    const why = hardContext(n, anc);
    if (why === "console") return;
    if (why) return addHard(n, "context", why);
    const here = anc.concat([n]), pieces = mergePlurals(tplPieces(n), anc);
    walkExprs(pieces, here);
    if (!inFn) return addHard(n, "load-time", "evaluated once at load: make it lazy");
    if (!CYR.test(build(pieces).text) && pieces.some(p => p.synth)) {          // no text of its own left: only the «N plural(N,…)» spots become tn()
      pieces.filter(p => p.synth).forEach(p => {
        const st = src.lastIndexOf("${", (p.num || p.call).start), en = src.indexOf("}", p.call.end) + 1;
        edits.push({start: st, end: en, text: () => "${" + p.synth() + "}", key: p.key, from: snip(src.slice(st, en)), anc});
      });
      return;
    }
    if (!convert(n, anc, pieces)) addHard(n, "template", "a plural call is left in it / could not be converted — by hand");
  }
  function onChain(n, anc, inFn) {
    const items = []; let cur = n;
    while (cur.type === "BinaryExpression" && cur.operator === "+") { items.unshift(cur.right); cur = cur.left; }
    items.unshift(cur);
    const cyr = x => (isStr(x) && CYR.test(x.value)) || (x.type === "TemplateLiteral" && x.quasis.some(q => CYR.test(q.value.cooked)));
    if (!items.some(cyr) && !items.some(isPluralCall)) return false;                        // no Cyrillic piece → the normal walk
    if (ignored(n)) return true;
    const here = anc.concat([n]);
    const first = items[0];
    if (!(isStr(first) || first.type === "TemplateLiteral")) {
      addHard(n, "concat", "a + chain that does not start with a string (a number addition first?) — by hand");
      items.forEach(x => { if (isStr(x)) consumed.add(x); else walk(x, here); });
      return true;
    }
    const pieces = [];
    items.forEach(x => { if (isStr(x)) pieces.push({text: x.value}); else if (x.type === "TemplateLiteral") tplPieces(x).forEach(p => pieces.push(p)); else pieces.push({expr: x}); });
    const merged = mergePlurals(pieces, anc);
    items.forEach(x => { if (isStr(x)) consumed.add(x); });
    walkExprs(merged, here);
    if (!inFn) { addHard(n, "load-time", "evaluated once at load: make it lazy"); return true; }
    if (!convert(n, anc, merged)) addHard(n, "concat", "could not be converted — by hand");
    return true;
  }

  // --check: what Cyrillic is left (strings / templates / regexes, not comments, not ignored)
  if (opt.check) {
    const left = [];
    (function w(n) {
      if (!n || typeof n.type !== "string") return;
      if (n.type === "Literal" && ((typeof n.value === "string" && CYR.test(n.value)) || (n.regex && CYR.test(n.regex.pattern)))) { if (!ignored(n)) left.push({line: lineCol(src, n.start), text: snip(src.slice(n.start, n.end))}); return; }
      if (n.type === "TemplateLiteral") n.quasis.forEach(q => { if (CYR.test(q.value.cooked) && !ignored(q)) left.push({line: lineCol(src, q.start), text: snip(src.slice(q.start, q.end))}); });
      for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(w); else if (v && typeof v.type === "string") w(v); }
    })(ast);
    // identifiers with Cyrillic (a variable named in Russian) are code, not strings
    return {left};
  }
  // apply the top-level edits
  const top = edits.filter(x => !edits.some(y => y !== x && y.start <= x.start && y.end >= x.end && (y.start < x.start || y.end > x.end)));
  top.sort((a, b) => a.start - b.start);
  let out = "", at = 0;
  top.forEach(x => { out += src.slice(at, x.start) + x.text(); at = x.end; });
  out += src.slice(at);
  return {out, count: edits.length, edits, hard, changed: out !== src};
}

// ---------------------------------------------------------------- HTML
const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
const INLINE = new Set("a b i em strong span small mark u code kbd sup sub br s".split(" "));
const decode = s => s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&");
function parseHtml(src) {
  const root = {tag: "#root", children: [], attrs: [], open: [0, 0], close: [src.length, src.length]}, stack = [root];
  const re = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/([A-Za-z][\w:-]*)\s*>|<([A-Za-z][\w:-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|[^<]+|</g;
  let m;
  while ((m = re.exec(src))) {
    const top = stack[stack.length - 1], s = m.index, e = s + m[0].length;
    if (m[0].startsWith("<!--")) { top.children.push({type: "comment", start: s, end: e, text: m[0]}); continue; }
    if (m[1]) { top.children.push({type: "raw", tag: m[1], start: s, end: e}); continue; }
    if (m[2]) { const i = stack.map(x => x.tag).lastIndexOf(m[2].toLowerCase()); if (i > 0) { stack[i].close = [s, e]; stack.length = i; } continue; }
    if (m[3]) {
      const tag = m[3].toLowerCase(), attrs = [], are = /([^\s"'>\/=]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|[^\s"'>]+))?/g;
      let a, base = s + 1 + m[3].length;
      while ((a = are.exec(m[4]))) { const raw = a[2] == null ? "" : a[2], q = raw[0] === '"' || raw[0] === "'"; attrs.push({name: a[1].toLowerCase(), value: a[3] != null ? a[3] : a[4] != null ? a[4] : raw, start: base + a.index, end: base + a.index + a[0].length, quoted: q}); }
      const el = {type: "el", tag, attrs, open: [s, e], close: null, children: [], parent: top, start: s};
      top.children.push(el);
      if (!VOID.has(tag) && !m[5]) stack.push(el); else el.close = [e, e];
      continue;
    }
    if (m[0] === "<") { top.children.push({type: "text", start: s, end: e, text: "<"}); continue; }
    top.children.push({type: "text", start: s, end: e, text: m[0]});
  }
  return root;
}
function processHtml(file, rel, check) {
  const src = fs.readFileSync(file, "utf8"), mod = path.basename(file, path.extname(file)), root = parseHtml(src);
  const edits = [], hard = [], left = [];
  const attrOf = (el, n) => (el.attrs.find(a => a.name === n) || {}).value;
  const innerSrc = el => src.slice(el.open[1], el.close ? el.close[0] : el.open[1]);
  const hasMarker = el => el.attrs.some(a => a.name === "data-i18n" || a.name === "data-i18n-html");
  let ignoreNext = false;
  const insertAt = (el, text) => edits.push({start: el.open[0] + 1 + el.tag.length, end: el.open[0] + 1 + el.tag.length, add: text});
  function coverage(el) {   // is any Cyrillic left in the element (not covered)?
    const w = n => (n.children || []).some(c => c.type === "text" ? CYR.test(c.text) : c.type === "el" ? (!hasMarker(c) && (c.attrs.some(a => CYR.test(a.value) && !coveredAttr(c, a.name)) || w(c))) : false);
    return w(el);
  }
  const coveredAttr = (el, name) => (attrOf(el, "data-i18n-attr") || "").split(";").some(p => p.split(":")[0].trim() === name);
  const plainInline = el => {   // only inline tags without id / data-* / on* inside (their identity does not matter)
    return el.children.every(c => c.type === "text" || c.type === "comment" || (c.type === "el" && INLINE.has(c.tag) && !c.attrs.some(a => a.name === "id" || a.name.startsWith("data-") || a.name.startsWith("on") || (CYR.test(a.value) && ["title", "aria-label", "alt", "placeholder"].includes(a.name))) && plainInline(c)));
  };
  function visit(el) {
    let skipNext = false;
    for (let i = 0; i < el.children.length; i++) {
      const c = el.children[i];
      if (c.type === "comment") { if (/i18n-ignore/.test(c.text)) skipNext = true; continue; }
      if (c.type === "text" && !c.text.trim()) continue;
      if (c.type === "raw" && check && c.tag === "script") { const body = src.slice(c.start, c.end).replace(/\/\*[\s\S]*?\*\//g, ""), m = body.match(/[^\n]*[А-Яа-яЁё][^\n]*/); if (m) left.push({line: lineCol(src, c.start), text: "inline <script>: " + snip(m[0]) + " (runs before our JS: the old-browser notice) — leave", exception: true}); }
      if (c.type !== "el") { if (c.type === "text") skipNext = false; continue; }
      const skip = skipNext; skipNext = false;
      if (skip) continue;
      handle(c);
    }
  }
  function handle(el) {
    if (check && el.tag === "script" && CYR.test(innerSrc(el))) left.push({line: lineCol(src, el.start), text: "inline <script>: " + snip(innerSrc(el).match(/[^\n]*[А-Яа-яЁё][^\n]*/)[0]) + " (runs before our JS — the old-browser notice) — leave", exception: true});
    if (["script", "style", "svg", "noscript", "head"].includes(el.tag) && el.tag !== "head") { if (CYR.test(innerSrc(el)) && el.tag === "svg") hard.push({line: lineCol(src, el.start), kind: "svg", text: snip(innerSrc(el)), note: "text inside svg"}); return; }
    // attributes
    const attrs = [];
    const isMeta = el.tag === "meta";
    for (const a of el.attrs) {
      if (!CYR.test(a.value) || !["placeholder", "title", "aria-label", "alt", "content", "label", "value"].includes(a.name)) continue;
      if (isMeta && /^(og:|twitter:)/.test(attrOf(el, "property") || attrOf(el, "name") || "")) { left.push({line: lineCol(src, a.start), text: "meta " + (attrOf(el, "property") || attrOf(el, "name")) + " (crawlers read it, no JS) — leave", exception: true}); continue; }
      if (coveredAttr(el, a.name)) continue;
      attrs.push(a);
    }
    const jsManaged = attrOf(el, "data-i18n-js") != null;   // data-i18n-js: a text / attribute that JS sets itself (a redraw registered with onUiLang): not data-i18n, and not a leftover
    if (check) {
      if (!jsManaged) attrs.forEach(a => left.push({line: lineCol(src, a.start), text: `${el.tag}[${a.name}] ${snip(a.value)}`}));
      if (el.tag === "head" || hasMarker(el) || jsManaged || ["title"].includes(el.tag)) { if (el.tag === "head") visit(el); return; }
      if (el.children.some(c => c.type === "text" && CYR.test(c.text))) left.push({line: lineCol(src, el.start), text: `${el.tag}: ${snip(el.children.filter(c => c.type === "text").map(c => c.text).join(" "))}`});
      visit(el); return;
    }
    if (jsManaged) return;
    if (attrs.length) {
      const parts = attrs.map(a => { const v = decode(a.value); return a.name + ":" + keyFor(mod, v); });
      const existing = attrOf(el, "data-i18n-attr");
      if (existing != null) hard.push({line: lineCol(src, el.start), kind: "attr", text: snip(src.slice(el.open[0], el.open[1])), note: "data-i18n-attr exists but does not cover " + attrs.map(a => a.name)});
      else insertAt(el, ` data-i18n-attr="${parts.join(";")}"`);
    }
    if (el.tag === "head" || el.tag === "title") { if (el.tag === "head") visit(el); return; }
    if (hasMarker(el)) return;
    // content
    const direct = el.children.some(c => c.type === "text" && CYR.test(c.text));
    const deep = el.children.some(c => c.type === "el") && coverageDeep(el);
    if (!direct && !deep) { if (el.children.some(c => c.type === "el")) visit(el); return; }
    const kids = el.children.filter(c => c.type === "el");
    if (!kids.length) {
      const v = decode(innerSrc(el)).replace(/\s+/g, " ").trim();
      insertAt(el, ` data-i18n="${keyFor(mod, v)}"`);
    } else if (plainInline(el)) {
      const v = innerSrc(el).replace(/\s+/g, " ").trim();
      insertAt(el, ` data-i18n-html="${keyFor(mod, v)}"`);
    } else {
      // wrap each run of Cyrillic text; recurse into the elements
      let skipNext = false;
      el.children.forEach(c => {
        if (c.type === "comment") { if (/i18n-ignore/.test(c.text)) skipNext = true; return; }
        if (c.type === "el" && skipNext) { skipNext = false; return; }
        if (c.type === "text" && CYR.test(c.text)) {
          const lead = c.text.match(/^\s*/)[0].length, trail = c.text.match(/\s*$/)[0].length, body = c.text.slice(lead, c.text.length - trail);
          const v = decode(body).replace(/\s+/g, " ");
          edits.push({start: c.start + lead, end: c.start + lead, add: `<span data-i18n="${keyFor(mod, v)}">`});
          edits.push({start: c.end - trail, end: c.end - trail, add: "</span>"});
        } else if (c.type === "el") handle(c);
      });
    }
  }
  const coverageDeep = el => el.children.some(c => c.type === "el" && !hasMarker(c) && (c.attrs.some(a => CYR.test(a.value) && ["placeholder", "title", "aria-label", "alt"].includes(a.name) && !coveredAttr(c, a.name)) || c.children.some(d => d.type === "text" && CYR.test(d.text)) || coverageDeep(c)));
  visit(root);
  if (check) return {left};
  edits.sort((a, b) => a.start - b.start || (a.add === "</span>" ? -1 : 1));
  let out = "", at = 0;
  edits.forEach(x => { out += src.slice(at, x.start) + x.add; at = x.end; });
  out += src.slice(at);
  return {out, count: edits.length, hard, changed: out !== src, edits};
}

// ---------------------------------------------------------------- --keys: every t("key") / data-i18n key exists in the dictionaries
function verifyKeys() {
  const all = {};
  for (const g of ["core", "play", "words", "extras"]) Object.assign(all, readDict(g));
  const used = new Set(); let bad = 0;
  const jsDir = path.join(opt.root, "js"), files = fs.readdirSync(jsDir).filter(f => f.endsWith(".js") && f !== "i18n.js").map(f => path.join(jsDir, f)).concat(path.join(opt.root, "index.html"));
  for (const f of files) {
    const src = fs.readFileSync(f, "utf8"), rel = path.relative(opt.root, f);
    const re = /\b(?:I18N\.)?tn?\(\s*(["'`])((?:[a-z]+)\.[A-Za-z0-9_.]+)\1|data-i18n(?:-html)?="([^"]+)"|data-i18n-attr="([^"]+)"/g;
    let m;
    while ((m = re.exec(src))) {
      const keys = m[2] ? [m[2]] : m[3] ? [m[3]] : m[4].split(";").map(x => x.slice(x.indexOf(":") + 1).trim());
      for (const k of keys) { used.add(k); if (!(k in all)) { bad++; console.log(`${rel}:${lineCol(src, m.index)}: no such key «${k}»`); } }
    }
    // dynamic keys: t(`a.b.${x}`) → every key with that prefix counts as used
    const dyn = /\bt\(\s*`([a-z]+\.[A-Za-z0-9_.]*)\$\{/g;
    while ((m = dyn.exec(src))) Object.keys(all).filter(k => k.startsWith(m[1])).forEach(k => used.add(k));
  }
  // t("g.m.key") where a local variable named t / tn hides the global function → «t is not a function» at run time: use I18N.t
  for (const f of files.filter(f => f.endsWith(".js"))) {
    let ast; try { ast = acorn.parse(fs.readFileSync(f, "utf8"), {ecmaVersion: "latest", sourceType: "script", locations: true}); } catch (e) { continue; }
    (function w(n, anc) {
      if (!n || typeof n.type !== "string") return;
      if (n.type === "CallExpression" && n.callee.type === "Identifier" && (n.callee.name === "t" || n.callee.name === "tn") && n.arguments[0] && n.arguments[0].type !== "Identifier" && /^["'`][a-z]+\.\w/.test(fs.readFileSync(f, "utf8").slice(n.arguments[0].start, n.arguments[0].start + 40)) && shadowed(anc, n.callee.name)) {
        bad++; console.log(`${path.relative(opt.root, f)}:${n.loc.start.line}: ${n.callee.name}("…") is hidden by a local variable ${n.callee.name} → write I18N.${n.callee.name}(…) or rename the local`);
      }
      for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach(c => w(c, anc.concat([n]))); else if (v && typeof v.type === "string") w(v, anc.concat([n])); }
    })(ast, []);
  }
  const unused = Object.keys(all).filter(k => !used.has(k) && !/^server\./.test(k));
  unused.forEach(k => console.log(`unused key (warning): ${k}`));
  console.log(bad ? `\ni18n-extract --keys: ${bad} missing key(s)` : `\ni18n-extract --keys: all keys exist (${used.size} used, ${unused.length} unused)`);
  process.exit(bad ? 1 : 0);
}
if (opt.keys) verifyKeys();

// ---------------------------------------------------------------- main
let anyLeft = 0, anyHard = 0;
const hardAll = [];
for (const f of opt.files) {
  const file = path.resolve(f), rel = path.relative(opt.root, file).replace(/\\/g, "/");
  if (NEVER.some(re => re.test(rel))) { console.log(`${rel}: skipped (data / dictionary file)`); continue; }
  const isHtml = /\.html?$/.test(file);
  let r;
  try { r = isHtml ? processHtml(file, rel, opt.check) : processJs(file, rel); } catch (e) { console.error(rel + ": " + e.stack); process.exitCode = 2; continue; }
  if (r.error) { console.error(`${rel}: ${r.error}`); process.exitCode = 2; continue; }
  if (opt.check) {
    const real = r.left.filter(x => !x.exception);
    real.forEach(x => console.log(`${rel}:${x.line}: ${x.text}`));
    r.left.filter(x => x.exception).forEach(x => console.log(`${rel}:${x.line}: (exception) ${x.text}`));
    anyLeft += real.length; continue;
  }
  console.log(`${rel}: ${r.count} replacement(s)${r.hard.length ? ", " + r.hard.length + " hard" : ""}`);
  if (opt.verbose) (r.edits || []).forEach(x => console.log(`   ${x.key ? x.key + "  ←  " : "+ "}${x.from || x.add}`));
  r.hard.forEach(h => hardAll.push({file: rel, ...h}));
  if (opt.write && r.changed) fs.writeFileSync(file, r.out);
}
if (opt.check) { console.log(anyLeft ? `\ni18n-extract --check: ${anyLeft} place(s) with Cyrillic left` : "\ni18n-extract --check: clean"); process.exit(anyLeft ? 1 : 0); }
const nk = Object.keys(newKeys);
if (hardAll.length) {
  console.log(`\nHARD places (${hardAll.length}) — by hand (tools/I18N.md):`);
  hardAll.forEach(h => console.log(`  ${h.file}:${h.line} [${h.kind}] ${h.text}${h.note ? "\n      → " + h.note : ""}`));
}
if (nk.length) {
  console.log(`\n${nk.length} new key(s) ${opt.write ? "written to" : "would go to"} js/i18n/ru/${opt.group}.js`);
  if (opt.write) {
    const lines = nk.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(newKeys[k])},`).join("\n") + "\n";
    const p = dictPath(opt.group);
    fs.mkdirSync(path.dirname(p), {recursive: true});
    if (!fs.existsSync(p)) fs.writeFileSync(p, `// LT Quest — Russian texts, group «${opt.group}» (key: ${opt.group}.<module>.<name>; see tools/I18N.md).\n// New entries are appended by tools/i18n-extract.js — keep this file a plain list (no code), comments are fine.\nI18N.add("ru", {\n});\n`);
    let s = fs.readFileSync(p, "utf8");
    const i = s.lastIndexOf("});");
    if (i < 0) die(p + ": no closing «});» found");
    fs.writeFileSync(p, s.slice(0, i) + lines + s.slice(i));
  } else console.log(nk.slice(0, 400).map(k => `  ${k}: ${JSON.stringify(newKeys[k])}`).join("\n"));
}
if (!opt.write) console.log("\n(dry run — add --write to change the files)");
