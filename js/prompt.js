// LT Quest — «📋 Промпт для ChatGPT» (4.4): a one-screen sheet that builds a prompt for a NEW STORY.
// Chips: style · level (Авто = the higher of the vocabulary goal level and the level of the last lesson done ≥ 80%,
// at most B2) · size (lesson ~10 / chapter 25–40). «О чём история?» — optional topic. Two checkboxes:
//   «Вплести мои проблемные слова» — up to 8 words / short phrases from SRS.deck (read only): problem phrases first
//     (isProblem, js/review.js: mistakes and the last answer not clean; most mistakes first), then the ones due today.
//     A phrase of ≤ 4 words goes whole, a longer one gives its meaningful words (dueKey, js/duewords.js).
//   «Это новый чат в ChatGPT» — on: the full rules + the chapter format of 4.1–4.3 ({title, level, story:[…]},
//     "practice": false, ≤ CH_MAX_SENTS = 120 phrases); off: a short follow-up for a chat that already has the rules.
// Chips and checkboxes are remembered (ltq_prompt_opts), the topic is not.
// «📊 Скопировать промпт с моим отчётом» — the old way: the player prompt (prompts/<ui>/player.md = PLAYER_PROMPT.md) + the report of the lessons not sent yet
// (js/report.js reportFor / unsentGroups); they are marked 📨 sent, as on the finish screen.
const promptStyles = () => [
  ["daily", t("words.prompt.styleDaily")],
  ["humor", t("words.prompt.styleHumor")],
  ["city", t("words.prompt.styleCity")],
  ["detective", t("words.prompt.styleDetective")],
  ["tale", t("words.prompt.styleTale")],
];
const promptSizes = () => [
  ["lesson", t("words.prompt.sizeLesson")],
  ["chapter", t("words.prompt.sizeChapter")],
];
const PROMPT_LEVELS = ["auto", "A1", "A2", "B1", "B2"];
const PROMPT_WORDS_MAX = 8, PROMPT_OPTS_NAME = "ltq_prompt_opts";
const promptOptsKey = () => ckey(PROMPT_OPTS_NAME);      // Я6: the chips of a course (a level, a style) are the course's own
// what the prompt is for (one switch; task 8 adds «продолжить главу»): a new story / my own text (js/owntext.js)
const promptModes = () => [["new", t("words.prompt.modeNew")], ["own", t("words.prompt.modeOwn")], ["cont", t("words.prompt.modeCont")]];
// «➕ Продолжить главу» (task 8): the chapter + its last phrases go into the prompt (ChatGPT writes on); copying the
// prompt presets «Куда: ➕ В главу …» of the import (js/append.js). An own text for a chapter: «📝 Мой текст» + «Куда»
// (the chapter is NOT given to ChatGPT then — the text stays strictly the player's).
let promptCtx = null;
async function loadPromptCtx(key){
  const g = appendTargets().find(x => x.key === key);
  if (!g){ promptCtx = null; return updatePromptText(); }
  promptCtx = {key, title: g.title, level: g.level, last: []};
  updatePromptText();
  try { const L = await loadLesson(g.lessons[g.lessons.length - 1]); if (promptCtx && promptCtx.key === key){ promptCtx.last = L.sentences.slice(-8).map(s => s.tg); updatePromptText(); } } catch(e){}
}
let promptMode = "new", promptPart = 1;

const promptOpts = () => ({style: "daily", level: "auto", size: "lesson", weave: true, fresh: true, pins: true, ...store.get(promptOptsKey(), {})});

// ---------- «Авто» level ----------
function autoLevel(){
  const v = vocabCounts(), g = vocabGoal(Math.max(v.learned, v.mastered));   // words understood count too: 🎓 alone starts from 0
  let lv = g ? g[0] : "C2";
  const s = [...(progress.sessions || [])].reverse().find(x => (x.pct || 0) >= 80 && CEFR.includes(String(x.level || "").toUpperCase()));
  if (s && levelRank(String(s.level).toUpperCase()) > levelRank(lv)) lv = String(s.level).toUpperCase();
  return levelRank(lv) > levelRank("B2") ? "B2" : lv;
}

