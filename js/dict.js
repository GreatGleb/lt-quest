// LT Quest — «📖 Словарь» tab: every word met, its stage, translation and the phrase it was met in.
// Nothing is stored and nothing is asked from the server: the index is built from SRS.deck ∪ progress.sentences every
// time the tab is opened (cloud player and guest alike).
// - A word = wordKeys() of a phrase (js/vocab.js): exact form, diacritics kept (kavą ≠ kavos) — so «Все» = «Уникальных».
// - Stage of a word, over all phrases that contain it:
//     🎓 learned  — some phrase SRS.isMastered (same rule as «Выучено» on the home card);
//     🌱 learning — all the others (Все − Выучены);
//     ⚠️ problem  — this WORD was answered wrong and not right since (progress.wstat, js/vocab.js wsProblem: only the
//                   word an exercise really asked — not every word of a phrase with a mistake);
//     🔁 due      — some phrase due today (SRS.due).
//   ⚠️ and 🔁 are tags on top of 🎓 / 🌱; the row badge: ⚠️ > 🔁 > 🎓 > 🌱.
// - Word translation: s.words of lessons already in the browser (no extra requests); none → «—».
// - 📖 «Встретилось N раз»: meetings of this exact form (progress.wstat — reading, exercises, reviews).
// - Order: «Свежие» (default — the newest phrase with the word: last answer or added) or «А–Я»; kept in ltq_dictsort.
// - Context: up to 3 phrases with the word, the latest answered first, with their translation and 🔊.
// - The list is drawn 100 rows at a time; more come when its end scrolls into view (or «Показать ещё»).
const DICT_PAGE = 100;
const DICT_STAGES = [["all", "Все"], ["learned", "🎓 Выучены"], ["learning", "🌱 В процессе"], ["problem", "⚠️ Проблемные"], ["due", "🔁 На сегодня"]];
const DICT_BADGE = {problem: "⚠️", due: "🔁", learned: "🎓", learning: "🌱"};
const DICT_BADGE_TITLE = {problem: "проблемное: были ошибки", due: "пора повторить сегодня", learned: "выучено", learning: "в процессе"};
let dict = {stage: "all", q: "", sort: store.get("ltq_dictsort", "new"), shown: DICT_PAGE, open: "", words: [], list: [], obs: null};

