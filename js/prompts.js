// LT Quest — prompts by TEMPLATE (Я5). Every text the game builds or copies for ChatGPT lives in prompts/<ui>/*.md
// (+ small pieces in prompts/<ui>/fragments.json); this file loads them and fills the {{PLACEHOLDERS}}.
// Another learned language = js/langs/<code>.js (names / rules / examples); another interface language = prompts/<ui>/.
// No logic changes for either.
//
// Placeholders (UPPER_CASE, {{NAME}}):
//   from the language config LANGS[course] (js/langs/<code>.js), for the interface language <ui>:
//     promptNames.<ui>.x    → {{TARGET_X}}   (nom → TARGET_NOM, gen → TARGET_GEN, nomCap → TARGET_NOM_CAP — the cases the text needs)
//     promptRules.<ui>.x    → {{RULE_X}}     (letters → RULE_LETTERS …: language-specific rule sentences)
//     promptExamples.<ui>.x → {{EXAMPLE_X}}  (only the STRING examples; object ones are used by the builders in JS; uk / be: promptExOf)
//   always: {{SITE}} (site address), {{TG}} (course code: the field of the phrase in the lesson JSON), {{NT}} (translation
//   language = the interface language).
//   from the builder (js/prompt.js, js/owntext.js): STYLE, LEVEL, … — see the templates.
// A line that is only «{{X}}» or «- {{X}}» is dropped when X is an empty string (an optional line). Values are put in
// ONCE (a value that contains «{{» is not read as a placeholder). An unknown placeholder / a missing value = an error.
// A template file ends with a newline; the rendered text does not (the build tool tools/build-prompts.js adds it back
// when it writes the root PLAYER_PROMPT.md / CHATGPT_INSTRUCTIONS.md / BRIDGE_PROMPT.md).
const PROMPT_SITE = "https://greatgleb.github.io/lt-quest/";
const PROMPT_FILES = ["player", "new-fresh", "new-followup", "own", "own-fix"];    // loaded by the game
const PROMPT_TPL = {}, PROMPT_LOADING = {};                                        // ui → {name: text, "fragments": {…}}
const promptUi = () => typeof uiPromptLang === "function" ? uiPromptLang() : "ru";             // Я4: the interface language that has prompts/<ui>/
const promptCourse = () => typeof CURRENT_COURSE === "string" ? CURRENT_COURSE : "lt";

// load the templates of an interface language once (fetch; the site version in the URL: a template never lags behind the code)
function promptLoad(ui = promptUi(), extra = []){
  const names = PROMPT_FILES.concat(extra).filter(n => !(PROMPT_TPL[ui] && n in PROMPT_TPL[ui]));
  if (!names.length && PROMPT_TPL[ui] && PROMPT_TPL[ui].fragments) return Promise.resolve(PROMPT_TPL[ui]);
  const key = ui + "|" + names.join();
  if (PROMPT_LOADING[key]) return PROMPT_LOADING[key];
  const v = typeof APP_VERSION === "string" ? "?v=" + APP_VERSION : "";
  const get = async f => { const r = await fetch(`prompts/${ui}/${f}${v}`); if (!r.ok) throw new Error("prompts: " + f + " " + r.status); return r.text(); };
  return PROMPT_LOADING[key] = (async () => {
    try {
      const [texts, frag] = await Promise.all([Promise.all(names.map(n => get(n + ".md"))), PROMPT_TPL[ui] && PROMPT_TPL[ui].fragments ? null : get("fragments.json")]);
      const T = PROMPT_TPL[ui] = PROMPT_TPL[ui] || {};
      names.forEach((n, i) => { T[n] = texts[i].replace(/\n$/, ""); });
      if (frag) T.fragments = JSON.parse(frag);
      return T;
    } finally { delete PROMPT_LOADING[key]; }
  })();
}
const promptReady = (ui = promptUi()) => !!(PROMPT_TPL[ui] && PROMPT_FILES.every(n => n in PROMPT_TPL[ui]) && PROMPT_TPL[ui].fragments);

