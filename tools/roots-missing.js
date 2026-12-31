// Which words of the lessons have no family in js/roots/<code>.js yet («пополни корни»).
// usage, from game/: node tools/roots-missing.js [lt|sk|nb] [lessons backup .json …]   — always reads content/<code>/ru/builtin.js too; SHOW=1 = the groups too
// Prints: dictionary forms without a family, then forms whose gloss names no dictionary form. Many have no relatives at all: that is fine.
const fs = require("fs"), vm = require("vm");
const args = process.argv.slice(2), C = /^[a-z]{2}$/.test(args[0]) ? args.shift() : "lt", BUILTIN = [], ctx = vm.createContext({window: {LANGS: {}}, BUILTIN, console});
const run = f => vm.runInContext(fs.readFileSync(f, "utf8"), ctx);
run(`js/langs/${C}.js`); run(`js/roots/${C}.js`);
vm.runInContext(`var LANG = window.LANGS.${C}, plain = s => LANG.fold(s.toLowerCase());`, ctx); run("js/family.js"); run("content/" + C + "/ru/builtin.js");
const packs = [...BUILTIN, ...args.flatMap(f => Object.values(JSON.parse(fs.readFileSync(f, "utf8"))))];
const G = new Map();
packs.forEach(p => (p.sentences || p.story || []).forEach(s => Object.entries(s.words || {}).forEach(([w, tr]) => {
  const k = w.toLowerCase().replace(/^[„"«»“‚‘'(]+|[.,!?;:…"»«“”‘’')]+$/g, ""); if (!/\p{L}/u.test(k)) return;
  if (!G.has(k)) G.set(k, new Set()); G.get(k).add(String(tr));
})));
ctx.words = [...G].map(([k, g]) => ({k, nt: [...g][0]})); ctx.G = G;
const F = vm.runInContext("famIndex(words, G)", ctx), no = [], self = [];
F.byLemma.forEach((es, l) => { if (!vm.runInContext(`famIds(${JSON.stringify(l)})`, ctx).length) (es.some(e => e.k !== l) ? no : self).push(l); });
console.log(`${G.size} forms, ${F.byLemma.size} dictionary forms, ${F.byLemma.size - no.length - self.length} in a family`);
console.log("\nNo family:\n" + no.sort().join(" ") + "\n\nNo family, no dictionary form in the gloss:\n" + self.sort().join(" "));
if (process.env.SHOW){ console.log("\nGroups:"); F.byFam.forEach((ls, i) => { if (ls.length > 1) console.log(ls.join(" ")); }); console.log("\nForms:"); F.byLemma.forEach((es, l) => { if (es.length > 1) console.log(l + ": " + es.map(e => e.k).join(" ")); }); }
