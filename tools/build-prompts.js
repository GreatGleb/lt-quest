#!/usr/bin/env node
// Я5: the root PLAYER_PROMPT.md / CHATGPT_INSTRUCTIONS.md / BRIDGE_PROMPT.md are GENERATED from prompts/ru/*.md + the
// language config js/langs/lt.js (course lt, interface ru). usage (from the repo root): node tools/build-prompts.js [--check]
//   no flag: rewrites the three files;  --check: exits 1 if one of them differs from what the templates give.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const FILES = {player: "PLAYER_PROMPT.md", instructions: "CHATGPT_INSTRUCTIONS.md", bridge: "BRIDGE_PROMPT.md"};
const ctx = {window: {}, document: {addEventListener(){}}, console,
  fetch: async url => { const f = path.join(root, url.split("?")[0]); return fs.existsSync(f) ? {ok: true, status: 200, text: async () => fs.readFileSync(f, "utf8")} : {ok: false, status: 404}; }};
ctx.window = ctx; vm.createContext(ctx);
for (const f of ["js/langs/lt.js", "js/prompts.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, {filename: f});
(async () => {
  await vm.runInContext('promptLoad("ru", ["instructions", "bridge"])', ctx);
  let bad = 0;
  for (const [name, file] of Object.entries(FILES)) {
    const text = vm.runInContext(`renderPrompt(${JSON.stringify(name)}, {}, "ru", "lt")`, ctx) + "\n", p = path.join(root, file);
    if (process.argv.includes("--check")) { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== text) { console.error("DIFFERS: " + file + " (run node tools/build-prompts.js)"); bad = 1; } else console.log("ok " + file); }
    else { fs.writeFileSync(p, text); console.log("wrote " + file); }
  }
  process.exit(bad);
})().catch(e => { console.error(e); process.exit(2); });
