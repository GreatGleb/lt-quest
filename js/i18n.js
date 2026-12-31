// LT Quest — interface language (Я4): every text the player sees goes through a dictionary, the language switches ON THE FLY.
// How-to for the authors of the other files: tools/I18N.md.
//
// API (all global, loaded first — before config.js):
//   UI_LANG              current interface language code (let; localStorage «ltq_ui», shared by all courses; default «ru»)
//   t(key, vars)         the text of a key; «{name}» in it is replaced from vars (values are put in AS THEY ARE: escape HTML
//                        yourself, like in the old template strings). A missing key → the Russian text, else the key itself.
//   tn(key, n, vars)     plural: the dictionary value is {one, few, many, other} (Intl.PluralRules of the language; «=0» as an
//                        extra form is allowed); «{n}» (the count) is always in vars, vars may override it (fmtNum(n)).
//   fmtNum(n, opts) / fmtDate(d, opts) / fmtTime(d, opts)   number / date / time in the language of the interface
//   setUiLang(code)      → Promise<boolean>: loads the dictionary, applies the static HTML (data-i18n…), calls every redraw
//   onUiLang(fn)         register a redraw: fn() runs after every language switch (each screen / sheet / module registers its
//                        own: it re-draws ONLY what is on screen now and keeps its state)
//   serverMsg(r)         the text of a server answer: t("server."+r.code, r.vars) when the answer has a `code` and the dictionary
//                        has that key, else r.error (the server still answers Russian `error` texts)
//   uiPromptLang()       the language of prompts/<ui>/ (js/prompts.js): UI_LANG if it has prompts, else ru
//   uiNtLang()           Я6: the same, as «the translation language of lessons» (ntLang of a new lesson, the lessons list, js/content.js)
//   I18N                 the registry: I18N.add(code, {key: text}) (dictionary files call it), I18N.langs (what languages exist),
//                        I18N.t / I18N.tn (the same functions — for a scope where a local variable hides t), I18N.missing
//                        (keys asked for and not found), I18N.checkStatic() (test: data-i18n elements match the ru dictionary)
// Static HTML (index.html): data-i18n="key" → textContent · data-i18n-html="key" → innerHTML · data-i18n-attr="title:key;aria-label:key2"
//   → attributes. The HTML itself holds the Russian text, so with «ru» nothing is rewritten at start (the page is byte-identical);
//   the attributes only matter when the language changes. The dictionary value of a key must equal that Russian text.
// Dictionaries: js/i18n/ru/<group>.js (loaded by index.html, sync: the first paint is Russian) — groups core / play / words / extras;
//   another language: js/i18n/<code>/<group>.js (loaded by setUiLang, any group may be missing → Russian shows there).
//   «qps» is a pseudo-locale made from the Russian dictionary on the fly («⟦…⟧» around every text, in a value with markup around
//   every text run): what is NOT wrapped on a screen is not in the dictionary yet.
const I18N = {
  dict: {},                                 // code → {key: string | {one, few, many, other}}
  groups: ["core", "play", "words", "extras"],
  // languages the interface can have. locale = for Intl / toLocale*String; html = <html lang>; groups = dictionary files to load;
  // fallback = where a missing key is looked up next; pseudo = made from the fallback on the fly; prompts = has prompts/<code>/
  langs: {
    ru: {name: "Русский", flag: "🇷🇺", locale: "ru", html: "ru", groups: ["core", "play", "words", "extras"], prompts: true},
    // uk / be: the lessons' translations and the prompts are in these languages too (Gleb 2026-12-31); a course without a file
    // content/<course>/<code>/builtin.js shows its Russian lessons (js/content.js)
    uk: {name: "Українська", flag: "🇺🇦", locale: "uk", html: "uk", groups: ["core", "play", "words", "extras"], fallback: "ru", prompts: true},
    be: {name: "Беларуская", flag: "🇧🇾", locale: "ru", names: "be", html: "be", groups: ["core", "play", "words", "extras"], fallback: "ru", prompts: true},
    en: {name: "English", flag: "🇬🇧", locale: "en", html: "en", groups: ["core", "play", "words", "extras"], fallback: "ru", prompts: true},
    qps: {name: "Pseudo", flag: "🧪", locale: "ru", html: "ru", pseudo: true, fallback: "ru", test: true},
  },
  missing: new Set(),
  loaded: {ru: true},
  redraws: [],
  add(code, obj){ this.dict[code] = Object.assign(this.dict[code] || {}, obj); },
};

