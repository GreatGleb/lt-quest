// LT Quest — «📌 Для историй»: words the player marks (the dictionary, the word card of the reading) to get new stories with them.
// progress.pins = {word: {on: 1|0, t: ms of the last mark / unmark, g: goal, s: {story: 1}}} (merged by js/merge.js):
//   s — the imported stories that really had the word (story = the id of its first lesson; a chapter = ONE story);
//   g — the number of stories at which it is done: stories so far + PIN_GOAL at the moment of marking. So a word marked again
//       (or taken back from «✅ Готово») gets PIN_GOAL more stories, the old ones are not forgotten.
//   on and stories < g → in the list; on and stories ≥ g → «✅ Готово»; on = 0 → taken off (kept, else another device brings it back).
// Marks change neither SRS nor «⚠️ problem»: it is only a list for the prompt.
// The prompt (js/prompt.js): the words met in the fewest stories go first. A lesson takes ~14 words, a chapter ~50 (≈ 20% of its
// words); a longer list is sent up to twice that and ChatGPT picks what fits one plot, the rest waits for the next story.
// The import (js/home.js) counts a word only when the text has it: the same form, a form with the same base form in the
// notes («kavos» — «кофе (kava)»), or a form ChatGPT named in "used" — if it is in the text and looks like the word.
const PIN_GOAL = 3, PIN_AIM = {lesson: 14, chapter: 50}, PIN_SEND = 2;
const pinSkip = new Set();                             // «не в эту историю»: page memory, cleared by the next counted import
const pinsAll = () => progress.pins || {};
const pinCount = p => Object.keys(p.s || {}).length;
const pinLeft = p => p.g - pinCount(p);
const pinDone = p => PIN_GOAL - Math.max(0, pinLeft(p));   // «1/3»
const isPinned = k => { const p = pinsAll()[k]; return !!(p && p.on && pinLeft(p) > 0); };
/** the words of the list: the fewest stories first, then the ones marked earlier */
function pinList(){
  return Object.entries(pinsAll()).filter(([k]) => isPinned(k))
    .sort(([a, x], [b, y]) => pinDone(x) - pinDone(y) || x.t - y.t || a.localeCompare(b, LANG.sortLocale)).map(([k, p]) => ({k, n: pinDone(p)}));
}
const pinDoneList = () => Object.entries(pinsAll()).filter(([, p]) => p.on && pinLeft(p) <= 0).sort((a, b) => b[1].t - a[1].t).map(([k]) => k);
function pinSet(keys, on){
  const P = progress.pins = progress.pins || {}, now = Date.now();
  let n = 0;
  keys.forEach(k => {
    if (!k || isPinned(k) === !!on) return;
    const s = {...((P[k] || {}).s || {})};
    P[k] = on ? {on: 1, t: now, g: Object.keys(s).length + PIN_GOAL, s} : {...P[k], on: 0, t: now};
    pinSkip.delete(k); n++;
  });
  if (n) saveProgress();
  return n;
}
// «Вернуть» after ✕: as it was, the count included
function pinRestore(k){ const p = pinsAll()[k]; if (p){ progress.pins[k] = {...p, on: 1, t: Date.now()}; saveProgress(); } }

// ---------- the prompt ----------
/** what goes into the prompt: words — sent, need — how many of them the story must have */
function pinAsk(size){
  const all = pinList().map(x => x.k).filter(k => !pinSkip.has(k)), aim = PIN_AIM[size] || PIN_AIM.lesson;
  return {words: all.slice(0, aim * PIN_SEND), need: Math.min(aim, all.length), total: all.length};
}
function pinPrompt(ask, size){
  if (!ask || !ask.words.length) return [];
  const all = ask.words.length <= ask.need;
  return [promptFrag(all ? "pins_all" : "pins_some", {N: ask.need, TOTAL: ask.words.length, WORDS: ask.words.join(", ")})
    + (size === "chapter" && ask.need > 30 ? " " + promptFrag("pins_long") : ""), promptFrag("pins_used")];
}
const pinAskKey = () => ckey("ltq_pin_ask");           // the last copied prompt with these words: «вошло 46 из 50»
const pinAsked = ask => store.set(pinAskKey(), ask && ask.words.length ? {need: ask.need, words: ask.words} : null);