// ---------- problem words ----------
function promptWords(max = PROMPT_WORDS_MAX){
  const today = SRS.dayKey(), cards = Object.values(SRS.deck);
  const probs = cards.filter(isProblem).sort((a, b) => b.error_count - a.error_count);
  const due = cards.filter(c => !isProblem(c) && c.next_review && c.next_review <= today).sort((a, b) => a.next_review.localeCompare(b.next_review));
  const out = [], seen = new Set();
  const put = (item, key) => { if (out.length < max && !seen.has(key)){ seen.add(key); out.push(item); } };
  [...probs, ...due].forEach(c => {
    const ws = tokens(c.tg).filter(w => /\p{L}/u.test(w));
    if (!ws.length) return;
    if (ws.length <= 4) put(c.tg.trim().replace(/[.!?…]+$/, ""), norm(c.tg));
    else ws.forEach(w => { const k = dueKey(w); if (k) put(k, k); });
  });
  return out;
}

// 📌 the words the player marked (js/pins.js) go first; my weak words only fill the room that is left
const promptPinAsk = o => typeof pinAsk === "function" && o.pins ? pinAsk(o.size) : null;
function promptWeaveWords(o){
  const ask = promptPinAsk(o); if (!ask || !ask.words.length) return promptWords();
  const has = new Set(ask.words.map(senseWord)), room = Math.min(PROMPT_WORDS_MAX, (PIN_AIM[o.size] || PIN_AIM.lesson) - ask.need);
  return room > 0 ? promptWords(PROMPT_WORDS_MAX * 2).filter(w => !has.has(norm(w))).slice(0, room) : [];
}

// ---------- the texts ----------
function promptParts(o){
  const style = promptStyles().find(s => s[0] === o.style) || promptStyles()[0];
  const size = promptSizes().find(s => s[0] === o.size) || promptSizes()[0];
  const level = o.level === "auto" ? autoLevel() : o.level;
  return {style: promptFrag("style_" + style[0]), size: promptFrag("size_" + size[0]), level, topic: String(o.topic || "").trim(), words: o.weave ? promptWeaveWords(o) : []};
}
// the text itself: prompts/<ui>/new-fresh.md (a new chat: the full rules) / new-followup.md (a short follow-up), js/prompts.js
function buildPrompt(o){
  const p = promptParts(o), c = o.cont;
  if (c && CEFR.includes(c.level)) p.level = c.level;
  const contLines = !c ? [] : [promptFrag("cont_intro", {TITLE: c.title})]
    .concat(c.last.length ? [promptFrag("cont_last"), ...c.last.map(x => "  " + x)] : []);
  const v = {STYLE: p.style, LEVEL: p.level, SIZE: p.size, MAX_SENTS: CH_MAX_SENTS,
    TOPIC_LINE: p.topic ? promptFrag("topic", {TOPIC: p.topic}) : "",
    WORDS_LINE: [...(p.words.length ? [promptFrag("words", {WORDS: p.words.join(", ")})] : []),
      ...(typeof pinPrompt === "function" ? pinPrompt(promptPinAsk(o), o.size) : [])].join(o.fresh ? "\n- " : "\n")};
  if (!o.fresh) return renderPrompt("new-followup", {...v, WHAT: promptFrag(c ? "what_cont" : "what_new"), CONT_LINES: contLines.join("\n")});
  return renderPrompt("new-fresh", {...v, CONT_LINES: contLines.map(x => x.startsWith("  ") ? x : "- " + x).join("\n"),
    EXAMPLE_STORY_JSON: JSON.stringify(promptExample("story"), null, 2)});
}