// ---------- the language of this device ----------
let UI_LANG = "ru";
let uiLangSaved = null;
try {
  let s = localStorage.getItem("ltq_ui");
  try { s = JSON.parse(s); } catch(e){}
  if (typeof s === "string" && I18N.langs[s]) uiLangSaved = s;
} catch(e){}
// Я8 (decision of 2026-12-18): NO automatic language — the default is always Russian until the player chooses (ltq_ui: the button on the
// start screen / sign-in sheet or «👤 Я → 🌐 Языки»). The browser-language pick (navigator.languages) stays in code but is OFF:
// it works only with window.LTQ_UI_AUTO === true (a test flag).
const i18nPickable = () => Object.keys(I18N.langs).filter(c => !I18N.langs[c].pseudo && !I18N.langs[c].test || i18nDebug());
const i18nDebug = () => { try { return !!window.LTQ_DEBUG_LANGS || localStorage.getItem("ltq_debug_langs") === "1"; } catch(e){ return false; } };
function i18nBrowserLang(){
  if (window.LTQ_UI_AUTO !== true) return null;
  if (typeof navigator === "undefined") return null;
  const pick = i18nPickable();
  for (const l of (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""])){
    const c = String(l).toLowerCase().split("-")[0];
    if (pick.includes(c)) return c;
  }
  return null;
}
if (!uiLangSaved){ const b = i18nBrowserLang(); if (b && b !== "ru") uiLangSaved = b; }
// a pseudo-locale needs no files: it is there at once. A real one loads (below, after the page is built) — until then Russian shows.
if (uiLangSaved && I18N.langs[uiLangSaved].pseudo) UI_LANG = uiLangSaved;