// ---------- the import ----------
// base forms named in brackets of a note: «кофе — вин. п. (kava)» → kava. An English note has other Latin words there
// («plural only») → only a word that begins like the word itself.
function pinBases(w, note){
  const out = [], own = /\p{Script=Cyrillic}/u.test(String(note || ""));
  for (const m of String(note || "").matchAll(/\(([^()]*)\)/g))
    m[1].split(/[\s,;:/—–]+/).forEach(x => { if (/^[\p{Script=Latin}-]+$/u.test(x) && norm(x) && (own || plain(x).slice(0, 2) === plain(w).slice(0, 2))) out.push(norm(x)); });
  return out;
}
function pinLooksLike(a, b){
  const x = plain(a), y = plain(b), need = Math.ceil(Math.min(x.length, y.length) / 2);
  return need > 0 && x.slice(0, need) === y.slice(0, need);
}
/** the pinned words (keys) that the sentences really have; used — {word of the list: form in the text} from ChatGPT */
function pinFind(sents, used, keys = pinList().map(x => x.k)){
  if (!keys.length) return [];
  const want = new Set(keys), forms = new Map();       // form of the story → its base forms
  const base = new Map(keys.map(k => [k, new Set([k])]));
  const pools = [...lessons, ...Object.values(lessonCache), ...BUILTIN];
  pools.forEach(P => (P && P.sentences || []).forEach(s => Object.entries(s && s.words || {}).forEach(([w, g]) => { const k = norm(w); if (want.has(k)) pinBases(k, g).forEach(x => base.get(k).add(x)); })));
  sents.forEach(s => {
    tokens(String(s.tg || "")).forEach(w => { const k = norm(w); if (k && !forms.has(k)) forms.set(k, new Set([k])); });
    Object.entries(s.words || {}).forEach(([w, g]) => { const k = norm(w); if (forms.has(k)) pinBases(k, g).forEach(x => forms.get(k).add(x)); });
  });
  // the base form of the word is not known here (its lesson is not in the browser) → the stem: all but the last letter, ≥ 3
  const stem = (a, b) => { const x = plain(a), y = plain(b), n = Math.max(3, Math.min(x.length, y.length) - 1); return x.length >= n && y.length >= n && x.slice(0, n) === y.slice(0, n); };
  const same = (k, f) => { const B = base.get(k), F = [...forms.get(f)]; return F.some(x => B.has(x)) || (B.size < 2 && F.length > 1 && F.slice(1).some(x => stem(k, x))); };
  const claim = new Map();
  if (used && typeof used === "object" && !Array.isArray(used)) Object.entries(used).forEach(([w, f]) => claim.set(norm(w), tokens(String(f || "")).map(norm)));
  const fs = [...forms.keys()];
  return keys.filter(k => forms.has(k) || fs.some(f => same(k, f)) || (claim.get(k) || []).some(f => forms.has(f) && pinLooksLike(k, f)));
}
/** after an import: lessons — the added ones (in order), used — merged "used" of the JSON. Counts, saves; → a line for the toast */
function pinImport(added, used){
  const ask = store.get(pinAskKey(), null), keys = pinList().map(x => x.k), groups = new Map();
  if (!keys.length) return "";
  added.forEach(L => { if (!L || !L.sentences) return; const c = chapterOf(L), g = c ? "c|" + c.title : "l|" + L.id;
    if (!groups.has(g)) groups.set(g, {id: L.id, sents: []}); groups.get(g).sents.push(...L.sentences); });
  const hit = new Set();
  groups.forEach(g => { if (g.id) pinFind(g.sents, used, keys).forEach(k => { hit.add(k); const p = progress.pins[k]; progress.pins[k] = {...p, s: {...(p.s || {}), [g.id]: 1}}; }); });
  if (!hit.size && !ask) return "";
  pinAsked(null); pinSkip.clear();
  if (hit.size) saveProgress();
  const ready = [...hit].filter(k => !isPinned(k)).length;
  const missed = ask && ask.words.length <= ask.need ? ask.words.filter(k => isPinned(k) && !hit.has(k)) : [];
  return "<br>" + (ask ? t("words.pins.inStoryOf", {n: hit.size, need: Math.max(ask.need, hit.size)}) : t("words.pins.inStory", {n: hit.size}))
    + (ready ? t("words.pins.ready", {n: ready}) : "")
    + (missed.length ? t("words.pins.missed", {list: esc(missed.slice(0, 5).join(", ")) + (missed.length > 5 ? "…" : "")}) : "");
}