// ---------- index ----------
function dictBuild(){
  const phrases = new Map();                                     // lt → {lt, ru, card}
  Object.values(SRS.deck).forEach(c => phrases.set(c.lt, {lt: c.lt, ru: c.ru || "", card: c}));
  Object.entries(progress.sentences || {}).forEach(([lt, r]) => {
    const p = phrases.get(lt);
    if (p){ if (!p.ru) p.ru = (r && r.ru) || ""; }
    else phrases.set(lt, {lt, ru: (r && r.ru) || "", card: null});
  });
  // lesson sentences already in the browser: their word glosses and phrase translations
  const pools = [...lessons, ...Object.values(lessonCache), ...Object.values(AT.packs),
                 ...(typeof reviewLessons === "object" ? Object.values(reviewLessons) : []), STARTER];
  const sentOf = new Map(), anyGloss = new Map();
  pools.forEach(P => (P && P.sentences || []).forEach(s => {
    if (!s || !s.lt) return;
    if (!sentOf.has(s.lt)) sentOf.set(s.lt, s);
    Object.entries(s.words || {}).forEach(([w, tr]) => { const k = norm(w); if (k && tr && !anyGloss.has(k)) anyGloss.set(k, String(tr)); });
  }));
  const dueSet = new Set(SRS.due(SRS.deck).map(c => c.lt));
  const words = new Map();
  phrases.forEach(p => {
    const c = p.card, s = sentOf.get(p.lt);
    if (!p.ru && s && s.ru) p.ru = s.ru;
    p.when = c ? [c.last_review, c.added].filter(Boolean).sort().pop() || "" : "";
    const mastered = !!c && SRS.isMastered(c), due = !!c && dueSet.has(c.lt);
    wordKeys(p.lt).forEach(k => {
      let e = words.get(k);
      if (!e) words.set(k, e = {k, phrases: [], learned: false, due: false, ru: ""});
      if (!e.phrases.includes(p)) e.phrases.push(p);
      e.learned = e.learned || mastered; e.due = e.due || due;
      if (!e.ru && s) { const g = glossFor(s, tokens(p.lt).find(w => norm(w) === k) || k); if (g) e.ru = String(g); }
    });
  });
  const out = [...words.values()];
  out.forEach(e => {
    if (!e.ru) e.ru = anyGloss.get(e.k) || "";
    e.phrases.sort((a, b) => String(b.when).localeCompare(String(a.when)));
    e.when = e.phrases[0].when; e.n = wsGet(e.k)[0]; e.problem = wsProblem(e.k);
    e.stage = e.problem ? "problem" : e.due ? "due" : e.learned ? "learned" : "learning";
    e.plain = plain(e.k); e.ruLow = e.ru.toLowerCase();
  });
  return out;
}
const dictAbc = (a, b) => a.k.localeCompare(b.k, "lt");
const dictSort = list => list.sort(dict.sort === "abc" ? dictAbc : (a, b) => String(b.when).localeCompare(String(a.when)) || dictAbc(a, b));
const dictIn = (e, stage) => stage === "all" || (stage === "learned" ? e.learned : stage === "learning" ? !e.learned : e[stage]);
function dictCounts(words){
  const n = {all: 0, learned: 0, learning: 0, problem: 0, due: 0};
  words.forEach(e => DICT_STAGES.forEach(([s]) => { if (dictIn(e, s)) n[s]++; }));
  return n;
}
// the search: Lithuanian word (diacritics optional: «kava» finds kavą) or its Russian translation
function dictMatch(e, q){
  if (!q) return true;
  const ql = q.toLowerCase(), qp = plain(q);
  return e.k.includes(ql) || (qp && e.plain.includes(qp)) || e.ruLow.includes(ql);
}

// ---------- drawing ----------
function renderDict(){
  dict.words = dictBuild();
  const n = dictCounts(dict.words);
  $("#dictChips").innerHTML = DICT_STAGES.map(([s, t]) => `<button data-st="${s}" class="${dict.stage === s ? "on" : ""}">${t} (${fmtNum(n[s])})</button>`).join("");
  $("#dictChips").querySelectorAll("button").forEach(b => b.onclick = () => { dict.stage = b.dataset.st; dictFilter(); });
  $("#dictSearch").value = dict.q;
  dictSort(dict.words);
  dictSortUI();
  dictFilter();
}
function dictFilter(){
  $("#dictChips").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.st === dict.stage));
  dict.list = dict.words.filter(e => dictIn(e, dict.stage) && dictMatch(e, dict.q.trim()));
  dict.shown = DICT_PAGE; dict.open = "";
  const box = $("#dictList");
  box.innerHTML = dict.list.length ? "" : `<div class="muted dict-empty">${!dict.words.length
    ? "Пока пусто — слова появятся здесь после первого урока."
    : dict.q.trim() ? "Ничего не нашлось." : "В этой группе пока нет слов."}</div>`;
  dictMore(0);
}
function dictSortUI(){ $("#dictSort").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.sort === dict.sort)); }
$("#dictSort").querySelectorAll("button").forEach(b => b.onclick = () => {
  if (dict.sort === b.dataset.sort) return;
  dict.sort = b.dataset.sort; store.set("ltq_dictsort", dict.sort);
  dictSort(dict.words); dictSortUI(); dictFilter();
});
const dictTimes = n => `${fmtNum(n)} ${plural(n, "раз", "раза", "раз")}`;
const dictRow = e => `<div class="dw" data-k="${esc(e.k)}">
    <div class="dw-row" role="button" tabindex="0"><b class="dw-lt">${esc(e.k)}</b>
      <button class="dw-say" data-say="${esc(e.k)}" title="Озвучить слово" aria-label="Озвучить">🔊</button>
      <span class="dw-ru${e.ru ? "" : " none"}">${esc(e.ru || "—")}</span>
      <span class="dw-n" title="Встретилось ${dictTimes(e.n)}">📖${fmtNum(e.n)}</span>
      <span class="dw-badge b-${e.stage}" title="${DICT_BADGE_TITLE[e.stage]}">${DICT_BADGE[e.stage]}</span></div></div>`;