// ---------- the sheet ----------
function promptChips(id, list, cur){
  return `<div class="chips" id="${id}">${list.map(([v, label]) => `<button type="button" data-v="${v}" class="${v === cur ? "on" : ""}">${label}</button>`).join("")}</div>`;
}
function renderPromptSheet(){
  $("#promptMode").innerHTML = promptModes().map(([v, label]) => `<button type="button" data-mode="${v}" class="${v === promptMode ? "on" : ""}" aria-pressed="${v === promptMode}">${label}</button>`).join("");
  $("#promptMode").querySelectorAll("button").forEach(b => b.onclick = () => { promptMode = b.dataset.mode; renderPromptSheet(); });
  $("#promptNewBox").classList.toggle("hidden", promptMode === "own");
  $("#promptContBox").classList.toggle("hidden", promptMode !== "cont");
  $("#promptLevelRow").classList.toggle("hidden", promptMode === "cont");    // the chapter's level
  if (promptMode === "cont"){
    const ts = appendTargets(), sel = $("#promptCh"), cur = promptCtx ? promptCtx.key : sel.value;
    sel.innerHTML = ts.length ? ts.map(g => `<option value="${esc(g.key)}">${esc(g.title)} · ${g.single ? t("words.prompt.otdelnyyUrok") : tn("words.prompt.urokov", g.lessons.length)} · ${esc(g.level || "")}</option>`).join("")
      : t("words.prompt.pokaNetSvoihUrokov");
    if (ts.some(g => g.key === cur)) sel.value = cur;
    if (!promptCtx || promptCtx.key !== sel.value) loadPromptCtx(sel.value);
  }
  $("#promptOwnBox").classList.toggle("hidden", promptMode !== "own");
  $("#promptReport").classList.toggle("hidden", promptMode !== "new");
  if (promptMode === "own"){ renderOwnBox(); return updatePromptText(); }
  const o = promptOpts(), words = promptWeaveWords(o);
  const levels = PROMPT_LEVELS.map(v => [v, v === "auto" ? t("words.prompt.avto", {autoLevel: autoLevel()}) : v]);
  $("#promptStyle").outerHTML = promptChips("promptStyle", promptStyles(), o.style);
  $("#promptLevel").outerHTML = promptChips("promptLevel", levels, o.level);
  $("#promptSize").outerHTML = promptChips("promptSize", promptSizes(), o.size);
  const weave = $("#promptWeave");
  weave.disabled = !words.length; weave.checked = !!words.length && o.weave;
  $("#promptWeaveNote").textContent = words.length ? `(${words.length}: ${words.slice(0, 3).join(", ")}${words.length > 3 ? "…" : ""})` : promptPinAsk(o) && promptPinAsk(o).words.length ? "" : t("words.prompt.pokaNetPoyavyatsyaPosle");
  renderPins();
  $("#promptFresh").checked = o.fresh;
  [["promptStyle", "style"], ["promptLevel", "level"], ["promptSize", "size"]].forEach(([id, k]) =>
    $("#" + id).querySelectorAll("button").forEach(b => b.onclick = () => savePromptOpt(k, b.dataset.v)));
  updatePromptText();
}
function savePromptOpt(k, v){
  store.set(promptOptsKey(), {...store.get(promptOptsKey(), {}), [k]: v});
  renderPromptSheet();
}
// «📝 Мой текст»: how many phrases / parts, the part chips (a part already accepted gets ✅)
function renderOwnBox(){
  const s = ownSetText($("#promptOwn").value), info = $("#promptOwnInfo"), chips = $("#promptParts");
  if (!s){ info.textContent = ""; chips.classList.add("hidden"); return; }
  const n = s.parts.length, cnt = s.parts.reduce((a, p) => a + p.length, 0);
  if (promptPart > n) promptPart = 1;
  info.innerHTML = cnt < 2 ? t("words.prompt.nuzhnoHotyaBy2") : `${tn("words.prompt.fraz", cnt)}${s.title ? t("words.prompt.nazvanie", {title: esc(s.title)}) : ""}`
    + (n > 1 ? t("words.prompt.chastiOdnomuPromptuChast", {n, ceil: Math.ceil(cnt / n)}) : "")
    + (s.total > cnt ? t("words.prompt.tekstDlinneeFrazVzyali", {CH_MAX_SENTS}) : "");
  chips.classList.toggle("hidden", n < 2);
  chips.innerHTML = n < 2 ? "" : s.parts.map((_, i) => t("words.prompt.chast", {i: i + 1, i2: i + 1 === promptPart ? "on" : "", got: s.got && s.got[i + 1] ? "✅ " : ""})).join("");
  chips.querySelectorAll("button").forEach(b => b.onclick = () => { promptPart = +b.dataset.part; renderOwnBox(); updatePromptText(); });
}
function currentPrompt(){
  if (!promptReady()) return "";                                   // the templates are still loading (updatePromptText runs again)
  if (promptMode === "own"){ const s = ownState(); return s ? buildOwnPrompt(s, promptPart) : ""; }
  if (promptMode === "cont") return promptCtx ? buildPrompt({...promptOpts(), weave: $("#promptWeave").checked, topic: $("#promptTopic").value, cont: promptCtx}) : "";
  return buildPrompt({...promptOpts(), weave: $("#promptWeave").checked, topic: $("#promptTopic").value});
}
function updatePromptText(){ $("#promptBox").value = currentPrompt(); }
function openPrompt(mode, part){
  if (mode === "own" || mode === "new" || mode === "cont") promptMode = mode;
  if (mode === "own") promptPart = part || 1;
  { const s = ownState(); if (s && !$("#promptOwn").value.trim()) $("#promptOwn").value = s.text; }   // kept parts: the text is back
  $("#promptCopy").textContent = t("words.prompt.skopirovatPrompt");
  promptLoad().then(updatePromptText, () => {});
  renderPromptSheet();
  $("#promptSheet").classList.remove("hidden");
}
function closePrompt(){ $("#promptSheet").classList.add("hidden"); }
function flash(btn, text){
  const old = btn.dataset.label || (btn.dataset.label = btn.textContent);
  btn.textContent = text; clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = old; }, 2200);
}
$("#promptClose").onclick = closePrompt;
$("#promptSheet").onclick = e => { if (e.target.id === "promptSheet") closePrompt(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#promptSheet").classList.contains("hidden")) closePrompt(); });
$("#promptWeave").onchange = e => { store.set(promptOptsKey(), {...store.get(promptOptsKey(), {}), weave: e.target.checked}); updatePromptText(); };
$("#promptFresh").onchange = e => { store.set(promptOptsKey(), {...store.get(promptOptsKey(), {}), fresh: e.target.checked}); updatePromptText(); };
$("#promptTopic").oninput = updatePromptText;
$("#promptOwn").oninput = () => { renderOwnBox(); updatePromptText(); };
$("#promptCh").onchange = e => loadPromptCtx(e.target.value);
$("#promptCopy").onclick = async e => {
  try { await promptLoad(); } catch(_){ flash(e.target, I18N.t("words.prompt.poluchilosZagruzitPrompt")); return; }
  const t = currentPrompt(); $("#promptBox").value = t;
  if (!t){ flash(e.target, promptMode === "cont" ? I18N.t("words.prompt.snachalaVyberiGlavu") : I18N.t("words.prompt.snachalaVstavSvoyTekst")); return; }
  if (promptMode === "cont" && promptCtx){ renderAppendTo(); $("#appendTo").value = promptCtx.key; }   // the answer goes into that chapter
  if (promptMode !== "own") pinAsked(promptPinAsk(promptOpts()));      // the import tells how many of them came in
  if (await copyText(t)) flash(e.target, I18N.t("words.prompt.skopirovanoVstavChatgpt"));
  else { $("#promptMore").open = true; $("#promptBox").select(); flash(e.target, I18N.t("words.prompt.vydelenoNizheNazhmiCtrl")); }
};
$("#promptReport").onclick = async e => {
  const btn = e.target;
  try {
    await promptLoad();
    const groups = unsentGroups(), base = renderPrompt("player").trim();
    if (!groups.length){ flash(btn, await copyText(base) ? t("words.prompt.skopirovanoNovyhOtchetovNet") : t("words.prompt.skopirovalos")); return; }
    if (await copyAndMark(base + "\n\n" + reportFor(groups), groups, btn)) renderUnsent();
  } catch(_){ flash(btn, t("words.prompt.poluchilosZagruzitPrompt")); }
};

// the interface language changed: an open prompt sheet is drawn again (the typed topic / text and the chosen chips stay)
onUiLang(() => { if ($("#promptSheet").classList.contains("hidden")) return; delete $("#promptCopy").dataset.label; $("#promptCopy").textContent = t("words.prompt.skopirovatPrompt"); renderPromptSheet(); updatePromptText(); });