// ---------- the list in the prompt sheet ----------
let pinGone = "", pinGoneT = 0;
function renderPins(){
  const box = $("#promptPins"), list = pinList(), done = pinDoneList(), o = promptOpts();
  box.classList.toggle("hidden", !list.length && !done.length && !pinGone);
  const ask = pinAsk(o.size), cb = $("#promptPinsOn");
  cb.disabled = !list.length; cb.checked = !!list.length && o.pins;
  $("#promptPinsN").textContent = `(${fmtNum(list.length)})`;
  $("#promptPinsList").innerHTML = list.map(x => `<span class="pin-chip${pinSkip.has(x.k) || !o.pins ? " off" : ""}"><button type="button" data-pin-skip="${esc(x.k)}" aria-pressed="${!pinSkip.has(x.k)}" title="${esc(t("words.pins.skipTitle"))}">${esc(x.k)} <i>${x.n}/${PIN_GOAL}</i></button><button type="button" class="pin-x" data-pin-x="${esc(x.k)}" title="${esc(t("words.pins.remove"))}" aria-label="${esc(t("words.pins.remove"))}: ${esc(x.k)}">✕</button></span>`).join("");
  $("#promptPinsNote").textContent = !list.length || !o.pins ? "" : ask.total > ask.need ? t("words.pins.noteSome", {need: ask.need, rest: fmtNum(ask.total - ask.need)}) : t("words.pins.noteAll");
  $("#promptPinsUndo").innerHTML = pinGone ? `${esc(t("words.pins.removed", {word: pinGone}))} <button type="button" class="btn ghost small" id="pinUndo">${esc(t("words.pins.undo"))}</button>` : "";
  if (pinGone) $("#pinUndo").onclick = () => { pinRestore(pinGone); pinGone = ""; renderPromptSheet(); };
  $("#promptPinsDone").classList.toggle("hidden", !done.length);
  $("#promptPinsDoneN").textContent = t("words.pins.done", {n: fmtNum(done.length)});
  $("#promptPinsDoneList").innerHTML = done.map(k => `<span class="pin-chip"><button type="button" data-pin-again="${esc(k)}" title="${esc(t("words.pins.again"))}">↻ ${esc(k)}</button></span>`).join("");
}
$("#promptPinsOn").onchange = e => savePromptOpt("pins", e.target.checked);
$("#promptPins").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.pinSkip){ if (!promptOpts().pins) return; pinSkip.has(d.pinSkip) ? pinSkip.delete(d.pinSkip) : pinSkip.add(d.pinSkip); }
  else if (d.pinX){ pinSet([d.pinX], false); pinGone = d.pinX; clearTimeout(pinGoneT); pinGoneT = setTimeout(() => { pinGone = ""; renderPins(); }, 7000); }
  else if (d.pinAgain) pinSet([d.pinAgain], true);
  else return;
  renderPromptSheet();
});