const promptSnake = k => k.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
// the values every template gets: site, codes, and the language config (names / rules / string examples)
function promptBase(ui = promptUi(), course = promptCourse()){
  const L = (window.LANGS || {})[course];
  if (!L) throw new Error("prompts: no language config for course «" + course + "»");
  // Я9: FLAG / TARGET_EN — the course's flag and English name (the names of the player's own ChatGPT project and its chats: «🇱🇹 Lithuanian — PR Mission»)
  // RULE_WORDS is optional («» → its line is left out): only some languages need more to say about «words» (de, en, pl)
  const V = {RULE_WORDS: "", SITE: PROMPT_SITE, TG: course, NT: ui, FLAG: L.flag || "", TARGET_EN: ((L.promptNames || {}).en || {}).nom || L.name || course};
  [["promptNames", "TARGET_"], ["promptRules", "RULE_"], ["promptExamples", "EXAMPLE_"]].forEach(([sec, pre]) => {
    const o = sec === "promptExamples" ? promptExOf(ui, course) : L[sec] && L[sec][ui];
    if (!o) throw new Error(`prompts: ${course} has no ${sec}.${ui}`);
    Object.keys(o).forEach(k => { if (typeof o[k] === "string") V[pre + promptSnake(k)] = o[k]; });
  });
  return V;
}
const promptExample = (key, ui = promptUi(), course = promptCourse()) => promptExOf(ui, course)[key];
// the examples of an interface language: written out in the config, or {from: "ru", why, story, own, cafe, home} — only the translations
// ([phrase, [glosses in the order of the words], note]) of the phrases of another language's examples
function promptExOf(ui, course){
  const all = (window.LANGS[course] || {}).promptExamples || {}, o = all[ui];
  if (!o || !o.from) return o;
  const b = all[o.from], J = x => JSON.stringify(x, null, 2);
  const tr = (s, [nt, glosses, note]) => { const out = {};
    Object.keys(s).forEach(k => { out[k === o.from ? ui : k] = k === o.from ? nt : k === "words" ? Object.fromEntries(Object.keys(s.words).map((w, i) => [w, glosses[i]])) : k === "note" ? note : s[k]; });
    return out; };
  const one = (text, x) => { const p = JSON.parse(text); return J({...p, sentences: [tr(p.sentences[0], x)]}); };
  const story = {...b.story, story: b.story.story.map((s, i) => tr(s, o.story[i]))};
  return {story, ownFix: {...b.ownFix, why: o.why}, ownStory: tr(b.ownStory, o.own), bridgeTitle: b.bridgeTitle, playerStory: J(story), pack: one(b.pack, o.cafe), bridge: one(b.bridge, o.home)};
}

// fill one template text
function promptFill(tpl, vars, name){
  const RE = /\{\{([A-Z0-9_]+)\}\}/g;
  const val = k => { if (vars[k] == null) throw new Error(`prompts: «${name}»: no value for {{${k}}}`); return String(vars[k]); };
  const out = [];
  tpl.split("\n").forEach(line => {
    if (/\{\{/.test(line.replace(RE, ""))) throw new Error(`prompts: «${name}»: broken placeholder in «${line.slice(0, 60)}»`);
    const m = /^(?:- )?\{\{([A-Z0-9_]+)\}\}$/.exec(line);
    if (m && val(m[1]) === "") return;                                   // an optional line without a value
    out.push(line.replace(RE, (_, k) => val(k)));
  });
  return out.join("\n");
}
// sync, the templates must be loaded (await promptLoad())
function renderPrompt(name, vars = {}, ui = promptUi(), course = promptCourse()){
  const T = PROMPT_TPL[ui];
  if (!T || !(name in T)) throw new Error("prompts: «" + name + "» is not loaded");
  return promptFill(T[name], {...promptBase(ui, course), ...vars}, name);
}
// a small piece of text from fragments.json (it may have {{…}} of its own)
function promptFrag(key, vars = {}, ui = promptUi(), course = promptCourse()){
  const T = PROMPT_TPL[ui];
  if (!T || !T.fragments || typeof T.fragments[key] !== "string") throw new Error("prompts: fragment «" + key + "» is missing");
  return promptFill(T.fragments[key], {...promptBase(ui, course), ...vars}, "fragments." + key);
}
// warm up once the page is parsed (APP_VERSION of js/version.js is known then); the sheet loads again if this failed
document.addEventListener("DOMContentLoaded", () => { promptLoad().catch(() => {}); });
