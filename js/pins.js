// LT Quest — «📌 Для историй»: words the player marks (the dictionary, the word card of the reading) to get new stories with them.
// progress.pins = {word: {on: 1|0, t: ms of the last mark / unmark, g: goal, s: {story: 1}}} (merged by js/merge.js):
//   s — the imported stories that really had the word (story = the id of its first lesson; a chapter = ONE story);
//   g — the number of stories at which it is done: stories so far + PIN_GOAL at the moment of marking. So a word marked again
//       (or taken back from «✅ Готово») gets PIN_GOAL more stories, the old ones are not forgotten.
//   on and stories < g → in the list; on and stories ≥ g → «✅ Готово»; on = 0 → taken off (kept, else another device brings it back).
// Two look-alike words (kelias «дорога» / «несколько», js/vocab.js senseOf) are marked apart: the key is the word id (kelias, kelias|keli). The
//   prompt gives the meaning in brackets, the import counts the word only in the meaning asked (by its translation in the lesson).
//   m — that meaning as it was glossed when marked (the lesson may be not in the browser later).
// Marks change neither SRS nor «⚠️ problem»: it is only a list for the prompt.
// The prompt (js/prompt.js): the words met in the fewest stories go first. A lesson takes ~14 words, a chapter ~50 (≈ 20% of its
// words); a longer list is sent up to twice that and ChatGPT picks what fits one plot, the rest waits for the next story.
// The import (js/home.js) counts a word only when the text has EXACTLY this form (case ignored, diacritics kept: kavą ≠ kavos) —
// Глеб 2026-12-27: the player marked that very form. The prompt asks ChatGPT to build the phrases around it.
const PIN_GOAL = 3, PIN_AIM = {lesson: 14, chapter: 50}, PIN_SEND = 2;
const pinSkip = new Set();                             // «не в эту историю»: page memory, cleared by the next counted import
const pinsAll = () => progress.pins || {};
const pinCount = p => Object.keys(p.s || {}).length;
const pinLeft = p => p.g - pinCount(p);
const pinDone = p => PIN_GOAL - Math.max(0, pinLeft(p));   // «1/3»
// the meaning of a look-alike word: "дорога"; "" for an ordinary word. From the lessons in the browser, else kept in the mark, else its dictionary form
function pinMeaning(id){
  const k = senseWord(id); if (!homoOf(k)) return "";
  const cut = g => String(g).replace(/\([^)]*\)/g, " ").split(/\s[—–]\s/)[0].replace(/\s+/g, " ").trim();
  for (const P of [G && G.pack, ...lessons, ...Object.values(lessonCache), ...Object.values(AT.packs), ...Object.values(reviewLessons), ...BUILTIN])
    for (const s of (P && P.sentences) || []) for (const [w, g] of Object.entries((s && s.words) || {}))
      if (g && norm(w) === k && senseBy(k, g) === id && cut(g)) return cut(g);
  return (pinsAll()[id] || {}).m || id.split("|")[1] || "";
}
const pinLabel = id => { const m = pinMeaning(id); return senseWord(id) + (m ? ` (${m})` : ""); };
// marked by letters before 2026-12-28 (no m): only the second meaning was met → the mark is of that one
function pinMoveOld(){
  const P = progress.pins || {};
  Object.keys(P).forEach(k => {
    const H = homoOf(k), p = P[k]; if (!H || !p.on || p.m || P[k + "|" + H[1]]) return;
    const ids = new Set(Object.keys(SRS.deck).filter(tg => wordKeys(tg).includes(k)).map(tg => senseOf(tg, k)));
    if (ids.size !== 1 || ids.has(k)) return;
    const id = [...ids][0], m = pinMeaning(id), now = Date.now();
    P[id] = {...p, t: now, ...(m ? {m} : {})}; P[k] = {...p, on: 0, t: now};
  });
}
const isPinned = k => { const p = pinsAll()[k]; return !!(p && p.on && pinLeft(p) > 0); };
/** the words of the list: the fewest stories first, then the ones marked earlier */
function pinList(){
  pinMoveOld();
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
    const m = on ? pinMeaning(k) : "";
    P[k] = on ? {on: 1, t: now, g: Object.keys(s).length + PIN_GOAL, s, ...(m ? {m} : {})} : {...P[k], on: 0, t: now};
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
  return [promptFrag(all ? "pins_all" : "pins_some", {N: ask.need, TOTAL: ask.words.length, WORDS: ask.words.map(pinLabel).join(", ")})
    + (ask.words.some(k => homoOf(senseWord(k))) ? " " + promptFrag("pins_sense") : "")
    + (size === "chapter" && ask.need > 30 ? " " + promptFrag("pins_long") : ""), promptFrag("pins_check")];
}
const pinAskKey = () => ckey("ltq_pin_ask");           // the last copied prompt with these words: «вошло 46 из 50»
const pinAsked = ask => store.set(pinAskKey(), ask && ask.words.length ? {need: ask.need, words: ask.words} : null);

