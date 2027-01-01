// LT Quest — «Формы» and «Однокоренные» of an opened dictionary word (js/dict.js). Only words the player has met.
// - Dictionary form (lemma) of a word: from its lesson gloss — «кофе — вин. п. (kava)», «mėlynas — винительный падеж» —
//   else LANG.lemmas (js/roots/<code>.js), else the word itself. Nothing new is asked from ChatGPT.
// - Формы = met words with the same lemma. Однокоренные = met words whose lemma is in the same family of LANG.families,
//   one per lemma. The table is made by hand: letters alone lie (arba / arbata). A verb that is not in the table is looked up
//   without its prefix / reflexive ending (nusižiūrėti → žiūrėti).
// - The table is loaded when the dictionary is opened (LANG.roots, famSync), not at the start; until then / without it — no blocks.
// - The person of a verb form (LANG.verbWho) stands after its translation, as the case of a noun does: «пришёл — он, она, они (ateiti)».
//   The infinitive comes from the gloss or the table; worked out for the drawing only, e.nt / the search / the lessons stay as they are.
const FAM_SHOW = 8;                                   // more → «ещё N»
const FAM_NAME = /\((имя|ім'я|імя|name)[\s,;:)]/i;        // i18n-ignore: matches the glosses of the lesson content (data)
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
  const T = famTable(), g = String(gloss || "").toLowerCase(), cyr = /[а-яёіїєґў]/.test(g), out = [], R = LANG.famRules || {}, cut = R.strip || (s => s);
  const note = /^(name|title|polite|formal|informal|plural|singular|people|person|thing|things|object|animal|place|man|men|woman|women|male|female|food|negation|direction)$/;
  const enGram = !cyr && /\s[—–]\s.*\b(acc|gen|dat|loc|instr|nom|object form|definite form)\b/.test(g.replace(/\([^)]*\)/g, " "));   // «me — acc. (ja)»: the word in brackets is the dictionary form
  const W = new RegExp("^[a-z" + LANG.letters + "]{2,}$"), near = c => plain(c).slice(0, 3) === plain(k).slice(0, 3);
  const add = c => { if (c !== k && !out.includes(c)) out.push(c); };
  for (const [, inner] of g.matchAll(/\(([^)]*)\)/g)){
    // the first part with Latin letters: «(kava)», «(kava, …)», «(название; Bratislava)»; not a word → nothing: «(kjempe- = очень, god)»
    const all = inner.split(/\s*[,;:—–]\s*/).map(x => cut(x.trim())), named = !cyr && all[0] === "name", parts = named ? all.slice(1) : all, i = parts.findIndex(x => /[a-z]/.test(x)), c = parts[i];
    if (c && W.test(c) && (near(c) || (!i && (cyr || T.fams.has(c) || (!named && enGram && parts.length === 1 && !note.test(c)) || (!cyr && R.base && R.base.test(c)))))) add(c);   // an English gloss has plain words in brackets too: «(name)»
  }
  if (!out.length && cyr) (g.replace(/\([^)]*\)/g, " ").match(new RegExp("[a-z" + LANG.letters + "]{3,}", "g")) || []).forEach(c => { if (near(c)) add(c); });
  return T.fams.has(k) ? out.filter(c => T.fams.has(c)) : out;       // «skaityti (skaitau)»: the word itself is the dictionary form
}
function famIds(lemma){
  const T = famTable(), has = w => T.fams.get(w), R = LANG.famRules || {};
  if (has(lemma)) return has(lemma);
  if (R.neg && lemma.startsWith(R.neg) && lemma.length > R.neg.length + 2 && has(lemma.slice(R.neg.length))) return has(lemma.slice(R.neg.length));
  if (!R.verb || !R.verb.test(lemma)) return [];
  const base = R.reflexive ? lemma.replace(...R.reflexive) : lemma, m = base.match(R.prefix), cut = m && base.slice(m[0].length);
  return has(base) || (cut && (has(cut) || (R.reflexive && has(cut + "s")))) || [];
}
// words = the dictionary entries, glosses = key → Set of all glosses of the form in the lessons known to the browser
const famId = e => e.id || e.k;                       // two look-alike words = two cards with one e.k (js/vocab.js senseOf)
function famIndex(words, glosses){
  const T = famTable(), R = LANG && LANG.famRules || {}; if (!T) return null;
  const lem = new Map(), byLemma = new Map(), byFam = new Map();
  words.forEach(e => {
    const gl = [...(e.gl || glosses.get(e.k) || (e.nt ? [e.nt] : []))];   // e.gl: only the glosses of this card (js/dict.js)
    if (gl.some(g => FAM_NAME.test(g)) || (R.skip && R.skip.test(e.k))) return;                       // Rūta, Tomas: a name has no relatives
    const H = LANG.homo && LANG.homo[e.k], own = g => H && H[0].test(g) ? [H[1]] : famGlossLemmas(e.k, g);       // kelias «несколько» is keli, not kelias «дорога»
    let l = [...new Set(gl.flatMap(own))];
    if (H && l.includes(H[1]) && !gl.every(g => own(g).length)) l.push(e.k);                          // met in both meanings
    if (!l.length) l = T.forms.get(e.k) || [e.k];
    lem.set(famId(e), l);
    l.forEach(x => {
      if (!byLemma.has(x)){ byLemma.set(x, []); famIds(x).forEach(i => { if (!byFam.has(i)) byFam.set(i, []); byFam.get(i).push(x); }); }
      byLemma.get(x).push(e);
    });
  });
  return {lem, byLemma, byFam};
}
// after dictBuild: the index now, or when the table has come (an opened word gets its blocks then). A failed load is tried again next time.
let famRun = null;
function famSync(words, glosses){
  const L = LANG; dict.famSrc = [words, glosses]; dict.fam = famIndex(words, glosses);
  if (dict.fam || !L.roots || famRun === L) return;
  famRun = L;
  contentScript(`js/roots/${L.code}.js`).then(() => {
    famRun = null;
    if (L !== LANG || !L.families || dict.fam) return;
    dict.fam = famIndex(...dict.famSrc);
    if (L.verbWho && dict.words){                                    // words whose infinitive only the table knows
      const by = new Map(dict.words.map(x => [x.id, x])), put = (el, x) => { if (el && x && x.nt) el.textContent = dictNt(x); };
      document.querySelectorAll("#dictList .dw").forEach(w => put(w.querySelector(".dw-ru"), by.get(w.dataset.k)));
      if (dict.view) put($("#dictList .dv-ru"), by.get(dict.view));
    }
    const k = dict.view || dict.open, e = k && dict.words.find(x => x.id === k); if (!e) return;
    if (dict.view){ const l = $("#dvList"); if (l) l.insertAdjacentHTML("beforebegin", famHTML(e)); }
    else { const c = $("#dictList .dw.open .dw-ctx"); if (c) c.insertAdjacentHTML("beforeend", famHTML(e)); }
  });
}
// → {forms: [entry…], roots: [entry…]}
function famOf(e){
  const F = dict.fam, own = F && F.lem.get(famId(e)); if (!own) return {forms: [], roots: []};
  const T = famTable(), best = l => (a, b) => (b.k === l) - (a.k === l) || b.seen - a.seen || dictAbc(a, b);
  const forms = [...new Set(own.flatMap(l => F.byLemma.get(l).slice().sort(best(l))))].filter(x => x.k !== e.k);
  const near = [...new Set(own.flatMap(famIds).flatMap(i => F.byFam.get(i) || []))].filter(l => !own.includes(l));
  const at = l => T.order.has(l) ? T.order.get(l) : 999;
  const roots = [...new Set(near.sort((a, b) => at(a) - at(b)).map(l => F.byLemma.get(l).slice().sort(best(l))[0]))].filter(x => x.k !== e.k && !forms.includes(x));
  return {forms, roots};
}
// the persons of the word: [] = not a verb form, not sure, or its infinitives disagree
function famWho(e){
  if (!LANG.verbWho) return [];
  const gl = [...new Set([e.nt1, ...(e.nts || []), ...(e.gl || [])].filter(Boolean))];
  if (gl.some(g => FAM_NAME.test(g))) return [];
  let inf = gl.map(g => (g.toLowerCase().match(new RegExp("(?:^|[^a-z" + LANG.letters + "])([a-z" + LANG.letters + "]+" + (LANG.verbInf || "tis?") + ")(?![a-z" + LANG.letters + "])")) || [])[1]).filter(Boolean);
  if (!inf.length) inf = (dict.fam && dict.fam.lem.get(famId(e))) || [];
  const r = [...new Set(inf.map(l => LANG.verbWho(e.k, l, gl.join(" / ")).join()))];
  return r.length === 1 && r[0] ? r[0].split(",") : [];
}
// text = the translation → with the persons before the dictionary form in brackets; a translation that begins with the pronoun keeps it alone
function famAddWho(e, text){
  const who = text ? famWho(e) : [];
  if (!who.length || /^(я|ты|мы|вы|он|она|они|ти|ми|ви|він|вона|вони|ён|яна|яны|i|you|we|he|she|they)\s/i.test(text)) return text;   // i18n-ignore: glosses of the lesson content (data)
  const w = " — " + who.map(p => LANG.code === "sk" ? t("words.dict.who" + p) : t("words.dict.who" + p).replace(/\s*\([^)]*\)/, "")).join(" / ");   // «он (я, ты — с som, si)» is about Slovak only
  let i = text.search(/\s*\([^)]*[a-z][^)]*\)/i);
  if (i > 0 && LANG.whoNotes && !/[а-яёіїєґў]/i.test(text)){                                     // «caught (by hunting) — past tense (uloviť)», «rings (the doorbell) (zvoniť)»: a note of the translation, not the dictionary form
    const m = text.slice(i).match(/^\s*\([^)]*\)(?=\s+[—–]\s|\s*\()/), j = m ? text.slice(i + m[0].length).search(/\s*\(/) : 0;
    if (m) i = j < 0 ? -1 : i + m[0].length + j;
  }
  if (!i) return text;                                                                          // only a note in brackets, no translation
  const head = i > 0 ? text.slice(0, i) : text, tail = i > 0 ? text.slice(i) : "", d = LANG.whoNotes ? head.search(/\s[—–]\s/) : -1;
  if (d < 0) return head + w + tail;
  const en = s => /[а-яёіїєґў]/i.test(s) ? s : s.replace(/\b[123](?:st|nd|rd) person(?: (?:sg|pl)\.?)?( future tense)?|\b(?:sg|pl)\.|\b(?:masculine|feminine|neuter)\b/g, (m, fut) => fut ? "future tense" : "").replace(/ +/g, " ");
  const rest = LANG.whoNotes(en(head.slice(d + 3)));      // «съест — 3 л. ед. ч., соверш. вид» → «съест — он, она, оно; соверш. вид»
  return head.slice(0, d) + w + (rest ? "; " + rest : "") + tail;
}
const dictNt = e => famAddWho(e, e.nt || "");
function famHTML(e){
  const {forms, roots} = famOf(e), own = (dict.fam && dict.fam.lem.get(famId(e))) || [];
  // a form keeps its grammar («вин. п.») without the dictionary form in brackets; a relative — only its main translation
  const cut = (LANG.famRules || {}).strip || (s => s);
  const formNt = x => (x.nt1 || x.nt).replace(/\s*\(([^)]*)\)/g, (m, c) => own.includes(cut(c.trim().toLowerCase())) ? "" : m).trim();
  const formWho = x => famAddWho(x, formNt(x));
  const rootNt = x => x.nt.split(/\s+[—–]\s+|;|\s\(/)[0].trim();
  const chip = nt => (x, i) => `<button type="button" class="fam-w${i >= FAM_SHOW ? " hidden" : ""}" data-fam="${esc(famId(x))}"><b>${esc(x.disp || x.k)}</b>${nt(x) ? ` <span>${esc(nt(x))}</span>` : ""}</button>`;
  const block = (label, list, nt) => !list.length ? "" : `<div class="fam"><div class="fam-h">${label}</div><div class="fam-l">${list.map(chip(nt)).join("")}${list.length > FAM_SHOW
    ? `<button type="button" class="fam-more" data-fam-more>${t("words.dict.famMore", {n: fmtNum(list.length - FAM_SHOW)})}</button>` : ""}</div></div>`;
  return block(t("words.dict.famForms"), forms, formWho) + block(t("words.dict.famRoots"), roots, rootNt);
}