// ---------- texts ----------
const i18nLocale = () => (I18N.langs[UI_LANG] || {}).locale || UI_LANG;
// a text → «⟦text⟧»; a value with markup: every text run between tags is wrapped (and title / aria-label / placeholder / alt values)
function pseudoStr(v){
  if (!/[<&]/.test(v)) return "⟦" + v + "⟧";
  return v.replace(/(^|>)([^<>]+)(?=<|$)/g, (m, a, txt) => a + (txt.trim() ? "⟦" + txt + "⟧" : txt))
          .replace(/\b(title|aria-label|placeholder|alt)="([^"]*)"/g, '$1="⟦$2⟧"');
}
const pseudoWrap = v => typeof v === "string" ? pseudoStr(v) : Object.fromEntries(Object.entries(v).map(([k, s]) => [k, pseudoStr(s)]));
function i18nGet(key){
  for (let code = UI_LANG, n = 0; code && n < 4; n++){
    const L = I18N.langs[code] || {}, d = I18N.dict[L.pseudo ? L.fallback || "ru" : code];
    const v = d && d[key];
    if (v !== undefined) return L.pseudo ? pseudoWrap(v) : v;
    code = L.fallback;
  }
  return undefined;
}
const i18nFill = (s, vars) => vars ? s.replace(/\{([A-Za-z_$][\w$]*)\}/g, (m, k) => k in vars ? String(vars[k]) : m) : s;
function i18nMissing(key){
  if (I18N.missing.has(key)) return;
  I18N.missing.add(key);
  try { console.warn("i18n: no text for «" + key + "»"); } catch(e){}
}
// Я9: the name of the LEARNED language in a text follows the course: {tgNom} {tgNomCap} {tgPrep} {tgAdv} {tgPl} {tgGenPl} come from
// LANG.uiNames.<interface language> (js/langs/<code>.js; a pseudo-locale / a language without names → its fallback, then ru),
// {tgForm1} {tgForm2} from LANG.wordForms, {tgHello} from LANG.hello. Only a text that has «{tg» gets them; a var of the caller wins.
function i18nLangVars(){
  let L = null;
  try { L = typeof LANG !== "undefined" && LANG; } catch(e){}            // before js/core.js (or in its TDZ): the lt config
  if (!L) L = (window.LANGS || {}).lt;
  if (!L || !L.uiNames) return {};
  let n = null;
  for (let code = UI_LANG, i = 0; code && i < 4 && !n; i++){
    const G = I18N.langs[code] || {};
    if (!G.pseudo) n = L.uiNames[code];
    code = G.fallback || (code !== "ru" ? "ru" : null);
  }
  const out = {}; n = n || L.uiNames.ru || {};
  Object.keys(n).forEach(k => { out["tg" + k[0].toUpperCase() + k.slice(1)] = n[k]; });
  (L.wordForms || []).forEach((w, i) => { out["tgForm" + (i + 1)] = w; });
  if (L.hello) out.tgHello = L.hello;                                    // {tgHello}: the course's greeting («Sveiki!», «Ahoj!»)
  return out;
}
const i18nVars = (v, vars) => v.includes("{tg") ? Object.assign(i18nLangVars(), vars) : vars;
function t(key, vars){
  let v = i18nGet(key);
  if (v === undefined){ i18nMissing(key); return key; }
  if (typeof v === "object") v = v.other != null ? v.other : v.many != null ? v.many : "";
  return i18nFill(v, i18nVars(v, vars));
}
const PLURALS = {};
function pluralCat(n){
  const loc = i18nLocale();
  try { return (PLURALS[loc] = PLURALS[loc] || new Intl.PluralRules(loc)).select(Number(n)); } catch(e){ return "other"; }
}
function tn(key, n, vars){
  let v = i18nGet(key);
  if (v === undefined){ i18nMissing(key); return key; }
  if (typeof v === "object") v = v["=" + n] != null ? v["=" + n] : v[pluralCat(n)] != null ? v[pluralCat(n)] : v.other != null ? v.other : v.many != null ? v.many : "";
  return i18nFill(v, i18nVars(v, {n, ...vars}));
}
I18N.t = t; I18N.tn = tn;
const fmtNum = (n, o) => Number(n || 0).toLocaleString(i18nLocale(), o);
// Chromium has no Belarusian dates / plurals (Intl falls back to the browser's language) → be counts and writes numbers like ru
// (the same rules), and the names of months and weekdays come from here
const I18N_NAMES = {be: {
  monthLong: ["студзеня", "лютага", "сакавіка", "красавіка", "мая", "чэрвеня", "ліпеня", "жніўня", "верасня", "кастрычніка", "лістапада", "снежня"],
  monthShort: ["студз.", "лют.", "сак.", "крас.", "мая", "чэрв.", "ліп.", "жн.", "вер.", "кастр.", "ліст.", "снеж."],
  weekdayLong: ["нядзеля", "панядзелак", "аўторак", "серада", "чацвер", "пятніца", "субота"],
  weekdayShort: ["нд", "пн", "аў", "ср", "чц", "пт", "сб"],
}};
function fmtDate(d, o){
  const x = new Date(d), N = I18N_NAMES[(I18N.langs[UI_LANG] || {}).names];
  if (!N || !o || !(o.month === "long" || o.month === "short" || o.weekday)) return x.toLocaleDateString(i18nLocale(), o);
  return new Intl.DateTimeFormat(i18nLocale(), o).formatToParts(x).map(p =>
    p.type === "month" && (o.month === "long" || o.month === "short") ? N[o.month === "long" ? "monthLong" : "monthShort"][x.getMonth()]
    : p.type === "weekday" ? N[o.weekday === "long" ? "weekdayLong" : "weekdayShort"][x.getDay()] : p.value).join("");
}
const fmtTime = (d, o) => new Date(d).toLocaleTimeString(i18nLocale(), o);
function serverMsg(r){
  if (r && r.code && i18nGet("server." + r.code) !== undefined) return t("server." + r.code, r.vars);
  return r && r.error != null ? String(r.error) : "";
}
// a course is never explained in itself: English learned with the English interface = Russian translations and prompts
const uiPromptLang = () => (I18N.langs[UI_LANG] || {}).prompts && !(typeof CURRENT_COURSE === "string" && CURRENT_COURSE === UI_LANG) ? UI_LANG : "ru";
// Я6: the language the lessons' translations are in = the language ChatGPT writes them in = the one of prompts/<ui>/ (a language with a
// dictionary but no prompts yet works on Russian lessons; a pseudo-locale too). The lessons list, the site's own lessons and a new lesson (ntLang) use it.
const uiNtLang = uiPromptLang;
// Is this translation / gloss (data, a Cyrillic text) Ukrainian or Belarusian? Its own letters say so, else the language of the lessons now.
// The code that reads the glosses (js/dict.js, js/exercises.js, js/langs/*.js verbWho) then looks for the Ukrainian and Belarusian grammar
// marks too — a Russian / English text in a Russian / English interface is read exactly as before. i18n-ignore: data
const ntUkBe = s => /[іїєґў]/i.test(s) || uiNtLang() === "uk" || uiNtLang() === "be";
// the language of a Cyrillic translation, by its letters; no letter that tells → the language of the lessons now. i18n-ignore: data
const ntOfText = s => { const nt = uiNtLang();
  if (/[їєґ]/i.test(s)) return "uk";
  if (/ў/i.test(s) || (/і/i.test(s) && /[ыэё]/i.test(s))) return "be";
  if (/і/i.test(s)) return nt === "be" ? "be" : "uk";
  return /[ъщ]/i.test(s) && nt !== "uk" || nt === "uk" && /[ыэёъ]/i.test(s) || nt === "be" && /и/i.test(s) || nt === "en" ? "ru" : nt; };