// ---------- the import ----------
/** the pinned words (keys) that the sentences really have, in exactly that form (a look-alike word — in the marked meaning) */
function pinFind(sents, keys = pinList().map(x => x.k)){
  const forms = new Set(sents.flatMap(s => tokens(String(s.tg || "")).map(w => senseBy(norm(w), glossFor(s, w) || s.nt))));
  return keys.filter(k => forms.has(k));
}
/** after an import: lessons — the added ones (in order). Counts, saves; → a line for the toast */
function pinImport(added){
  const ask = store.get(pinAskKey(), null), keys = pinList().map(x => x.k), groups = new Map();
  if (!keys.length) return "";
  added.forEach(L => { if (!L || !L.sentences) return; const c = chapterOf(L), g = c ? "c|" + c.title : "l|" + L.id;
    if (!groups.has(g)) groups.set(g, {id: L.id, sents: []}); groups.get(g).sents.push(...L.sentences); });
  const hit = new Set();
  groups.forEach(g => { if (g.id) pinFind(g.sents, keys).forEach(k => { hit.add(k); const p = progress.pins[k]; progress.pins[k] = {...p, s: {...(p.s || {}), [g.id]: 1}}; }); });
  if (!hit.size && !ask) return "";
  pinAsked(null); pinSkip.clear();
  if (hit.size) saveProgress();
  const ready = [...hit].filter(k => !isPinned(k)).length;
  const missed = ask && ask.words.length <= ask.need ? ask.words.filter(k => isPinned(k) && !hit.has(k)) : [];
  return "<br>" + (ask ? t("words.pins.inStoryOf", {n: hit.size, need: Math.max(ask.need, hit.size)}) : t("words.pins.inStory", {n: hit.size}))
    + (ready ? t("words.pins.ready", {n: ready}) : "")
    + (missed.length ? t("words.pins.missed", {list: esc(missed.slice(0, 5).map(pinLabel).join(", ")) + (missed.length > 5 ? "…" : "")}) : "");
}

// ---------- the list in the prompt sheet ----------
let pinGone = "", pinGoneT = 0;
function renderPins(){
  const box = $("#promptPins"), list = pinList(), done = pinDoneList(), o = promptOpts();
  box.classList.toggle("hidden", !list.length && !done.length && !pinGone);
  const ask = pinAsk(o.size), cb = $("#promptPinsOn");
  cb.disabled = !list.length; cb.checked = !!list.length && o.pins;
  $("#promptPinsN").textContent = `(${fmtNum(list.length)})`;
  $("#promptPinsList").innerHTML = list.map(x => `<span class="pin-chip${pinSkip.has(x.k) || !o.pins ? " off" : ""}"><button type="button" data-pin-skip="${esc(x.k)}" aria-pressed="${!pinSkip.has(x.k)}" title="${esc(t("words.pins.skipTitle"))}">${esc(pinLabel(x.k))} <i>${x.n}/${PIN_GOAL}</i></button><button type="button" class="pin-x" data-pin-x="${esc(x.k)}" title="${esc(t("words.pins.remove"))}" aria-label="${esc(t("words.pins.remove"))}: ${esc(x.k)}">✕</button></span>`).join("");
  $("#promptPinsNote").textContent = !list.length || !o.pins ? "" : ask.total > ask.need ? t("words.pins.noteSome", {need: ask.need, rest: fmtNum(ask.total - ask.need)}) : t("words.pins.noteAll");
  $("#promptPinsUndo").innerHTML = pinGone ? `${esc(t("words.pins.removed", {word: pinLabel(pinGone)}))} <button type="button" class="btn ghost small" id="pinUndo">${esc(t("words.pins.undo"))}</button>` : "";
  if (pinGone) $("#pinUndo").onclick = () => { pinRestore(pinGone); pinGone = ""; renderPromptSheet(); };
  $("#promptPinsDone").classList.toggle("hidden", !done.length);
  $("#promptPinsDoneN").textContent = t("words.pins.done", {n: fmtNum(done.length)});
  $("#promptPinsDoneList").innerHTML = done.map(k => `<span class="pin-chip"><button type="button" data-pin-again="${esc(k)}" title="${esc(t("words.pins.again"))}">↻ ${esc(pinLabel(k))}</button></span>`).join("");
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