// draws the rows from `from` to dict.shown, then the «Показать ещё» sentinel if there is more
function dictMore(from){
  const box = $("#dictList");
  const old = $("#dictMoreBtn"); if (old) old.remove();
  box.insertAdjacentHTML("beforeend", dict.list.slice(from, dict.shown).map(dictRow).join(""));
  if (dict.obs) dict.obs.disconnect();
  if (dict.shown < dict.list.length){
    box.insertAdjacentHTML("beforeend", `<button class="btn ghost small dict-more" id="dictMoreBtn">Показать ещё (${fmtNum(dict.list.length - dict.shown)})</button>`);
    const more = $("#dictMoreBtn");
    const next = () => { const f = dict.shown; dict.shown += DICT_PAGE; dictMore(f); };
    more.onclick = next;
    if ("IntersectionObserver" in window){
      dict.obs = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) next(); }, {rootMargin: "300px"});
      dict.obs.observe(more);
    }
  }
}
// the phrase with the word marked
function dictPhrase(p, k){
  const lt = p.lt.split(/(\s+)/).map(w => {
    if (!/\S/.test(w) || norm(w) !== k) return esc(w);
    const [, a, mid, z] = w.match(/^([„"«(]*)(.*?)([.,!?;:…"»“)]*)$/);   // punctuation stays outside the mark
    return `${esc(a)}<mark>${esc(mid)}</mark>${esc(z)}`;
  }).join("");
  return `<div class="dw-ph"><div class="dw-ph-lt">${lt} <button class="dw-say" data-say="${esc(p.lt)}" title="Озвучить фразу" aria-label="Озвучить фразу">🔊</button></div>
    <div class="dw-ph-ru muted">${esc(p.ru || "—")}</div></div>`;
}
function dictToggle(row){
  const w = row.closest(".dw"), k = w.dataset.k, was = w.classList.contains("open");
  const prev = $("#dictList .dw.open");
  if (prev){ prev.classList.remove("open"); const c = prev.querySelector(".dw-ctx"); if (c) c.remove(); }
  dict.open = "";
  if (was) return;
  const e = dict.list.find(x => x.k === k); if (!e) return;
  const ph = e.phrases.slice(0, 3), more = e.phrases.length - ph.length;
  w.insertAdjacentHTML("beforeend", `<div class="dw-ctx"><div class="dw-meet muted">📖 Встретилось ${dictTimes(e.n)}</div>${ph.map(p => dictPhrase(p, k)).join("")}${more > 0
    ? `<div class="muted dw-ph-more">и ещё в ${more} ${plural(more, "фразе", "фразах", "фразах")}</div>` : ""}</div>`);
  w.classList.add("open"); dict.open = k;
}
$("#dictList").onclick = e => {
  const s = e.target.closest("[data-say]");
  if (s){ e.stopPropagation(); say(s.dataset.say); return; }
  const r = e.target.closest(".dw-row"); if (r) dictToggle(r);
};
$("#dictList").onkeydown = e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("dw-row")){ e.preventDefault(); dictToggle(e.target); }
};
$("#dictSearch").oninput = e => { dict.q = e.target.value; dictFilter(); };
$("#dictScaleBtn").onclick = () => openVocab();          // the A1–C2 sheet (js/vocab.js)
// home card (#vocabBox) → this tab. The page does not scroll: the header with the logo stays on top.
function openDict(){ setTab("dict"); }