// the language of a whole text (the translations of a lesson joined): one phrase often has no letter that tells, a lesson always has.
// → "ru" | "uk" | "be"; "en" = no Cyrillic; a short text → as one phrase. i18n-ignore: data
function ntOfJoined(T){
  const n = re => (T.match(re) || []).length;
  if (!/[а-яёіїєґў]/i.test(T)) return "en";
  if (T.length < 60) return ntOfText(T);
  if (n(/[іїєґў]/gi) < T.length / 100) return "ru";
  return n(/[їєґи]/gi) >= n(/[ўыэё]/gi) ? "uk" : "be";
}
const ntSentsMem = new WeakMap();                              // sentences of a lesson → their language
function ntOfSents(S){
  if (!Array.isArray(S) || !S.length) return "";
  if (!ntSentsMem.has(S)) ntSentsMem.set(S, ntOfJoined(S.map(s => s && s.nt || "").join(" ")));
  return ntSentsMem.get(S);
}

// ---------- static HTML ----------
// onlyLang (Я9): only the elements whose text names the learned language («{tg…}», see i18nLangVars) — a course switch
// (js/langpick.js) and the start in a course other than lt; the rest of the page is untouched
function applyStatic(root = document, onlyLang = false){
  const want = k => { if (!onlyLang) return true; const v = i18nGet(k); return typeof v === "string" && v.includes("{tg"); };
  root.querySelectorAll("[data-i18n]").forEach(el => { if (want(el.dataset.i18n)) el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-html]").forEach(el => { if (want(el.dataset.i18nHtml)) el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll("[data-i18n-attr]").forEach(el => el.dataset.i18nAttr.split(";").forEach(p => {
    const i = p.indexOf(":"), k = p.slice(i + 1).trim(); if (i > 0 && want(k)) el.setAttribute(p.slice(0, i).trim(), t(k)); }));
  if (!onlyLang) document.documentElement.lang = (I18N.langs[UI_LANG] || {}).html || UI_LANG;
}
// test helper: the Russian dictionary must say exactly what the HTML says (so «ru» needs no rewrite at start). → [problems]
I18N.checkStatic = function(){
  const bad = [], ws = s => s.replace(/\s+/g, " ").trim();
  const was = UI_LANG; UI_LANG = "ru";
  try {
    document.querySelectorAll("[data-i18n]").forEach(el => { if (ws(el.textContent) !== ws(t(el.dataset.i18n))) bad.push(el.dataset.i18n + ": " + ws(el.textContent)); });
    document.querySelectorAll("[data-i18n-html]").forEach(el => { if (ws(el.innerHTML) !== ws(t(el.dataset.i18nHtml))) bad.push(el.dataset.i18nHtml + ": " + ws(el.innerHTML)); });
    document.querySelectorAll("[data-i18n-attr]").forEach(el => el.dataset.i18nAttr.split(";").forEach(p => {
      const i = p.indexOf(":"), a = p.slice(0, i).trim(), k = p.slice(i + 1).trim(); if (el.getAttribute(a) !== t(k)) bad.push(k + " [" + a + "]: " + el.getAttribute(a)); }));
  } finally { UI_LANG = was; }
  return bad;
};

// ---------- switching ----------
const onUiLang = fn => { I18N.redraws.push(fn); return fn; };
function i18nRedraw(){
  applyStatic();
  I18N.redraws.slice().forEach(fn => { try { fn(UI_LANG); } catch(e){ try { console.error("i18n redraw:", e); } catch(e2){} } });
  document.dispatchEvent(new CustomEvent("uilang", {detail: {lang: UI_LANG}}));
}
// dictionary files of another language: one <script> per group (a missing file is fine: Russian shows there)
function i18nLoad(code){
  const L = I18N.langs[code];
  if (!L || L.pseudo || I18N.loaded[code]) return Promise.resolve();
  if (I18N.loading && I18N.loading[code]) return I18N.loading[code];
  const v = typeof APP_VERSION === "string" ? "?v=" + APP_VERSION : "";
  I18N.loading = I18N.loading || {};
  return I18N.loading[code] = Promise.all((L.groups || I18N.groups).map(g => new Promise(res => {
    const s = document.createElement("script");
    s.src = `js/i18n/${code}/${g}.js${v}`; s.onload = () => res(true); s.onerror = () => { s.remove(); res(false); };
    document.head.appendChild(s);
  }))).then(r => { I18N.loaded[code] = true; delete I18N.loading[code]; return r; });
}
let uiSwitchId = 0;
async function setUiLang(code){
  if (!I18N.langs[code]) return false;
  const my = ++uiSwitchId;
  await i18nLoad(code);
  if (my !== uiSwitchId) return false;               // a newer switch started meanwhile
  UI_LANG = code;
  try { localStorage.setItem("ltq_ui", JSON.stringify(code)); } catch(e){}
  i18nRedraw();
  return true;
}
// a saved language other than Russian: apply it once the page is built (all scripts have registered their redraws)
document.addEventListener("DOMContentLoaded", () => {
  if (!uiLangSaved || uiLangSaved === "ru") return;
  if (UI_LANG === uiLangSaved) i18nRedraw(); else setUiLang(uiLangSaved);
});
