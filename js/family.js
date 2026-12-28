// LT Quest — «Формы» and «Однокоренные» of an opened dictionary word (js/dict.js). Only words the player has met.
// - Dictionary form (lemma) of a word: from its lesson gloss — «кофе — вин. п. (kava)», «mėlynas — винительный падеж» —
//   else LANG.lemmas (js/roots/<code>.js), else the word itself. Nothing new is asked from ChatGPT.
// - Формы = met words with the same lemma. Однокоренные = met words whose lemma is in the same family of LANG.families,
//   one per lemma. The table is made by hand: letters alone lie (arba / arbata). A verb that is not in the table is looked up
//   without its prefix / reflexive ending (nusižiūrėti → žiūrėti).
// - A course without LANG.families has neither block.
const FAM_SHOW = 8;                                   // more → «ещё N»
const FAM_PREFIX = /^(nebe|ne|be|pa|par|per|pra|pri|nu|su|iš|at|ati|ap|api|į|už)(si)?(?=.{5})/;   // Lithuanian, as the only table so far
const FAM_NAME = /\((имя|name)[\s,;:)]/i;             // i18n-ignore: matches the glosses of the lesson content (data)
let famTab = null;                                    // {lang, fams: word → [family numbers], order: word → place, forms: form → [lemmas]}
function famTable(){
  if (!LANG || !LANG.families) return null;
  if (famTab && famTab.lang === LANG) return famTab;
  const fams = new Map(), order = new Map(), forms = new Map();
  const put = (m, k, v) => { const a = m.get(k); if (!a) m.set(k, [v]); else if (!a.includes(v)) a.push(v); };
  LANG.families.trim().split("\n").forEach((line, i) => line.trim().split(/\s+/).forEach((w, j) => { put(fams, w, i); if (!order.has(w)) order.set(w, j); }));
  (LANG.lemmas || "").trim().split("\n").forEach(line => { const [l, fs] = line.split(":"); (fs || "").trim().split(/\s+/).forEach(f => { if (f) put(forms, f, l.trim()); }); });
  return famTab = {lang: LANG, fams, order, forms};
}
// the lemma(s) a gloss names for the word k; [] = it names none
function famGlossLemmas(k, gloss){
  const T = famTable(), g = String(gloss || "").toLowerCase(), cyr = /[а-яё]/.test(g), out = [];
  const W = new RegExp("^[a-z" + LANG.letters + "]{2,}$"), near = c => plain(c).slice(0, 3) === plain(k).slice(0, 3);
  const add = c => { if (c !== k && !out.includes(c)) out.push(c); };
  for (const [, inner] of g.matchAll(/\(([^)]*)\)/g)){
    const c = inner.split(/\s*[,;:—–]\s*/)[0].trim();
    if (W.test(c) && (cyr || T.fams.has(c) || near(c))) add(c);      // an English gloss has plain words in brackets too: «(name)»
  }
  if (!out.length && cyr) (g.match(new RegExp("[a-z" + LANG.letters + "]{3,}", "g")) || []).forEach(c => { if (near(c)) add(c); });
  return T.fams.has(k) ? out.filter(c => T.fams.has(c)) : out;       // «skaityti (skaitau)»: the word itself is the dictionary form
}
function famIds(lemma){
  const T = famTable(), has = w => T.fams.get(w);
  if (has(lemma)) return has(lemma);
  if (/^ne.{3}/.test(lemma) && has(lemma.slice(2))) return has(lemma.slice(2));
  if (!/tis?$/.test(lemma)) return [];
  const base = lemma.replace(/tis$/, "ti"), m = base.match(FAM_PREFIX), cut = m && base.slice(m[0].length);
  return has(base) || (cut && (has(cut) || has(cut + "s"))) || [];
}
// words = the dictionary entries, glosses = key → Set of all glosses of the form in the lessons known to the browser
function famIndex(words, glosses){
  const T = famTable(); if (!T) return null;
  const lem = new Map(), byLemma = new Map(), byFam = new Map();
  words.forEach(e => {
    const gl = [...(glosses.get(e.k) || (e.nt ? [e.nt] : []))];
    if (gl.some(g => FAM_NAME.test(g))) return;                       // Rūta, Tomas: a name has no relatives
    let l = [...new Set(gl.flatMap(g => famGlossLemmas(e.k, g)))];
    if (!l.length) l = T.forms.get(e.k) || [e.k];
    lem.set(e.k, l);
    l.forEach(x => {
      if (!byLemma.has(x)){ byLemma.set(x, []); famIds(x).forEach(i => { if (!byFam.has(i)) byFam.set(i, []); byFam.get(i).push(x); }); }
      byLemma.get(x).push(e);
    });
  });
  return {lem, byLemma, byFam};
}
// → {forms: [entry…], roots: [entry…]}
function famOf(e){
  const F = dict.fam, own = F && F.lem.get(e.k); if (!own) return {forms: [], roots: []};
  const T = famTable(), best = l => (a, b) => (b.k === l) - (a.k === l) || b.seen - a.seen || dictAbc(a, b);
  const forms = [...new Set(own.flatMap(l => F.byLemma.get(l).slice().sort(best(l))))].filter(x => x !== e);
  const near = [...new Set(own.flatMap(famIds).flatMap(i => F.byFam.get(i) || []))].filter(l => !own.includes(l));
  const at = l => T.order.has(l) ? T.order.get(l) : 999;
  const roots = [...new Set(near.sort((a, b) => at(a) - at(b)).map(l => F.byLemma.get(l).slice().sort(best(l))[0]))].filter(x => x !== e && !forms.includes(x));
  return {forms, roots};
}
function famHTML(e){
  const {forms, roots} = famOf(e), own = (dict.fam && dict.fam.lem.get(e.k)) || [];
  // a form keeps its grammar («вин. п.») without the dictionary form in brackets; a relative — only its main translation
  const formNt = x => x.nt.replace(/\s*\(([^)]*)\)/g, (m, c) => own.includes(c.trim().toLowerCase()) ? "" : m).trim();
  const rootNt = x => x.nt.split(/\s+[—–]\s+|;|\s\(/)[0].trim();
  const chip = nt => (x, i) => `<button type="button" class="fam-w${i >= FAM_SHOW ? " hidden" : ""}" data-fam="${esc(x.k)}"><b>${esc(x.disp || x.k)}</b>${nt(x) ? ` <span>${esc(nt(x))}</span>` : ""}</button>`;
  const block = (label, list, nt) => !list.length ? "" : `<div class="fam"><div class="fam-h">${label}</div><div class="fam-l">${list.map(chip(nt)).join("")}${list.length > FAM_SHOW
    ? `<button type="button" class="fam-more" data-fam-more>${t("words.dict.famMore", {n: fmtNum(list.length - FAM_SHOW)})}</button>` : ""}</div></div>`;
  return block(t("words.dict.famForms"), forms, formNt) + block(t("words.dict.famRoots"), roots, rootNt);
}
